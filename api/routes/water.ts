import { Router, type Request, type Response } from 'express'
import { dataStore } from '../mock/data.js'
import { authMiddleware, requireRole } from '../middleware/auth.js'
import type {
  WaterSummary,
  FieldWaterStat,
  MonthlyTrendItem,
  ApiResponse,
} from '../../shared/types.js'

const router = Router()

router.get(
  '/summary',
  authMiddleware,
  async (req: Request, res: Response<ApiResponse<WaterSummary>>): Promise<void> => {
    try {
      const currentMonth = new Date().toISOString().slice(0, 7)

      let fields = [...dataStore.fields]

      if (req.user?.role === 'farmer') {
        const user = dataStore.users.find((u) => u.id === req.user!.userId)
        const allowedFieldIds = user?.fieldIds || []
        fields = fields.filter(
          (f) =>
            allowedFieldIds.includes(f.id) || f.farmerId === req.user!.userId,
        )
      }

      const totalQuota = fields.reduce((sum, f) => sum + f.monthlyQuota, 0)
      const totalUsage = fields.reduce((sum, f) => sum + f.currentUsage, 0)
      const usageRate = totalQuota > 0 ? Math.round((totalUsage / totalQuota) * 1000) / 10 : 0

      const monthRecords = dataStore.waterRecords.filter((r) => r.date.startsWith(currentMonth))
      const monthUsage = monthRecords.reduce((sum, r) => sum + r.amount, 0)

      const lastMonth = new Date(new Date().setMonth(new Date().getMonth() - 1))
        .toISOString()
        .slice(0, 7)
      const lastMonthRecords = dataStore.waterRecords.filter((r) => r.date.startsWith(lastMonth))
      const lastMonthUsage = lastMonthRecords.reduce((sum, r) => sum + r.amount, 0)

      const savedWater = lastMonthUsage > 0 ? Math.round((lastMonthUsage - monthUsage) * 10) / 10 : 0
      const utilizationRate = totalQuota > 0 ? Math.min(100, Math.round((totalUsage / (totalQuota * 0.85)) * 1000) / 10) : 0

      res.json({
        success: true,
        data: {
          totalUsage: Math.round(totalUsage * 10) / 10,
          totalQuota: Math.round(totalQuota * 10) / 10,
          usageRate,
          savedWater: Math.max(0, savedWater),
          utilizationRate,
        },
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        error: '获取用水统计摘要失败',
      })
    }
  },
)

router.get(
  '/by-field',
  authMiddleware,
  requireRole(['owner', 'technician']),
  async (req: Request, res: Response<ApiResponse<FieldWaterStat[]>>): Promise<void> => {
    try {
      const month = (req.query.month as string) || new Date().toISOString().slice(0, 7)

      const monthRecords = dataStore.waterRecords.filter((r) => r.date.startsWith(month))

      const stats: FieldWaterStat[] = dataStore.fields.map((field) => {
        const fieldUsage = monthRecords
          .filter((r) => r.fieldId === field.id)
          .reduce((sum, r) => sum + r.amount, 0)

        const currentUsage = field.currentUsage > 0 ? field.currentUsage : fieldUsage

        return {
          fieldId: field.id,
          fieldName: field.name,
          usage: Math.round(currentUsage * 10) / 10,
          quota: field.monthlyQuota,
          rate: field.monthlyQuota > 0 ? Math.round((currentUsage / field.monthlyQuota) * 1000) / 10 : 0,
        }
      })

      stats.sort((a, b) => b.usage - a.usage)

      res.json({
        success: true,
        data: stats,
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        error: '获取田块用水统计失败',
      })
    }
  },
)

router.get(
  '/trend',
  authMiddleware,
  async (req: Request, res: Response<ApiResponse<MonthlyTrendItem[]>>): Promise<void> => {
    try {
      const months = parseInt((req.query.months as string) || '6', 10)
      const trend: MonthlyTrendItem[] = []

      const now = new Date()

      for (let i = months - 1; i >= 0; i--) {
        const date = new Date(now.getFullYear(), now.getMonth() - i, 1)
        const monthStr = date.toISOString().slice(0, 7)

        const monthRecords = dataStore.waterRecords.filter((r) => r.date.startsWith(monthStr))
        const usage = monthRecords.reduce((sum, r) => sum + r.amount, 0)

        let fields = [...dataStore.fields]
        if (req.user?.role === 'farmer') {
          const user = dataStore.users.find((u) => u.id === req.user!.userId)
          const allowedFieldIds = user?.fieldIds || []
          fields = fields.filter(
            (f) =>
              allowedFieldIds.includes(f.id) || f.farmerId === req.user!.userId,
          )
        }
        const quota = fields.reduce((sum, f) => sum + f.monthlyQuota, 0)

        trend.push({
          month: monthStr,
          usage: Math.round(usage * 10) / 10,
          quota: Math.round(quota * 10) / 10,
        })
      }

      res.json({
        success: true,
        data: trend,
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        error: '获取用水趋势失败',
      })
    }
  },
)

router.get(
  '/records',
  authMiddleware,
  async (req: Request, res: Response<ApiResponse>): Promise<void> => {
    try {
      const fieldId = req.query.fieldId ? Number(req.query.fieldId) : null
      const startDate = req.query.startDate as string | undefined
      const endDate = req.query.endDate as string | undefined

      let records = [...dataStore.waterRecords]

      if (fieldId) {
        records = records.filter((r) => r.fieldId === fieldId)
      }
      if (startDate) {
        records = records.filter((r) => r.date >= startDate)
      }
      if (endDate) {
        records = records.filter((r) => r.date <= endDate)
      }

      if (req.user?.role === 'farmer') {
        const user = dataStore.users.find((u) => u.id === req.user!.userId)
        const allowedFieldIds = user?.fieldIds || []
        records = records.filter(
          (r) =>
            allowedFieldIds.includes(r.fieldId) ||
            dataStore.fields.find((f) => f.id === r.fieldId)?.farmerId === req.user!.userId,
        )
      }

      records.sort((a, b) => b.date.localeCompare(a.date))

      res.json({
        success: true,
        data: records,
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        error: '获取用水记录失败',
      })
    }
  },
)

router.get(
  '/export',
  authMiddleware,
  requireRole(['owner', 'technician']),
  async (req: Request, res: Response): Promise<void> => {
    try {
      const type = (req.query.type as string) || 'monthly'
      const month = (req.query.month as string) || new Date().toISOString().slice(0, 7)

      let csvContent = ''
      let filename = ''

      if (type === 'monthly') {
        const monthRecords = dataStore.waterRecords.filter((r) => r.date.startsWith(month))

        csvContent = '田块名称,日期,用水量(立方米),开始时间,结束时间\n'

        for (const record of monthRecords) {
          const field = dataStore.fields.find((f) => f.id === record.fieldId)
          csvContent += `"${field?.name || '未知'}",${record.date},${record.amount},${record.startTime},${record.endTime}\n`
        }

        const byField: Record<string, { name: string; usage: number; quota: number }> = {}
        for (const field of dataStore.fields) {
          byField[field.id] = {
            name: field.name,
            usage: 0,
            quota: field.monthlyQuota,
          }
        }
        for (const record of monthRecords) {
          if (byField[record.fieldId]) {
            byField[record.fieldId].usage += record.amount
          }
        }

        csvContent += '\n\n田块汇总\n'
        csvContent += '田块名称,用水量(立方米),月度配额(立方米),使用率(%)\n'
        for (const stat of Object.values(byField)) {
          const rate = stat.quota > 0 ? Math.round((stat.usage / stat.quota) * 1000) / 10 : 0
          csvContent += `"${stat.name}",${Math.round(stat.usage * 10) / 10},${stat.quota},${rate}\n`
        }

        filename = `用水月报_${month}.csv`
      } else {
        csvContent = '田块名称,日期,用水量(立方米)\n'
        for (const record of dataStore.waterRecords) {
          const field = dataStore.fields.find((f) => f.id === record.fieldId)
          csvContent += `"${field?.name || '未知'}",${record.date},${record.amount}\n`
        }
        filename = `用水记录_${new Date().toISOString().split('T')[0]}.csv`
      }

      res.setHeader('Content-Type', 'text/csv; charset=utf-8')
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`)
      res.setHeader('\uFEFF' as unknown as string, '')
      res.send('\uFEFF' + csvContent)
    } catch (error) {
      res.status(500).json({
        success: false,
        error: '导出失败',
      })
    }
  },
)

export default router
