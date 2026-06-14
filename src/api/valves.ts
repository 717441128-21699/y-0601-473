import { apiGet, apiPost, apiPut, apiDelete } from './index'
import type { Valve } from '../../shared/types'

export const getValves = (params?: Record<string, unknown>): Promise<Valve[]> => {
  return apiGet<Valve[]>('/valves', params)
}

export const getValveById = (id: number): Promise<Valve> => {
  return apiGet<Valve>(`/valves/${id}`)
}

export const getValvesByFieldId = (fieldId: number): Promise<Valve[]> => {
  return apiGet<Valve[]>('/valves', { fieldId })
}

export const openValve = (id: number): Promise<Valve> => {
  return apiPost<Valve>(`/valves/${id}/open`)
}

export const closeValve = (id: number): Promise<Valve> => {
  return apiPost<Valve>(`/valves/${id}/close`)
}

export const createValve = (data: Omit<Valve, 'id'>): Promise<Valve> => {
  return apiPost<Valve>('/valves', data)
}

export const updateValve = (id: number, data: Partial<Valve>): Promise<Valve> => {
  return apiPut<Valve>(`/valves/${id}`, data)
}

export const deleteValve = (id: number): Promise<void> => {
  return apiDelete<void>(`/valves/${id}`)
}
