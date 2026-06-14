import { apiGet, apiPost, apiPut, apiDelete } from './index'
import type { WorkOrder } from '../../shared/types'

export const getWorkOrders = (params?: Record<string, unknown>): Promise<WorkOrder[]> => {
  return apiGet<WorkOrder[]>('/workorders', params)
}

export const getWorkOrderById = (id: number): Promise<WorkOrder> => {
  return apiGet<WorkOrder>(`/workorders/${id}`)
}

export const assignWorkOrder = (id: number, assigneeId: number): Promise<WorkOrder> => {
  return apiPost<WorkOrder>(`/workorders/${id}/assign`, { assigneeId })
}

export const acceptWorkOrder = (id: number): Promise<WorkOrder> => {
  return apiPost<WorkOrder>(`/workorders/${id}/accept`)
}

export const completeWorkOrder = (id: number, photos: string[]): Promise<WorkOrder> => {
  return apiPost<WorkOrder>(`/workorders/${id}/complete`, { photos })
}

export const escalateWorkOrder = (id: number, reason?: string): Promise<WorkOrder> => {
  return apiPost<WorkOrder>(`/workorders/${id}/escalate`, { reason })
}

export const createWorkOrder = (data: Omit<WorkOrder, 'id' | 'code' | 'createdAt' | 'timeline'>): Promise<WorkOrder> => {
  return apiPost<WorkOrder>('/workorders', data)
}

export const updateWorkOrder = (id: number, data: Partial<WorkOrder>): Promise<WorkOrder> => {
  return apiPut<WorkOrder>(`/workorders/${id}`, data)
}

export const deleteWorkOrder = (id: number): Promise<void> => {
  return apiDelete<void>(`/workorders/${id}`)
}
