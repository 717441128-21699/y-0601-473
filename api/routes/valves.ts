import { Router, type Request, type Response } from 'express'
import { dataStore } from '../mock/data.js'
import { authMiddleware, requireRole } from '../middleware/auth.js'
import type { Valve, ApiResponse } from '../../shared/types.js'

const router = Router()

router.get(
  '/',
  authMiddleware,
  async (req: Request, res: Response<ApiResponse<Valve[]>>): Promise<void> => {
    try {
      let valves = [...dataStore.valves]

      const fieldId = req.query.fieldId ? Number(req.query.fieldId) : null
      const status = req.query.status as Valve['status'] | undefined

      if (fieldId) {
        valves = valves.filter((v) => v.fieldId === fieldId)
      }
      if (status) {
        valves = valves.filter((v) => v.status === status)
      }

      if (req.user?.role === 'farmer') {
        const user = dataStore.users.find((u) => u.id === req.user!.userId)
        const allowedFieldIds = user?.fieldIds || []
        valves = valves.filter(
          (v) =>
            allowedFieldIds.includes(v.fieldId) ||
            dataStore.fields.find((f) => f.id === v.fieldId)?.farmerId === req.user!.userId,
        )
      }

      res.json({
        success: true,
        data: valves,
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        error: '获取阀门列表失败',
      })
    }
  },
)

router.get(
  '/:id',
  authMiddleware,
  async (req: Request, res: Response<ApiResponse<Valve>>): Promise<void> => {
    try {
      const id = Number(req.params.id)
      const valve = dataStore.valves.find((v) => v.id === id)

      if (!valve) {
        res.status(404).json({
          success: false,
          error: '阀门不存在',
        })
        return
      }

      if (req.user?.role === 'farmer') {
        const user = dataStore.users.find((u) => u.id === req.user!.userId)
        const field = dataStore.fields.find((f) => f.id === valve.fieldId)
        const canAccess =
          (user?.fieldIds && user.fieldIds.includes(valve.fieldId)) ||
          field?.farmerId === req.user!.userId
        if (!canAccess) {
          res.status(403).json({
            success: false,
            error: '无权访问该阀门',
          })
          return
        }
      }

      res.json({
        success: true,
        data: valve,
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        error: '获取阀门详情失败',
      })
    }
  },
)

router.post(
  '/',
  authMiddleware,
  requireRole(['owner', 'technician']),
  async (req: Request, res: Response<ApiResponse<Valve>>): Promise<void> => {
    try {
      const { code, fieldId } = req.body

      if (!code || !fieldId) {
        res.status(400).json({
          success: false,
          error: '缺少必要字段',
        })
        return
      }

      const fieldExists = dataStore.fields.some((f) => f.id === fieldId)
      if (!fieldExists) {
        res.status(400).json({
          success: false,
          error: '关联的田块不存在',
        })
        return
      }

      const newValve: Valve = {
        id: dataStore.nextIds.valve++,
        code,
        fieldId,
        status: 'closed',
        currentFlow: 0,
        currentPressure: 200 + Math.random() * 50,
      }

      dataStore.valves.push(newValve)

      res.status(201).json({
        success: true,
        data: newValve,
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        error: '创建阀门失败',
      })
    }
  },
)

router.post(
  '/:id/open',
  authMiddleware,
  requireRole(['owner', 'technician']),
  async (req: Request, res: Response<ApiResponse<Valve>>): Promise<void> => {
    try {
      const id = Number(req.params.id)
      const valveIndex = dataStore.valves.findIndex((v) => v.id === id)

      if (valveIndex === -1) {
        res.status(404).json({
          success: false,
          error: '阀门不存在',
        })
        return
      }

      if (dataStore.valves[valveIndex].status === 'error') {
        res.status(400).json({
          success: false,
          error: '阀门处于故障状态，无法开启',
        })
        return
      }

      dataStore.valves[valveIndex] = {
        ...dataStore.valves[valveIndex],
        status: 'open',
        currentFlow: 30 + Math.random() * 20,
      }

      res.json({
        success: true,
        data: dataStore.valves[valveIndex],
        message: '阀门已开启',
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        error: '开启阀门失败',
      })
    }
  },
)

router.post(
  '/:id/close',
  authMiddleware,
  requireRole(['owner', 'technician']),
  async (req: Request, res: Response<ApiResponse<Valve>>): Promise<void> => {
    try {
      const id = Number(req.params.id)
      const valveIndex = dataStore.valves.findIndex((v) => v.id === id)

      if (valveIndex === -1) {
        res.status(404).json({
          success: false,
          error: '阀门不存在',
        })
        return
      }

      if (dataStore.valves[valveIndex].status === 'error') {
        res.status(400).json({
          success: false,
          error: '阀门处于故障状态，请先报修',
        })
        return
      }

      dataStore.valves[valveIndex] = {
        ...dataStore.valves[valveIndex],
        status: 'closed',
        currentFlow: 0,
      }

      res.json({
        success: true,
        data: dataStore.valves[valveIndex],
        message: '阀门已关闭',
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        error: '关闭阀门失败',
      })
    }
  },
)

router.put(
  '/:id',
  authMiddleware,
  requireRole(['owner', 'technician']),
  async (req: Request, res: Response<ApiResponse<Valve>>): Promise<void> => {
    try {
      const id = Number(req.params.id)
      const valveIndex = dataStore.valves.findIndex((v) => v.id === id)

      if (valveIndex === -1) {
        res.status(404).json({
          success: false,
          error: '阀门不存在',
        })
        return
      }

      const { code, fieldId, status } = req.body

      if (fieldId) {
        const fieldExists = dataStore.fields.some((f) => f.id === fieldId)
        if (!fieldExists) {
          res.status(400).json({
            success: false,
            error: '关联的田块不存在',
          })
          return
        }
      }

      dataStore.valves[valveIndex] = {
        ...dataStore.valves[valveIndex],
        code: code ?? dataStore.valves[valveIndex].code,
        fieldId: fieldId ?? dataStore.valves[valveIndex].fieldId,
        status: status ?? dataStore.valves[valveIndex].status,
      }

      res.json({
        success: true,
        data: dataStore.valves[valveIndex],
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        error: '更新阀门失败',
      })
    }
  },
)

router.delete(
  '/:id',
  authMiddleware,
  requireRole(['owner']),
  async (req: Request, res: Response<ApiResponse>): Promise<void> => {
    try {
      const id = Number(req.params.id)
      const valveIndex = dataStore.valves.findIndex((v) => v.id === id)

      if (valveIndex === -1) {
        res.status(404).json({
          success: false,
          error: '阀门不存在',
        })
        return
      }

      dataStore.valves.splice(valveIndex, 1)

      res.json({
        success: true,
        message: '阀门已删除',
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        error: '删除阀门失败',
      })
    }
  },
)

export default router
