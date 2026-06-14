import { apiGet, apiPost, apiPut, apiDelete } from './index'
import type { Sensor } from '../../shared/types'

export const getSensors = (params?: Record<string, unknown>): Promise<Sensor[]> => {
  return apiGet<Sensor[]>('/sensors', params)
}

export const getSensorById = (id: number): Promise<Sensor> => {
  return apiGet<Sensor>(`/sensors/${id}`)
}

export const getSensorsByFieldId = (fieldId: number): Promise<Sensor[]> => {
  return apiGet<Sensor[]>('/sensors', { fieldId })
}

export const createSensor = (data: Omit<Sensor, 'id'>): Promise<Sensor> => {
  return apiPost<Sensor>('/sensors', data)
}

export const updateSensor = (id: number, data: Partial<Sensor>): Promise<Sensor> => {
  return apiPut<Sensor>(`/sensors/${id}`, data)
}

export const deleteSensor = (id: number): Promise<void> => {
  return apiDelete<void>(`/sensors/${id}`)
}
