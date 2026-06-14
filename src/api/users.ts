import { apiGet, apiPost, apiPut, apiDelete } from './index'
import type { PublicUser as User } from '../../shared/types'

export const getUsers = (params?: Record<string, unknown>): Promise<User[]> => {
  return apiGet<User[]>('/users', params)
}

export const getUserById = (id: number): Promise<User> => {
  return apiGet<User>(`/users/${id}`)
}

export const createUser = (data: Omit<User, 'id'> & { password: string }): Promise<User> => {
  return apiPost<User>('/users', data)
}

export const updateUser = (id: number, data: Partial<User> & { password?: string }): Promise<User> => {
  return apiPut<User>(`/users/${id}`, data)
}

export const deleteUser = (id: number): Promise<void> => {
  return apiDelete<void>(`/users/${id}`)
}
