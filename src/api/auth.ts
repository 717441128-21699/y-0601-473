import { apiPost } from './index'
import type { LoginRequest, LoginResponse, PublicUser as User } from '../../shared/types'

export const login = (data: LoginRequest): Promise<LoginResponse> => {
  return apiPost<LoginResponse>('/auth/login', data, { skipAuth: true })
}

export const logout = (): Promise<void> => {
  return apiPost<void>('/auth/logout')
}

export const getCurrentUser = (): Promise<User> => {
  return apiPost<User>('/auth/me')
}
