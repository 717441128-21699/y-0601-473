import type { ApiResponse } from '../../shared/types'

const BASE_URL = '/api'
const TOKEN_KEY = 'auth_token'

export const getToken = (): string | null => {
  return localStorage.getItem(TOKEN_KEY)
}

export const setToken = (token: string): void => {
  localStorage.setItem(TOKEN_KEY, token)
}

export const removeToken = (): void => {
  localStorage.removeItem(TOKEN_KEY)
}

interface RequestOptions extends RequestInit {
  params?: Record<string, unknown>
  skipAuth?: boolean
}

export class ApiError extends Error {
  status: number
  data?: unknown

  constructor(message: string, status: number, data?: unknown) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.data = data
  }
}

const buildQueryString = (params: Record<string, unknown>): string => {
  const searchParams = new URLSearchParams()
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      searchParams.append(key, String(value))
    }
  })
  const query = searchParams.toString()
  return query ? `?${query}` : ''
}

export const request = async <T>(
  endpoint: string,
  options: RequestOptions = {}
): Promise<T> => {
  const { params, skipAuth = false, headers, ...restOptions } = options

  const url = `${BASE_URL}${endpoint}${params ? buildQueryString(params) : ''}`

  const requestHeaders: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(headers as Record<string, string>),
  }

  if (!skipAuth) {
    const token = getToken()
    if (token) {
      requestHeaders['Authorization'] = `Bearer ${token}`
    }
  }

  try {
    const response = await fetch(url, {
      ...restOptions,
      headers: requestHeaders,
    })

    const contentType = response.headers.get('content-type')
    let data: ApiResponse<T> | null = null

    if (contentType && contentType.includes('application/json')) {
      data = await response.json()
    }

    if (!response.ok) {
      const errorMessage = data?.error || data?.message || `请求失败 (${response.status})`
      throw new ApiError(errorMessage, response.status, data)
    }

    if (data && !data.success && data.error) {
      throw new ApiError(data.error, response.status, data)
    }

    return (data?.data as T) ?? (undefined as unknown as T)
  } catch (error) {
    if (error instanceof ApiError) {
      if (error.status === 401) {
        removeToken()
        window.dispatchEvent(new CustomEvent('auth:unauthorized'))
      }
      throw error
    }
    throw new ApiError(
      error instanceof Error ? error.message : '网络请求失败',
      0
    )
  }
}

export const apiGet = <T>(endpoint: string, params?: Record<string, unknown>, options?: RequestOptions): Promise<T> =>
  request<T>(endpoint, { ...options, method: 'GET', params })

export const apiPost = <T>(endpoint: string, body?: unknown, options?: RequestOptions): Promise<T> =>
  request<T>(endpoint, {
    ...options,
    method: 'POST',
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })

export const apiPut = <T>(endpoint: string, body?: unknown, options?: RequestOptions): Promise<T> =>
  request<T>(endpoint, {
    ...options,
    method: 'PUT',
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })

export const apiDelete = <T>(endpoint: string, options?: RequestOptions): Promise<T> =>
  request<T>(endpoint, { ...options, method: 'DELETE' })
