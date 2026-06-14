import { apiGet, apiPost, apiPut, apiDelete } from './index'
import type { Field } from '../../shared/types'

export const getFields = (params?: Record<string, unknown>): Promise<Field[]> => {
  return apiGet<Field[]>('/fields', params)
}

export const getFieldById = (id: number): Promise<Field> => {
  return apiGet<Field>(`/fields/${id}`)
}

export const createField = (data: Omit<Field, 'id'>): Promise<Field> => {
  return apiPost<Field>('/fields', data)
}

export const updateField = (id: number, data: Partial<Field>): Promise<Field> => {
  return apiPut<Field>(`/fields/${id}`, data)
}

export const deleteField = (id: number): Promise<void> => {
  return apiDelete<void>(`/fields/${id}`)
}
