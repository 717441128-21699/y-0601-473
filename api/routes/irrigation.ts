import { Router, type Request, type Response } from 'express'
import { dataStore } from '../mock/data.js'
import { authMiddleware, requireRole } from '../middleware/auth.js'
import type { IrrigationPlan, ApiResponse } from '../../shared/types.js'

const router = Router()

const CROP_WATER_REQUIREMENT: Record<string, number> = {
  grain: 5,
  rice: 8,
  vegetable: 6,
}

const MOISTURE_THRESHOLD = 40
const OPTIMAL_MOISTURE = 60

export const generateIrrigationPlan = (fieldId: number): IrrigationPlan | null => {
  const field = dataStore.fields.find((f) => f.id === fieldId)
  if (!field) return null

  if (field.status === 'suspended') return null

  const moistureSensor = dataStore.sensors.find(
    (s) => s.fieldId === fieldId && s.type === 'moisture',
  )
  const currentMoisture = moistureSensor?.lastValue ?? field.soilMoisture

  if (currentMoisture >= MOISTURE_THRESHOLD) return null

  const waterPerSqm = CROP_WATER_REQUIREMENT[field.cropType] ?? 5
  const moistureDeficit = OPTIMAL_MOISTURE - currentMoisture
  const baseWaterAmount = (field.area * waterPerSqm) / 1000
  const waterAmount = Math.round(baseWaterAmount * (moistureDeficit / 30) * 10) / 10

  const remainingQuota = field.monthlyQuota - field.currentUsage
  if (waterAmount > remainingQuota * 0.5 && remainingQuota < field.monthlyQuota * 0.2) {
    return null
  }

  const durationMinutes = Math.round((waterAmount / 0.5) * 60)
  const startHour = 6
  const startMinute = Math.floor(Math.random() * 30)
  const startTime = `${String(startHour).padStart(2, '0')}:${String(startMinute).padStart(2, '0')}`
  const endTotalMinutes = startHour * 60 + startMinute + durationMinutes
  const endHour = Math.floor(endTotalMinutes / 60) % 24
  const endMinute = endTotalMinutes % 60
  const endTime = `${String(endHour).padStart(2, '0')}:${String(endMinute).padStart(2, '0')}`

  const reasons: string[] = []
  if (currentMoisture < MOISTURE_THRESHOLD) {
    reasons.push('土壤湿度低于阈值')
  }
  if (field.cropType === 'rice') {
    reasons.push('水稻需水量大')
  }
  if (moistureDeficit > 25) {
    reasons.push('湿度严重不足')
  }

  const today = new Date().toISOString().split('T')[0]

  return {
    id: dataStore.nextIds.irrigationPlan++,
    fieldId,
    date: today,
    startTime,
    endTime,
    waterAmount: Math.min(waterAmount, remainingQuota * 0.8),
    status: 'pending',
    isAuto: true,
    reason: reasons.join('、') || '常规灌溉',
  }
}

router.get(
  '/',
  authMiddleware,
  async (req: Request, res: Response<ApiResponse<IrrigationPlan[]>>): Promise<void> => {
    try {
      let plans = [...dataStore.irrigationPlans]

      const fieldId = req.query.fieldId ? Number(req.query.fieldId) : null
      const date = req.query.date as string | undefined
      const status = req.query.status as IrrigationPlan['status'] | undefined

      if (fieldId) {
        plans = plans.filter((p) => p.fieldId === fieldId)
      }
      if (date) {
        plans = plans.filter((p) => p.date === date)
      }
      if (status) {
        plans = plans.filter((p) => p.status === status)
      }

      if (req.user?.role === 'farmer') {
        const user = dataStore.users.find((u) => u.id === req.user!.userId)
        const allowedFieldIds = user?.fieldIds || []
        plans = plans.filter(
          (p) =>
            allowedFieldIds.includes(p.fieldId) ||
            dataStore.fields.find((f) => f.id === p.fieldId)?.farmerId === req.user!.userId,
        )
      }

      plans.sort((a, b) => {
        if (a.date !== b.date) return a.date > b.date ? -1 : 1
        return a.startTime.localeCompare(b.startTime)
      })

      res.json({
        success: true,
        data: plans,
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        error: '获取灌溉计划列表失败',
      })
    }
  },
)

router.get(
  '/:id',
  authMiddleware,
  async (req: Request, res: Response<ApiResponse<IrrigationPlan>>): Promise<void> => {
    try {
      const id = Number(req.params.id)
      const plan = dataStore.irrigationPlans.find((p) => p.id === id)

      if (!plan) {
        res.status(404).json({
          success: false,
          error: '灌溉计划不存在',
        })
        return
      }

      if (req.user?.role === 'farmer') {
        const user = dataStore.users.find((u) => u.id === req.user!.userId)
        const field = dataStore.fields.find((f) => f.id === plan.fieldId)
        const canAccess =
          (user?.fieldIds && user.fieldIds.includes(plan.fieldId)) ||
          field?.farmerId === req.user!.userId
        if (!canAccess) {
          res.status(403).json({
            success: false,
            error: '无权访问该灌溉计划',
          })
          return
        }
      }

      res.json({
        success: true,
        data: plan,
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        error: '获取灌溉计划详情失败',
      })
    }
  },
)

router.post(
  '/',
  authMiddleware,
  requireRole(['owner', 'technician']),
  async (req: Request, res: Response<ApiResponse<IrrigationPlan>>): Promise<void> => {
    try {
      const { fieldId, date, startTime, endTime, waterAmount, reason } = req.body

      if (!fieldId || !date || !startTime || !endTime || !waterAmount) {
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

      const newPlan: IrrigationPlan = {
        id: dataStore.nextIds.irrigationPlan++,
        fieldId,
        date,
        startTime,
        endTime,
        waterAmount,
        status: 'pending',
        isAuto: false,
        reason,
      }

      dataStore.irrigationPlans.push(newPlan)

      res.status(201).json({
        success: true,
        data: newPlan,
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        error: '创建灌溉计划失败',
      })
    }
  },
)

router.post(
  '/generate',
  authMiddleware,
  requireRole(['owner', 'technician']),
  async (_req: Request, res: Response<ApiResponse<IrrigationPlan[]>>): Promise<void> => {
    try {
      const today = new Date().toISOString().split('T')[0]
      const existingTodayPlanFieldIds = new Set(
        dataStore.irrigationPlans
          .filter((p) => p.date === today)
          .map((p) => p.fieldId),
      )

      const generatedPlans: IrrigationPlan[] = []

      for (const field of dataStore.fields) {
        if (existingTodayPlanFieldIds.has(field.id)) continue
        if (field.status === 'suspended') continue

        const plan = generateIrrigationPlan(field.id)
        if (plan) {
          dataStore.irrigationPlans.push(plan)
          generatedPlans.push(plan)
        }
      }

      res.json({
        success: true,
        data: generatedPlans,
        message: `成功生成 ${generatedPlans.length} 个灌溉计划`,
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        error: '生成灌溉计划失败',
      })
    }
  },
)

router.post(
  '/:id/execute',
  authMiddleware,
  requireRole(['owner', 'technician']),
  async (req: Request, res: Response<ApiResponse<IrrigationPlan>>): Promise<void> => {
    try {
      const id = Number(req.params.id)
      const planIndex = dataStore.irrigationPlans.findIndex((p) => p.id === id)

      if (planIndex === -1) {
        res.status(404).json({
          success: false,
          error: '灌溉计划不存在',
        })
        return
      }

      const plan = dataStore.irrigationPlans[planIndex]

      if (plan.status === 'completed' || plan.status === 'cancelled') {
        res.status(400).json({
          success: false,
          error: '该计划无法执行',
        })
        return
      }

      dataStore.irrigationPlans[planIndex] = {
        ...plan,
        status: 'running',
      }

      const valveIndex = dataStore.valves.findIndex((v) => v.fieldId === plan.fieldId)
      if (valveIndex !== -1) {
        dataStore.valves[valveIndex] = {
          ...dataStore.valves[valveIndex],
          status: 'open',
          currentFlow: 35 + Math.random() * 15,
        }
      }

      const fieldIndex = dataStore.fields.findIndex((f) => f.id === plan.fieldId)
      if (fieldIndex !== -1) {
        dataStore.fields[fieldIndex] = {
          ...dataStore.fields[fieldIndex],
          currentUsage: dataStore.fields[fieldIndex].currentUsage + plan.waterAmount,
        }
      }

      const waterRecord = {
        id: dataStore.nextIds.waterRecord++,
        fieldId: plan.fieldId,
        planId: plan.id,
        date: plan.date,
        amount: plan.waterAmount,
        startTime: plan.startTime,
        endTime: plan.endTime,
      }
      dataStore.waterRecords.push(waterRecord)

      setTimeout(() => {
        const idx = dataStore.irrigationPlans.findIndex((p) => p.id === id)
        if (idx !== -1) {
          dataStore.irrigationPlans[idx] = {
            ...dataStore.irrigationPlans[idx],
            status: 'completed',
          }
        }
        const vIdx = dataStore.valves.findIndex((v) => v.fieldId === plan.fieldId)
        if (vIdx !== -1) {
          dataStore.valves[vIdx] = {
            ...dataStore.valves[vIdx],
            status: 'closed',
            currentFlow: 0,
          }
        }
      }, 3000)

      res.json({
        success: true,
        data: dataStore.irrigationPlans[planIndex],
        message: '灌溉计划已开始执行',
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        error: '执行灌溉计划失败',
      })
    }
  },
)

router.put(
  '/:id',
  authMiddleware,
  requireRole(['owner', 'technician']),
  async (req: Request, res: Response<ApiResponse<IrrigationPlan>>): Promise<void> => {
    try {
      const id = Number(req.params.id)
      const planIndex = dataStore.irrigationPlans.findIndex((p) => p.id === id)

      if (planIndex === -1) {
        res.status(404).json({
          success: false,
          error: '灌溉计划不存在',
        })
        return
      }

      const { fieldId, date, startTime, endTime, waterAmount, status, reason } = req.body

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

      dataStore.irrigationPlans[planIndex] = {
        ...dataStore.irrigationPlans[planIndex],
        fieldId: fieldId ?? dataStore.irrigationPlans[planIndex].fieldId,
        date: date ?? dataStore.irrigationPlans[planIndex].date,
        startTime: startTime ?? dataStore.irrigationPlans[planIndex].startTime,
        endTime: endTime ?? dataStore.irrigationPlans[planIndex].endTime,
        waterAmount: waterAmount ?? dataStore.irrigationPlans[planIndex].waterAmount,
        status: status ?? dataStore.irrigationPlans[planIndex].status,
        reason: reason ?? dataStore.irrigationPlans[planIndex].reason,
      }

      res.json({
        success: true,
        data: dataStore.irrigationPlans[planIndex],
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        error: '更新灌溉计划失败',
      })
    }
  },
)

router.delete(
  '/:id',
  authMiddleware,
  requireRole(['owner', 'technician']),
  async (req: Request, res: Response<ApiResponse>): Promise<void> => {
    try {
      const id = Number(req.params.id)
      const planIndex = dataStore.irrigationPlans.findIndex((p) => p.id === id)

      if (planIndex === -1) {
        res.status(404).json({
          success: false,
          error: '灌溉计划不存在',
        })
        return
      }

      dataStore.irrigationPlans[planIndex] = {
        ...dataStore.irrigationPlans[planIndex],
        status: 'cancelled',
      }

      res.json({
        success: true,
        message: '灌溉计划已取消',
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        error: '取消灌溉计划失败',
      })
    }
  },
)

export default router
