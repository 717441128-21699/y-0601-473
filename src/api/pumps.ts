import { apiGet, apiPost, apiPut, apiDelete } from './index'
import type { Pump } from '../../shared/types'

export const getPumps = (params?: Record<string, unknown>): Promise<Pump[]> => {
  return apiGet<Pump[]>('/pumps', params)
}

export const getPumpById = (id: number): Promise<Pump> => {
  return apiGet<Pump>(`/pumps/${id}`)
}

export const repairPump = (id: number): Promise<Pump> => {
  return apiPost<Pump>(`/pumps/${id}/repair`)
}

export const createPump = (data: Omit<Pump, 'id'>): Promise<Pump> => {
  return apiPost<Pump>('/pumps', data)
}

export const updatePump = (id: number, data: Partial<Pump>): Promise<Pump> => {
  return apiPut<Pump>(`/pumps/${id}`, data)
}

export const deletePump = (id: number): Promise<void> => {
  return apiDelete<void>(`/pumps/${id}`)
}
