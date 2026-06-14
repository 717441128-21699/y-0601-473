import { apiGet, apiPost, apiPut, apiDelete } from './index'
import type { IrrigationPlan } from '../../shared/types'

export const getIrrigationPlans = (params?: Record<string, unknown>): Promise<IrrigationPlan[]> => {
  return apiGet<IrrigationPlan[]>('/irrigation-plans', params)
}

export const getIrrigationPlanById = (id: number): Promise<IrrigationPlan> => {
  return apiGet<IrrigationPlan>(`/irrigation-plans/${id}`)
}

export const generateDailyPlans = (): Promise<IrrigationPlan[]> => {
  return apiPost<IrrigationPlan[]>('/irrigation-plans/generate')
}

export const executeIrrigationPlan = (id: number): Promise<IrrigationPlan> => {
  return apiPost<IrrigationPlan>(`/irrigation-plans/${id}/execute`)
}

export const createIrrigationPlan = (data: Omit<IrrigationPlan, 'id'>): Promise<IrrigationPlan> => {
  return apiPost<IrrigationPlan>('/irrigation-plans', data)
}

export const updateIrrigationPlan = (id: number, data: Partial<IrrigationPlan>): Promise<IrrigationPlan> => {
  return apiPut<IrrigationPlan>(`/irrigation-plans/${id}`, data)
}

export const deleteIrrigationPlan = (id: number): Promise<void> => {
  return apiDelete<void>(`/irrigation-plans/${id}`)
}
