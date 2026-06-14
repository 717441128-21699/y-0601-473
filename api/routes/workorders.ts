import { Router, type Request, type Response } from 'express'
import { dataStore } from '../mock/data.js'
import { authMiddleware, requireRole } from '../middleware/auth.js'
import type { WorkOrder, ApiResponse, UserRole } from '../../shared/types.js'

const router = Router()

const generateWorkOrderCode = (): string => {
  const now = new Date()
  const dateStr = now.toISOString().split('T')[0].replace(/-/g, '')
  const count = dataStore.workOrders.filter(
    (wo) => wo.code.startsWith(`WO-${dateStr}`),
  ).length + 1
  return `WO-${dateStr}-${String(count).padStart(3, '0')}`
}

const PRIORITY_ORDER: Record<string, number> = {
  high: 0,
  medium: 1,
  low: 2,
}

router.get(
  '/',
  authMiddleware,
  async (req: Request, res: Response<ApiResponse<WorkOrder[]>>): Promise<void> => {
    try {
      let orders = [...dataStore.workOrders]

      const type = req.query.type as WorkOrder['type'] | undefined
      const priority = req.query.priority as WorkOrder['priority'] | undefined
      const status = req.query.status as WorkOrder['status'] | undefined
      const assigneeId = req.query.assigneeId ? Number(req.query.assigneeId) : null

      if (type) {
        orders = orders.filter((o) => o.type === type)
      }
      if (priority) {
        orders = orders.filter((o) => o.priority === priority)
      }
      if (status) {
        orders = orders.filter((o) => o.status === status)
      }
      if (assigneeId) {
        orders = orders.filter((o) => o.assigneeId === assigneeId)
      }

      if (req.user?.role === 'repairman') {
        orders = orders.filter(
          (o) => o.assigneeId === req.user!.userId || o.status === 'pending',
        )
      }

      orders.sort((a, b) => {
        if (a.priority !== b.priority) {
          return PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority]
        }
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      })

      res.json({
        success: true,
        data: orders,
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        error: '获取工单列表失败',
      })
    }
  },
)

router.get(
  '/:id',
  authMiddleware,
  async (req: Request, res: Response<ApiResponse<WorkOrder>>): Promise<void> => {
    try {
      const id = Number(req.params.id)
      const order = dataStore.workOrders.find((o) => o.id === id)

      if (!order) {
        res.status(404).json({
          success: false,
          error: '工单不存在',
        })
        return
      }

      if (req.user?.role === 'repairman' && order.assigneeId && order.assigneeId !== req.user.userId) {
        res.status(403).json({
          success: false,
          error: '无权访问该工单',
        })
        return
      }

      res.json({
        success: true,
        data: order,
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        error: '获取工单详情失败',
      })
    }
  },
)

router.post(
  '/',
  authMiddleware,
  requireRole(['owner', 'technician']),
  async (req: Request, res: Response<ApiResponse<WorkOrder>>): Promise<void> => {
    try {
      const { type, priority, location, description, assigneeId } = req.body

      if (!type || !location || !description) {
        res.status(400).json({
          success: false,
          error: '缺少必要字段',
        })
        return
      }

      if (assigneeId) {
        const assignee = dataStore.users.find(
          (u) => u.id === assigneeId && u.role === 'repairman' && u.status === 'active',
        )
        if (!assignee) {
          res.status(400).json({
            success: false,
            error: '指定的维修人员不存在或无效',
          })
          return
        }
      }

      const creatorName = dataStore.users.find((u) => u.id === (req.user?.userId || 1))?.name || '系统'

      const workOrder: WorkOrder = {
        id: dataStore.nextIds.workOrder++,
        code: generateWorkOrderCode(),
        type,
        priority: priority || 'medium',
        status: assigneeId ? 'assigned' : 'pending',
        location,
        description,
        assigneeId,
        creatorId: req.user?.userId || 1,
        createdAt: new Date().toISOString(),
        photos: [],
        timeline: [
          {
            time: new Date().toISOString(),
            action: '工单创建',
            operator: creatorName,
          },
        ],
      }

      if (assigneeId) {
        const assigneeName = dataStore.users.find((u) => u.id === assigneeId)?.name
        workOrder.timeline.push({
          time: new Date().toISOString(),
          action: `已派单给${assigneeName}`,
          operator: creatorName,
        })
      }

      dataStore.workOrders.push(workOrder)

      res.status(201).json({
        success: true,
        data: workOrder,
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        error: '创建工单失败',
      })
    }
  },
)

router.post(
  '/:id/assign',
  authMiddleware,
  requireRole(['owner', 'technician']),
  async (req: Request, res: Response<ApiResponse<WorkOrder>>): Promise<void> => {
    try {
      const id = Number(req.params.id)
      const orderIndex = dataStore.workOrders.findIndex((o) => o.id === id)

      if (orderIndex === -1) {
        res.status(404).json({
          success: false,
          error: '工单不存在',
        })
        return
      }

      const { assigneeId } = req.body

      if (!assigneeId) {
        res.status(400).json({
          success: false,
          error: '请指定维修人员',
        })
        return
      }

      const assignee = dataStore.users.find(
        (u) => u.id === assigneeId && u.role === 'repairman' && u.status === 'active',
      )
      if (!assignee) {
        res.status(400).json({
          success: false,
          error: '指定的维修人员不存在或无效',
        })
        return
      }

      const operatorName = dataStore.users.find((u) => u.id === (req.user?.userId || 1))?.name || '系统'

      dataStore.workOrders[orderIndex] = {
        ...dataStore.workOrders[orderIndex],
        assigneeId,
        status: 'assigned',
        timeline: [
          ...dataStore.workOrders[orderIndex].timeline,
          {
            time: new Date().toISOString(),
            action: `已派单给${assignee.name}`,
            operator: operatorName,
          },
        ],
      }

      res.json({
        success: true,
        data: dataStore.workOrders[orderIndex],
        message: '派单成功',
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        error: '派单失败',
      })
    }
  },
)

router.post(
  '/:id/accept',
  authMiddleware,
  requireRole(['repairman']),
  async (req: Request, res: Response<ApiResponse<WorkOrder>>): Promise<void> => {
    try {
      const id = Number(req.params.id)
      const orderIndex = dataStore.workOrders.findIndex((o) => o.id === id)

      if (orderIndex === -1) {
        res.status(404).json({
          success: false,
          error: '工单不存在',
        })
        return
      }

      const order = dataStore.workOrders[orderIndex]

      if (order.assigneeId !== req.user?.userId) {
        res.status(403).json({
          success: false,
          error: '该工单未指派给您',
        })
        return
      }

      if (order.status !== 'assigned') {
        res.status(400).json({
          success: false,
          error: '当前工单状态无法接单',
        })
        return
      }

      const repairmanName = dataStore.users.find((u) => u.id === req.user!.userId)?.name || '维修工'

      dataStore.workOrders[orderIndex] = {
        ...order,
        status: 'accepted',
        acceptedAt: new Date().toISOString(),
        timeline: [
          ...order.timeline,
          {
            time: new Date().toISOString(),
            action: '维修工已接单',
            operator: repairmanName,
          },
        ],
      }

      res.json({
        success: true,
        data: dataStore.workOrders[orderIndex],
        message: '接单成功',
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        error: '接单失败',
      })
    }
  },
)

router.post(
  '/:id/complete',
  authMiddleware,
  requireRole(['repairman', 'owner', 'technician']),
  async (req: Request, res: Response<ApiResponse<WorkOrder>>): Promise<void> => {
    try {
      const id = Number(req.params.id)
      const orderIndex = dataStore.workOrders.findIndex((o) => o.id === id)

      if (orderIndex === -1) {
        res.status(404).json({
          success: false,
          error: '工单不存在',
        })
        return
      }

      const order = dataStore.workOrders[orderIndex]
      const allowedRoles: UserRole[] = ['owner', 'technician']
      const isAssignedRepairman = order.assigneeId === req.user?.userId && req.user?.role === 'repairman'
      const isManager = allowedRoles.includes(req.user?.role as UserRole)

      if (!isAssignedRepairman && !isManager) {
        res.status(403).json({
          success: false,
          error: '无权完成该工单',
        })
        return
      }

      if (!['assigned', 'accepted', 'processing'].includes(order.status)) {
        res.status(400).json({
          success: false,
          error: '当前工单状态无法完成',
        })
        return
      }

      const { photos } = req.body
      const operatorName = dataStore.users.find((u) => u.id === (req.user?.userId || 1))?.name || '系统'

      dataStore.workOrders[orderIndex] = {
        ...order,
        status: 'completed',
        completedAt: new Date().toISOString(),
        photos: photos || order.photos,
        timeline: [
          ...order.timeline,
          {
            time: new Date().toISOString(),
            action: '维修完成',
            operator: operatorName,
          },
        ],
      }

      res.json({
        success: true,
        data: dataStore.workOrders[orderIndex],
        message: '工单已完成',
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        error: '完成工单失败',
      })
    }
  },
)

router.post(
  '/:id/escalate',
  authMiddleware,
  async (req: Request, res: Response<ApiResponse<WorkOrder>>): Promise<void> => {
    try {
      const id = Number(req.params.id)
      const orderIndex = dataStore.workOrders.findIndex((o) => o.id === id)

      if (orderIndex === -1) {
        res.status(404).json({
          success: false,
          error: '工单不存在',
        })
        return
      }

      const order = dataStore.workOrders[orderIndex]

      if (!['pending', 'assigned', 'accepted', 'processing'].includes(order.status)) {
        res.status(400).json({
          success: false,
          error: '当前工单状态无法升级',
        })
        return
      }

      const { reason } = req.body
      const operatorName = dataStore.users.find((u) => u.id === (req.user?.userId || 1))?.name || '系统'

      dataStore.workOrders[orderIndex] = {
        ...order,
        status: 'escalated',
        priority: 'high',
        timeline: [
          ...order.timeline,
          {
            time: new Date().toISOString(),
            action: `工单升级${reason ? `：${reason}` : ''}`,
            operator: operatorName,
          },
        ],
      }

      res.json({
        success: true,
        data: dataStore.workOrders[orderIndex],
        message: '工单已升级',
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        error: '升级工单失败',
      })
    }
  },
)

router.put(
  '/:id',
  authMiddleware,
  requireRole(['owner', 'technician']),
  async (req: Request, res: Response<ApiResponse<WorkOrder>>): Promise<void> => {
    try {
      const id = Number(req.params.id)
      const orderIndex = dataStore.workOrders.findIndex((o) => o.id === id)

      if (orderIndex === -1) {
        res.status(404).json({
          success: false,
          error: '工单不存在',
        })
        return
      }

      const { type, priority, location, description, status } = req.body

      dataStore.workOrders[orderIndex] = {
        ...dataStore.workOrders[orderIndex],
        type: type ?? dataStore.workOrders[orderIndex].type,
        priority: priority ?? dataStore.workOrders[orderIndex].priority,
        location: location ?? dataStore.workOrders[orderIndex].location,
        description: description ?? dataStore.workOrders[orderIndex].description,
        status: status ?? dataStore.workOrders[orderIndex].status,
      }

      res.json({
        success: true,
        data: dataStore.workOrders[orderIndex],
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        error: '更新工单失败',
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
      const orderIndex = dataStore.workOrders.findIndex((o) => o.id === id)

      if (orderIndex === -1) {
        res.status(404).json({
          success: false,
          error: '工单不存在',
        })
        return
      }

      dataStore.workOrders.splice(orderIndex, 1)

      res.json({
        success: true,
        message: '工单已删除',
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        error: '删除工单失败',
      })
    }
  },
)

export default router
