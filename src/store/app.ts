import { create } from 'zustand'
import {
  getFields,
  getFieldById,
  createField,
  updateField,
  deleteField,
} from '../api/fields'
import {
  getSensors,
  getSensorsByFieldId,
  createSensor,
  updateSensor,
  deleteSensor,
} from '../api/sensors'
import {
  getIrrigationPlans,
  createIrrigationPlan,
  updateIrrigationPlan,
  deleteIrrigationPlan,
  generateDailyPlans,
  executeIrrigationPlan,
} from '../api/irrigation'
import {
  getValves,
  getValvesByFieldId,
  openValve,
  closeValve,
} from '../api/valves'
import {
  getPumps,
  repairPump,
} from '../api/pumps'
import {
  getWorkOrders,
  getWorkOrderById,
  createWorkOrder,
  updateWorkOrder,
  assignWorkOrder,
  acceptWorkOrder,
  completeWorkOrder,
  escalateWorkOrder,
} from '../api/workorders'
import {
  getWaterSummary,
  getWaterUsageByField,
  getWaterTrend,
} from '../api/water'
import {
  getUsers,
  createUser,
  updateUser,
  deleteUser,
} from '../api/users'
import type {
  Field,
  Sensor,
  IrrigationPlan,
  Valve,
  Pump,
  WorkOrder,
  WaterSummary,
  FieldWaterStat as WaterUsageByField,
  MonthlyTrendItem as WaterTrendItem,
  PublicUser as User,
} from '../../shared/types'

interface LoadingState {
  fields: boolean
  sensors: boolean
  irrigationPlans: boolean
  valves: boolean
  pumps: boolean
  workOrders: boolean
  waterStats: boolean
  users: boolean
}

interface AppState {
  fields: Field[]
  sensors: Sensor[]
  irrigationPlans: IrrigationPlan[]
  valves: Valve[]
  pumps: Pump[]
  workOrders: WorkOrder[]
  users: User[]
  waterSummary: WaterSummary | null
  waterUsageByField: WaterUsageByField[]
  waterTrend: WaterTrendItem[]
  currentWorkOrder: WorkOrder | null
  loading: LoadingState
  error: string | null

  fetchFields: (params?: Record<string, unknown>) => Promise<void>
  fetchFieldById: (id: number) => Promise<Field | undefined>
  addField: (data: Omit<Field, 'id'>) => Promise<void>
  editField: (id: number, data: Partial<Field>) => Promise<void>
  removeField: (id: number) => Promise<void>

  fetchSensors: (params?: Record<string, unknown>) => Promise<void>
  fetchSensorsByFieldId: (fieldId: number) => Promise<void>
  addSensor: (data: Omit<Sensor, 'id'>) => Promise<void>
  editSensor: (id: number, data: Partial<Sensor>) => Promise<void>
  removeSensor: (id: number) => Promise<void>

  fetchIrrigationPlans: (params?: Record<string, unknown>) => Promise<void>
  addIrrigationPlan: (data: Omit<IrrigationPlan, 'id'>) => Promise<void>
  editIrrigationPlan: (id: number, data: Partial<IrrigationPlan>) => Promise<void>
  removeIrrigationPlan: (id: number) => Promise<void>
  generatePlans: () => Promise<void>
  executePlan: (id: number) => Promise<void>

  fetchValves: (params?: Record<string, unknown>) => Promise<void>
  fetchValvesByFieldId: (fieldId: number) => Promise<void>
  openValveById: (id: number) => Promise<void>
  closeValveById: (id: number) => Promise<void>

  fetchPumps: () => Promise<void>
  repairPumpById: (id: number) => Promise<void>

  fetchWorkOrders: (params?: Record<string, unknown>) => Promise<void>
  fetchWorkOrderById: (id: number) => Promise<void>
  addWorkOrder: (data: Omit<WorkOrder, 'id' | 'code' | 'createdAt' | 'timeline'>) => Promise<void>
  editWorkOrder: (id: number, data: Partial<WorkOrder>) => Promise<void>
  assignWorkOrderById: (id: number, assigneeId: number) => Promise<void>
  acceptWorkOrderById: (id: number) => Promise<void>
  completeWorkOrderById: (id: number, photos: string[]) => Promise<void>
  escalateWorkOrderById: (id: number, reason?: string) => Promise<void>

  fetchWaterSummary: () => Promise<void>
  fetchWaterUsageByField: (month?: string) => Promise<void>
  fetchWaterTrend: (months?: number) => Promise<void>

  fetchUsers: (params?: Record<string, unknown>) => Promise<void>
  addUser: (data: Omit<User, 'id'> & { password: string }) => Promise<void>
  editUser: (id: number, data: Partial<User> & { password?: string }) => Promise<void>
  removeUser: (id: number) => Promise<void>

  clearError: () => void
  setCurrentWorkOrder: (workOrder: WorkOrder | null) => void
}

const initialLoading: LoadingState = {
  fields: false,
  sensors: false,
  irrigationPlans: false,
  valves: false,
  pumps: false,
  workOrders: false,
  waterStats: false,
  users: false,
}

export const useAppStore = create<AppState>((set, get) => ({
  fields: [],
  sensors: [],
  irrigationPlans: [],
  valves: [],
  pumps: [],
  workOrders: [],
  users: [],
  waterSummary: null,
  waterUsageByField: [],
  waterTrend: [],
  currentWorkOrder: null,
  loading: { ...initialLoading },
  error: null,

  clearError: () => set({ error: null }),
  setCurrentWorkOrder: (workOrder) => set({ currentWorkOrder: workOrder }),

  fetchFields: async (params) => {
    set({ loading: { ...get().loading, fields: true }, error: null })
    try {
      const fields = await getFields(params)
      set({ fields, loading: { ...get().loading, fields: false } })
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : '获取田块列表失败',
        loading: { ...get().loading, fields: false },
      })
      throw error
    }
  },

  fetchFieldById: async (id) => {
    set({ loading: { ...get().loading, fields: true }, error: null })
    try {
      const field = await getFieldById(id)
      set({ loading: { ...get().loading, fields: false } })
      return field
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : '获取田块详情失败',
        loading: { ...get().loading, fields: false },
      })
      throw error
    }
  },

  addField: async (data) => {
    set({ loading: { ...get().loading, fields: true }, error: null })
    try {
      const newField = await createField(data)
      set({
        fields: [...get().fields, newField],
        loading: { ...get().loading, fields: false },
      })
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : '创建田块失败',
        loading: { ...get().loading, fields: false },
      })
      throw error
    }
  },

  editField: async (id, data) => {
    set({ loading: { ...get().loading, fields: true }, error: null })
    try {
      const updated = await updateField(id, data)
      set({
        fields: get().fields.map((f) => (f.id === id ? updated : f)),
        loading: { ...get().loading, fields: false },
      })
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : '更新田块失败',
        loading: { ...get().loading, fields: false },
      })
      throw error
    }
  },

  removeField: async (id) => {
    set({ loading: { ...get().loading, fields: true }, error: null })
    try {
      await deleteField(id)
      set({
        fields: get().fields.filter((f) => f.id !== id),
        loading: { ...get().loading, fields: false },
      })
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : '删除田块失败',
        loading: { ...get().loading, fields: false },
      })
      throw error
    }
  },

  fetchSensors: async (params) => {
    set({ loading: { ...get().loading, sensors: true }, error: null })
    try {
      const sensors = await getSensors(params)
      set({ sensors, loading: { ...get().loading, sensors: false } })
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : '获取传感器列表失败',
        loading: { ...get().loading, sensors: false },
      })
      throw error
    }
  },

  fetchSensorsByFieldId: async (fieldId) => {
    set({ loading: { ...get().loading, sensors: true }, error: null })
    try {
      const sensors = await getSensorsByFieldId(fieldId)
      set({ sensors, loading: { ...get().loading, sensors: false } })
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : '获取传感器列表失败',
        loading: { ...get().loading, sensors: false },
      })
      throw error
    }
  },

  addSensor: async (data) => {
    set({ loading: { ...get().loading, sensors: true }, error: null })
    try {
      const newSensor = await createSensor(data)
      set({
        sensors: [...get().sensors, newSensor],
        loading: { ...get().loading, sensors: false },
      })
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : '创建传感器失败',
        loading: { ...get().loading, sensors: false },
      })
      throw error
    }
  },

  editSensor: async (id, data) => {
    set({ loading: { ...get().loading, sensors: true }, error: null })
    try {
      const updated = await updateSensor(id, data)
      set({
        sensors: get().sensors.map((s) => (s.id === id ? updated : s)),
        loading: { ...get().loading, sensors: false },
      })
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : '更新传感器失败',
        loading: { ...get().loading, sensors: false },
      })
      throw error
    }
  },

  removeSensor: async (id) => {
    set({ loading: { ...get().loading, sensors: true }, error: null })
    try {
      await deleteSensor(id)
      set({
        sensors: get().sensors.filter((s) => s.id !== id),
        loading: { ...get().loading, sensors: false },
      })
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : '删除传感器失败',
        loading: { ...get().loading, sensors: false },
      })
      throw error
    }
  },

  fetchIrrigationPlans: async (params) => {
    set({ loading: { ...get().loading, irrigationPlans: true }, error: null })
    try {
      const plans = await getIrrigationPlans(params)
      set({ irrigationPlans: plans, loading: { ...get().loading, irrigationPlans: false } })
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : '获取灌溉计划失败',
        loading: { ...get().loading, irrigationPlans: false },
      })
      throw error
    }
  },

  addIrrigationPlan: async (data) => {
    set({ loading: { ...get().loading, irrigationPlans: true }, error: null })
    try {
      const newPlan = await createIrrigationPlan(data)
      set({
        irrigationPlans: [...get().irrigationPlans, newPlan],
        loading: { ...get().loading, irrigationPlans: false },
      })
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : '创建灌溉计划失败',
        loading: { ...get().loading, irrigationPlans: false },
      })
      throw error
    }
  },

  editIrrigationPlan: async (id, data) => {
    set({ loading: { ...get().loading, irrigationPlans: true }, error: null })
    try {
      const updated = await updateIrrigationPlan(id, data)
      set({
        irrigationPlans: get().irrigationPlans.map((p) => (p.id === id ? updated : p)),
        loading: { ...get().loading, irrigationPlans: false },
      })
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : '更新灌溉计划失败',
        loading: { ...get().loading, irrigationPlans: false },
      })
      throw error
    }
  },

  removeIrrigationPlan: async (id) => {
    set({ loading: { ...get().loading, irrigationPlans: true }, error: null })
    try {
      await deleteIrrigationPlan(id)
      set({
        irrigationPlans: get().irrigationPlans.filter((p) => p.id !== id),
        loading: { ...get().loading, irrigationPlans: false },
      })
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : '删除灌溉计划失败',
        loading: { ...get().loading, irrigationPlans: false },
      })
      throw error
    }
  },

  generatePlans: async () => {
    set({ loading: { ...get().loading, irrigationPlans: true }, error: null })
    try {
      const plans = await generateDailyPlans()
      set({
        irrigationPlans: plans,
        loading: { ...get().loading, irrigationPlans: false },
      })
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : '生成灌溉计划失败',
        loading: { ...get().loading, irrigationPlans: false },
      })
      throw error
    }
  },

  executePlan: async (id) => {
    set({ loading: { ...get().loading, irrigationPlans: true }, error: null })
    try {
      const updated = await executeIrrigationPlan(id)
      set({
        irrigationPlans: get().irrigationPlans.map((p) => (p.id === id ? updated : p)),
        loading: { ...get().loading, irrigationPlans: false },
      })
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : '执行灌溉计划失败',
        loading: { ...get().loading, irrigationPlans: false },
      })
      throw error
    }
  },

  fetchValves: async (params) => {
    set({ loading: { ...get().loading, valves: true }, error: null })
    try {
      const valves = await getValves(params)
      set({ valves, loading: { ...get().loading, valves: false } })
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : '获取阀门列表失败',
        loading: { ...get().loading, valves: false },
      })
      throw error
    }
  },

  fetchValvesByFieldId: async (fieldId) => {
    set({ loading: { ...get().loading, valves: true }, error: null })
    try {
      const valves = await getValvesByFieldId(fieldId)
      set({ valves, loading: { ...get().loading, valves: false } })
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : '获取阀门列表失败',
        loading: { ...get().loading, valves: false },
      })
      throw error
    }
  },

  openValveById: async (id) => {
    set({ loading: { ...get().loading, valves: true }, error: null })
    try {
      const updated = await openValve(id)
      set({
        valves: get().valves.map((v) => (v.id === id ? updated : v)),
        loading: { ...get().loading, valves: false },
      })
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : '开启阀门失败',
        loading: { ...get().loading, valves: false },
      })
      throw error
    }
  },

  closeValveById: async (id) => {
    set({ loading: { ...get().loading, valves: true }, error: null })
    try {
      const updated = await closeValve(id)
      set({
        valves: get().valves.map((v) => (v.id === id ? updated : v)),
        loading: { ...get().loading, valves: false },
      })
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : '关闭阀门失败',
        loading: { ...get().loading, valves: false },
      })
      throw error
    }
  },

  fetchPumps: async () => {
    set({ loading: { ...get().loading, pumps: true }, error: null })
    try {
      const pumps = await getPumps()
      set({ pumps, loading: { ...get().loading, pumps: false } })
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : '获取水泵列表失败',
        loading: { ...get().loading, pumps: false },
      })
      throw error
    }
  },

  repairPumpById: async (id) => {
    set({ loading: { ...get().loading, pumps: true }, error: null })
    try {
      const updated = await repairPump(id)
      set({
        pumps: get().pumps.map((p) => (p.id === id ? updated : p)),
        loading: { ...get().loading, pumps: false },
      })
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : '水泵报修失败',
        loading: { ...get().loading, pumps: false },
      })
      throw error
    }
  },

  fetchWorkOrders: async (params) => {
    set({ loading: { ...get().loading, workOrders: true }, error: null })
    try {
      const workOrders = await getWorkOrders(params)
      set({ workOrders, loading: { ...get().loading, workOrders: false } })
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : '获取工单列表失败',
        loading: { ...get().loading, workOrders: false },
      })
      throw error
    }
  },

  fetchWorkOrderById: async (id) => {
    set({ loading: { ...get().loading, workOrders: true }, error: null })
    try {
      const workOrder = await getWorkOrderById(id)
      set({
        currentWorkOrder: workOrder,
        loading: { ...get().loading, workOrders: false },
      })
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : '获取工单详情失败',
        loading: { ...get().loading, workOrders: false },
      })
      throw error
    }
  },

  addWorkOrder: async (data) => {
    set({ loading: { ...get().loading, workOrders: true }, error: null })
    try {
      const newOrder = await createWorkOrder(data)
      set({
        workOrders: [...get().workOrders, newOrder],
        loading: { ...get().loading, workOrders: false },
      })
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : '创建工单失败',
        loading: { ...get().loading, workOrders: false },
      })
      throw error
    }
  },

  editWorkOrder: async (id, data) => {
    set({ loading: { ...get().loading, workOrders: true }, error: null })
    try {
      const updated = await updateWorkOrder(id, data)
      set({
        workOrders: get().workOrders.map((w) => (w.id === id ? updated : w)),
        loading: { ...get().loading, workOrders: false },
      })
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : '更新工单失败',
        loading: { ...get().loading, workOrders: false },
      })
      throw error
    }
  },

  assignWorkOrderById: async (id, assigneeId) => {
    set({ loading: { ...get().loading, workOrders: true }, error: null })
    try {
      const updated = await assignWorkOrder(id, assigneeId)
      set({
        workOrders: get().workOrders.map((w) => (w.id === id ? updated : w)),
        loading: { ...get().loading, workOrders: false },
      })
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : '派单失败',
        loading: { ...get().loading, workOrders: false },
      })
      throw error
    }
  },

  acceptWorkOrderById: async (id) => {
    set({ loading: { ...get().loading, workOrders: true }, error: null })
    try {
      const updated = await acceptWorkOrder(id)
      set({
        workOrders: get().workOrders.map((w) => (w.id === id ? updated : w)),
        loading: { ...get().loading, workOrders: false },
      })
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : '接单失败',
        loading: { ...get().loading, workOrders: false },
      })
      throw error
    }
  },

  completeWorkOrderById: async (id, photos) => {
    set({ loading: { ...get().loading, workOrders: true }, error: null })
    try {
      const updated = await completeWorkOrder(id, photos)
      set({
        workOrders: get().workOrders.map((w) => (w.id === id ? updated : w)),
        loading: { ...get().loading, workOrders: false },
      })
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : '完成工单失败',
        loading: { ...get().loading, workOrders: false },
      })
      throw error
    }
  },

  escalateWorkOrderById: async (id, reason) => {
    set({ loading: { ...get().loading, workOrders: true }, error: null })
    try {
      const updated = await escalateWorkOrder(id, reason)
      set({
        workOrders: get().workOrders.map((w) => (w.id === id ? updated : w)),
        loading: { ...get().loading, workOrders: false },
      })
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : '升级工单失败',
        loading: { ...get().loading, workOrders: false },
      })
      throw error
    }
  },

  fetchWaterSummary: async () => {
    set({ loading: { ...get().loading, waterStats: true }, error: null })
    try {
      const summary = await getWaterSummary()
      set({ waterSummary: summary, loading: { ...get().loading, waterStats: false } })
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : '获取用水汇总失败',
        loading: { ...get().loading, waterStats: false },
      })
      throw error
    }
  },

  fetchWaterUsageByField: async (month) => {
    set({ loading: { ...get().loading, waterStats: true }, error: null })
    try {
      const data = await getWaterUsageByField(month)
      set({ waterUsageByField: data, loading: { ...get().loading, waterStats: false } })
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : '获取田块用水数据失败',
        loading: { ...get().loading, waterStats: false },
      })
      throw error
    }
  },

  fetchWaterTrend: async (months = 6) => {
    set({ loading: { ...get().loading, waterStats: true }, error: null })
    try {
      const trend = await getWaterTrend(months)
      set({ waterTrend: trend, loading: { ...get().loading, waterStats: false } })
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : '获取用水趋势失败',
        loading: { ...get().loading, waterStats: false },
      })
      throw error
    }
  },

  fetchUsers: async (params) => {
    set({ loading: { ...get().loading, users: true }, error: null })
    try {
      const users = await getUsers(params)
      set({ users, loading: { ...get().loading, users: false } })
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : '获取用户列表失败',
        loading: { ...get().loading, users: false },
      })
      throw error
    }
  },

  addUser: async (data) => {
    set({ loading: { ...get().loading, users: true }, error: null })
    try {
      const newUser = await createUser(data)
      set({
        users: [...get().users, newUser],
        loading: { ...get().loading, users: false },
      })
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : '创建用户失败',
        loading: { ...get().loading, users: false },
      })
      throw error
    }
  },

  editUser: async (id, data) => {
    set({ loading: { ...get().loading, users: true }, error: null })
    try {
      const updated = await updateUser(id, data)
      set({
        users: get().users.map((u) => (u.id === id ? updated : u)),
        loading: { ...get().loading, users: false },
      })
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : '更新用户失败',
        loading: { ...get().loading, users: false },
      })
      throw error
    }
  },

  removeUser: async (id) => {
    set({ loading: { ...get().loading, users: true }, error: null })
    try {
      await deleteUser(id)
      set({
        users: get().users.filter((u) => u.id !== id),
        loading: { ...get().loading, users: false },
      })
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : '删除用户失败',
        loading: { ...get().loading, users: false },
      })
      throw error
    }
  },
}))
