import { Router, type Request, type Response } from 'express'
import { dataStore } from '../mock/data.js'
import { authMiddleware, requireRole } from '../middleware/auth.js'
import type { Pump, WorkOrder, ApiResponse } from '../../shared/types.js'

const router = Router()

const generateWorkOrderCode = (): string => {
  const now = new Date()
  const dateStr = now.toISOString().split('T')[0].replace(/-/g, '')
  const count = dataStore.workOrders.filter(
    (wo) => wo.code.startsWith(`WO-${dateStr}`),
  ).length + 1
  return `WO-${dateStr}-${String(count).padStart(3, '0')}`
}

router.get(
  '/',
  authMiddleware,
  async (_req: Request, res: Response<ApiResponse<Pump[]>>): Promise<void> => {
    try {
      res.json({
        success: true,
        data: [...dataStore.pumps],
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        error: '获取水泵列表失败',
      })
    }
  },
)

router.get(
  '/:id',
  authMiddleware,
  async (req: Request, res: Response<ApiResponse<Pump>>): Promise<void> => {
    try {
      const id = Number(req.params.id)
      const pump = dataStore.pumps.find((p) => p.id === id)

      if (!pump) {
        res.status(404).json({
          success: false,
          error: '水泵不存在',
        })
        return
      }

      res.json({
        success: true,
        data: pump,
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        error: '获取水泵详情失败',
      })
    }
  },
)

router.post(
  '/',
  authMiddleware,
  requireRole(['owner']),
  async (req: Request, res: Response<ApiResponse<Pump>>): Promise<void> => {
    try {
      const { code } = req.body

      if (!code) {
        res.status(400).json({
          success: false,
          error: '缺少必要字段',
        })
        return
      }

      const newPump: Pump = {
        id: dataStore.nextIds.pump++,
        code,
        status: 'stopped',
        totalRuntime: 0,
        todayRuntime: 0,
        lastMaintenance: new Date().toISOString().split('T')[0],
      }

      dataStore.pumps.push(newPump)

      res.status(201).json({
        success: true,
        data: newPump,
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        error: '创建水泵失败',
      })
    }
  },
)

router.post(
  '/:id/start',
  authMiddleware,
  requireRole(['owner', 'technician']),
  async (req: Request, res: Response<ApiResponse<Pump>>): Promise<void> => {
    try {
      const id = Number(req.params.id)
      const pumpIndex = dataStore.pumps.findIndex((p) => p.id === id)

      if (pumpIndex === -1) {
        res.status(404).json({
          success: false,
          error: '水泵不存在',
        })
        return
      }

      if (dataStore.pumps[pumpIndex].status === 'error') {
        res.status(400).json({
          success: false,
          error: '水泵处于故障状态，请先报修',
        })
        return
      }

      if (dataStore.pumps[pumpIndex].status === 'running') {
        res.status(400).json({
          success: false,
          error: '水泵已经在运行中',
        })
        return
      }

      dataStore.pumps[pumpIndex] = {
        ...dataStore.pumps[pumpIndex],
        status: 'running',
      }

      res.json({
        success: true,
        data: dataStore.pumps[pumpIndex],
        message: '水泵已启动',
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        error: '启动水泵失败',
      })
    }
  },
)

router.post(
  '/:id/stop',
  authMiddleware,
  requireRole(['owner', 'technician']),
  async (req: Request, res: Response<ApiResponse<Pump>>): Promise<void> => {
    try {
      const id = Number(req.params.id)
      const pumpIndex = dataStore.pumps.findIndex((p) => p.id === id)

      if (pumpIndex === -1) {
        res.status(404).json({
          success: false,
          error: '水泵不存在',
        })
        return
      }

      if (dataStore.pumps[pumpIndex].status !== 'running') {
        res.status(400).json({
          success: false,
          error: '水泵未在运行中',
        })
        return
      }

      dataStore.pumps[pumpIndex] = {
        ...dataStore.pumps[pumpIndex],
        status: 'stopped',
      }

      res.json({
        success: true,
        data: dataStore.pumps[pumpIndex],
        message: '水泵已停止',
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        error: '停止水泵失败',
      })
    }
  },
)

router.post(
  '/:id/repair',
  authMiddleware,
  requireRole(['owner', 'technician']),
  async (req: Request, res: Response<ApiResponse<WorkOrder>>): Promise<void> => {
    try {
      const id = Number(req.params.id)
      const pumpIndex = dataStore.pumps.findIndex((p) => p.id === id)

      if (pumpIndex === -1) {
        res.status(404).json({
          success: false,
          error: '水泵不存在',
        })
        return
      }

      const { description, priority } = req.body

      if (!description) {
        res.status(400).json({
          success: false,
          error: '请填写报修描述',
        })
        return
      }

      const pump = dataStore.pumps[pumpIndex]
      dataStore.pumps[pumpIndex] = {
        ...pump,
        status: 'error',
      }

      const repairmen = dataStore.users.filter((u) => u.role === 'repairman' && u.status === 'active')

      const workOrder: WorkOrder = {
        id: dataStore.nextIds.workOrder++,
        code: generateWorkOrderCode(),
        type: 'pump_fault',
        priority: priority || 'medium',
        status: repairmen.length > 0 ? 'assigned' : 'pending',
        location: `水泵 ${pump.code}`,
        description,
        assigneeId: repairmen.length > 0 ? repairmen[0].id : undefined,
        creatorId: req.user?.userId || 1,
        createdAt: new Date().toISOString(),
        photos: [],
        timeline: [
          {
            time: new Date().toISOString(),
            action: '水泵报修，工单创建',
            operator: dataStore.users.find((u) => u.id === (req.user?.userId || 1))?.name || '系统',
          },
        ],
      }

      if (repairmen.length > 0) {
        workOrder.timeline.push({
          time: new Date().toISOString(),
          action: `自动派单给 ${repairmen[0].name}`,
          operator: '系统',
        })
      }

      dataStore.workOrders.push(workOrder)

      res.status(201).json({
        success: true,
        data: workOrder,
        message: '报修成功，已生成维修工单',
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        error: '报修失败',
      })
    }
  },
)

router.put(
  '/:id',
  authMiddleware,
  requireRole(['owner']),
  async (req: Request, res: Response<ApiResponse<Pump>>): Promise<void> => {
    try {
      const id = Number(req.params.id)
      const pumpIndex = dataStore.pumps.findIndex((p) => p.id === id)

      if (pumpIndex === -1) {
        res.status(404).json({
          success: false,
          error: '水泵不存在',
        })
        return
      }

      const { code, status, lastMaintenance } = req.body

      dataStore.pumps[pumpIndex] = {
        ...dataStore.pumps[pumpIndex],
        code: code ?? dataStore.pumps[pumpIndex].code,
        status: status ?? dataStore.pumps[pumpIndex].status,
        lastMaintenance: lastMaintenance ?? dataStore.pumps[pumpIndex].lastMaintenance,
      }

      res.json({
        success: true,
        data: dataStore.pumps[pumpIndex],
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        error: '更新水泵失败',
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
      const pumpIndex = dataStore.pumps.findIndex((p) => p.id === id)

      if (pumpIndex === -1) {
        res.status(404).json({
          success: false,
          error: '水泵不存在',
        })
        return
      }

      dataStore.pumps.splice(pumpIndex, 1)

      res.json({
        success: true,
        message: '水泵已删除',
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        error: '删除水泵失败',
      })
    }
  },
)

export default router
