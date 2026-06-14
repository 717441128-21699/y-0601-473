import { Router, type Request, type Response } from 'express'
import { dataStore } from '../mock/data.js'
import { authMiddleware, requireRole } from '../middleware/auth.js'
import type { Sensor, ApiResponse } from '../../shared/types.js'

const router = Router()

router.get(
  '/',
  authMiddleware,
  async (req: Request, res: Response<ApiResponse<Sensor[]>>): Promise<void> => {
    try {
      let sensors = [...dataStore.sensors]

      const fieldId = req.query.fieldId ? Number(req.query.fieldId) : null
      const type = req.query.type as Sensor['type'] | undefined
      const status = req.query.status as Sensor['status'] | undefined

      if (fieldId) {
        sensors = sensors.filter((s) => s.fieldId === fieldId)
      }
      if (type) {
        sensors = sensors.filter((s) => s.type === type)
      }
      if (status) {
        sensors = sensors.filter((s) => s.status === status)
      }

      if (req.user?.role === 'farmer') {
        const user = dataStore.users.find((u) => u.id === req.user!.userId)
        const allowedFieldIds = user?.fieldIds || []
        sensors = sensors.filter(
          (s) =>
            allowedFieldIds.includes(s.fieldId) ||
            dataStore.fields.find((f) => f.id === s.fieldId)?.farmerId === req.user!.userId,
        )
      }

      res.json({
        success: true,
        data: sensors,
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        error: '获取传感器列表失败',
      })
    }
  },
)

router.get(
  '/:id',
  authMiddleware,
  async (req: Request, res: Response<ApiResponse<Sensor>>): Promise<void> => {
    try {
      const id = Number(req.params.id)
      const sensor = dataStore.sensors.find((s) => s.id === id)

      if (!sensor) {
        res.status(404).json({
          success: false,
          error: '传感器不存在',
        })
        return
      }

      if (req.user?.role === 'farmer') {
        const user = dataStore.users.find((u) => u.id === req.user!.userId)
        const field = dataStore.fields.find((f) => f.id === sensor.fieldId)
        const canAccess =
          (user?.fieldIds && user.fieldIds.includes(sensor.fieldId)) ||
          field?.farmerId === req.user!.userId
        if (!canAccess) {
          res.status(403).json({
            success: false,
            error: '无权访问该传感器',
          })
          return
        }
      }

      res.json({
        success: true,
        data: sensor,
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        error: '获取传感器详情失败',
      })
    }
  },
)

router.post(
  '/',
  authMiddleware,
  requireRole(['owner', 'technician']),
  async (req: Request, res: Response<ApiResponse<Sensor>>): Promise<void> => {
    try {
      const { code, fieldId, type } = req.body

      if (!code || !fieldId || !type) {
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

      const newSensor: Sensor = {
        id: dataStore.nextIds.sensor++,
        code,
        fieldId,
        type,
        status: 'online',
        lastValue: 0,
        lastUpdate: new Date().toISOString(),
      }

      dataStore.sensors.push(newSensor)

      res.status(201).json({
        success: true,
        data: newSensor,
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        error: '创建传感器失败',
      })
    }
  },
)

router.put(
  '/:id',
  authMiddleware,
  requireRole(['owner', 'technician']),
  async (req: Request, res: Response<ApiResponse<Sensor>>): Promise<void> => {
    try {
      const id = Number(req.params.id)
      const sensorIndex = dataStore.sensors.findIndex((s) => s.id === id)

      if (sensorIndex === -1) {
        res.status(404).json({
          success: false,
          error: '传感器不存在',
        })
        return
      }

      const { code, fieldId, type, status, lastValue } = req.body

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

      dataStore.sensors[sensorIndex] = {
        ...dataStore.sensors[sensorIndex],
        code: code ?? dataStore.sensors[sensorIndex].code,
        fieldId: fieldId ?? dataStore.sensors[sensorIndex].fieldId,
        type: type ?? dataStore.sensors[sensorIndex].type,
        status: status ?? dataStore.sensors[sensorIndex].status,
        lastValue: lastValue ?? dataStore.sensors[sensorIndex].lastValue,
        lastUpdate: new Date().toISOString(),
      }

      res.json({
        success: true,
        data: dataStore.sensors[sensorIndex],
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        error: '更新传感器失败',
      })
    }
  },
)

router.post(
  '/:id/calibrate',
  authMiddleware,
  requireRole(['owner', 'technician']),
  async (req: Request, res: Response<ApiResponse<Sensor>>): Promise<void> => {
    try {
      const id = Number(req.params.id)
      const sensorIndex = dataStore.sensors.findIndex((s) => s.id === id)

      if (sensorIndex === -1) {
        res.status(404).json({
          success: false,
          error: '传感器不存在',
        })
        return
      }

      dataStore.sensors[sensorIndex] = {
        ...dataStore.sensors[sensorIndex],
        status: 'online',
        lastUpdate: new Date().toISOString(),
      }

      res.json({
        success: true,
        data: dataStore.sensors[sensorIndex],
        message: '传感器校准完成',
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        error: '传感器校准失败',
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
      const sensorIndex = dataStore.sensors.findIndex((s) => s.id === id)

      if (sensorIndex === -1) {
        res.status(404).json({
          success: false,
          error: '传感器不存在',
        })
        return
      }

      dataStore.sensors.splice(sensorIndex, 1)

      res.json({
        success: true,
        message: '传感器已删除',
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        error: '删除传感器失败',
      })
    }
  },
)

export default router
