export type UserRole = 'farmer' | 'technician' | 'repairman' | 'owner'

export interface User {
  id: number
  username: string
  password: string
  name: string
  role: UserRole
  phone?: string
  status: 'active' | 'disabled'
  fieldIds?: number[]
}

export interface PublicUser {
  id: number
  username: string
  name: string
  role: UserRole
  phone?: string
  status: 'active' | 'disabled'
  fieldIds?: number[]
}

export interface LoginRequest {
  username: string
  password: string
}

export interface LoginResponse {
  token: string
  user: PublicUser
}

export interface JwtPayload {
  userId: number
  username: string
  role: UserRole
}

export type FieldStatus = 'normal' | 'warning' | 'suspended'

export interface Field {
  id: number
  name: string
  area: number
  cropType: string
  cropName: string
  location: { lat: number; lng: number }
  monthlyQuota: number
  currentUsage: number
  soilMoisture: number
  status: FieldStatus
  farmerId?: number
}

export type SensorType = 'moisture' | 'flow' | 'pressure'
export type SensorStatus = 'online' | 'offline' | 'error'

export interface Sensor {
  id: number
  code: string
  fieldId: number
  type: SensorType
  status: SensorStatus
  lastValue: number
  lastUpdate: string
}

export type IrrigationPlanStatus = 'pending' | 'running' | 'completed' | 'cancelled'

export interface IrrigationPlan {
  id: number
  fieldId: number
  date: string
  startTime: string
  endTime: string
  waterAmount: number
  status: IrrigationPlanStatus
  isAuto: boolean
  reason?: string
}

export type ValveStatus = 'open' | 'closed' | 'error'

export interface Valve {
  id: number
  code: string
  fieldId: number
  status: ValveStatus
  currentFlow: number
  currentPressure: number
}

export type PumpStatus = 'running' | 'stopped' | 'error'

export interface Pump {
  id: number
  code: string
  status: PumpStatus
  totalRuntime: number
  todayRuntime: number
  lastMaintenance: string
}

export type WorkOrderType = 'leak' | 'valve_fault' | 'pump_fault' | 'sensor_fault'
export type WorkOrderPriority = 'high' | 'medium' | 'low'
export type WorkOrderStatus = 'pending' | 'assigned' | 'accepted' | 'processing' | 'completed' | 'escalated'

export interface WorkOrderTimeline {
  time: string
  action: string
  operator: string
}

export interface WorkOrder {
  id: number
  code: string
  type: WorkOrderType
  priority: WorkOrderPriority
  status: WorkOrderStatus
  location: string
  description: string
  assigneeId?: number
  creatorId: number
  createdAt: string
  acceptedAt?: string
  completedAt?: string
  photos: string[]
  timeline: WorkOrderTimeline[]
}

export interface WaterSummary {
  totalUsage: number
  totalQuota: number
  usageRate: number
  savedWater: number
  utilizationRate: number
}

export interface WaterRecord {
  id: number
  fieldId: number
  planId?: number
  date: string
  amount: number
  startTime: string
  endTime: string
}

export interface FieldWaterStat {
  fieldId: number
  fieldName: string
  usage: number
  quota: number
  rate: number
}

export interface MonthlyTrendItem {
  month: string
  usage: number
  quota: number
}

export interface ApiResponse<T = unknown> {
  success: boolean
  data?: T
  error?: string
  message?: string
}

declare global {
  namespace Express {
    interface Request {
      user?: JwtPayload
    }
  }
}
