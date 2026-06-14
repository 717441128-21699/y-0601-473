import { apiGet } from './index'
import type { WaterSummary, FieldWaterStat as WaterUsageByField, MonthlyTrendItem as WaterTrendItem } from '../../shared/types'

export const getWaterSummary = (): Promise<WaterSummary> => {
  return apiGet<WaterSummary>('/water-stats/summary')
}

export const getWaterUsageByField = (month?: string): Promise<WaterUsageByField[]> => {
  return apiGet<WaterUsageByField[]>('/water-stats/by-field', month ? { month } : undefined)
}

export const getWaterTrend = (months: number = 6): Promise<WaterTrendItem[]> => {
  return apiGet<WaterTrendItem[]>('/water-stats/trend', { months })
}

export const exportWaterReport = (type: 'monthly' | 'daily', month?: string): Promise<Blob> => {
  return apiGet<Blob>('/water-stats/export', { type, month })
}
