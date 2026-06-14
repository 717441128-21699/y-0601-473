import type {
  User,
  Field,
  Sensor,
  IrrigationPlan,
  Valve,
  Pump,
  WorkOrder,
  WaterRecord,
  WaterSummary,
  FieldWaterStat,
  MonthlyTrendItem,
} from '../../shared/types.js'

const now = new Date()
const today = now.toISOString().split('T')[0]
const yesterday = new Date(now.getTime() - 86400000).toISOString().split('T')[0]

export const mockUsers: User[] = [
  {
    id: 1,
    username: 'owner',
    password: '123456',
    name: '张农场主',
    role: 'owner',
    phone: '13800000001',
    status: 'active',
  },
  {
    id: 2,
    username: 'tech',
    password: '123456',
    name: '李技术员',
    role: 'technician',
    phone: '13800000002',
    status: 'active',
  },
  {
    id: 3,
    username: 'repair',
    password: '123456',
    name: '王维修工',
    role: 'repairman',
    phone: '13800000003',
    status: 'active',
  },
  {
    id: 4,
    username: 'farmer',
    password: '123456',
    name: '赵农户',
    role: 'farmer',
    phone: '13800000004',
    status: 'active',
    fieldIds: [1, 2, 3],
  },
]

export const mockFields: Field[] = [
  {
    id: 1,
    name: '东一号田',
    area: 5000,
    cropType: 'grain',
    cropName: '小麦',
    location: { lat: 34.75, lng: 113.62 },
    monthlyQuota: 800,
    currentUsage: 520,
    soilMoisture: 45,
    status: 'normal',
    farmerId: 4,
  },
  {
    id: 2,
    name: '东二号田',
    area: 6000,
    cropType: 'grain',
    cropName: '玉米',
    location: { lat: 34.76, lng: 113.63 },
    monthlyQuota: 960,
    currentUsage: 780,
    soilMoisture: 32,
    status: 'warning',
    farmerId: 4,
  },
  {
    id: 3,
    name: '西一号田',
    area: 4500,
    cropType: 'rice',
    cropName: '水稻',
    location: { lat: 34.74, lng: 113.61 },
    monthlyQuota: 1200,
    currentUsage: 650,
    soilMoisture: 68,
    status: 'normal',
    farmerId: 4,
  },
  {
    id: 4,
    name: '西二号田',
    area: 3500,
    cropType: 'vegetable',
    cropName: '西红柿',
    location: { lat: 34.73, lng: 113.6 },
    monthlyQuota: 700,
    currentUsage: 720,
    soilMoisture: 28,
    status: 'suspended',
  },
  {
    id: 5,
    name: '南一号田',
    area: 8000,
    cropType: 'grain',
    cropName: '大豆',
    location: { lat: 34.72, lng: 113.64 },
    monthlyQuota: 1000,
    currentUsage: 450,
    soilMoisture: 52,
    status: 'normal',
  },
  {
    id: 6,
    name: '南二号田',
    area: 4000,
    cropType: 'vegetable',
    cropName: '黄瓜',
    location: { lat: 34.71, lng: 113.65 },
    monthlyQuota: 800,
    currentUsage: 320,
    soilMoisture: 58,
    status: 'normal',
  },
  {
    id: 7,
    name: '北一号田',
    area: 5500,
    cropType: 'rice',
    cropName: '水稻',
    location: { lat: 34.77, lng: 113.59 },
    monthlyQuota: 1500,
    currentUsage: 890,
    soilMoisture: 72,
    status: 'normal',
  },
  {
    id: 8,
    name: '北二号田',
    area: 3000,
    cropType: 'vegetable',
    cropName: '辣椒',
    location: { lat: 34.78, lng: 113.58 },
    monthlyQuota: 600,
    currentUsage: 210,
    soilMoisture: 65,
    status: 'normal',
  },
]

export const mockSensors: Sensor[] = (() => {
  const sensors: Sensor[] = []
  let id = 1
  for (const field of mockFields) {
    sensors.push({
      id: id++,
      code: `MS-${field.id.toString().padStart(3, '0')}-M`,
      fieldId: field.id,
      type: 'moisture',
      status: id % 7 === 0 ? 'error' : id % 5 === 0 ? 'offline' : 'online',
      lastValue: field.soilMoisture + Math.random() * 10 - 5,
      lastUpdate: new Date(now.getTime() - Math.random() * 3600000).toISOString(),
    })
    sensors.push({
      id: id++,
      code: `MS-${field.id.toString().padStart(3, '0')}-F`,
      fieldId: field.id,
      type: 'flow',
      status: 'online',
      lastValue: Math.random() * 50,
      lastUpdate: new Date(now.getTime() - Math.random() * 1800000).toISOString(),
    })
    sensors.push({
      id: id++,
      code: `MS-${field.id.toString().padStart(3, '0')}-P`,
      fieldId: field.id,
      type: 'pressure',
      status: 'online',
      lastValue: 200 + Math.random() * 100,
      lastUpdate: new Date(now.getTime() - Math.random() * 1800000).toISOString(),
    })
  }
  return sensors
})()

export const mockValves: Valve[] = mockFields.map((field, idx) => ({
  id: field.id,
  code: `V-${field.id.toString().padStart(3, '0')}`,
  fieldId: field.id,
  status: idx === 2 ? 'error' : idx % 3 === 0 ? 'open' : 'closed',
  currentFlow: idx % 3 === 0 ? 30 + Math.random() * 20 : 0,
  currentPressure: 200 + Math.random() * 80,
}))

export const mockPumps: Pump[] = [
  {
    id: 1,
    code: 'P-001',
    status: 'running',
    totalRuntime: 1256,
    todayRuntime: 4.5,
    lastMaintenance: '2026-05-10',
  },
  {
    id: 2,
    code: 'P-002',
    status: 'stopped',
    totalRuntime: 980,
    todayRuntime: 0,
    lastMaintenance: '2026-05-20',
  },
]

const cropWaterNeed: Record<string, { perHour: number; duration: number }> = {
  小麦: { perHour: 8, duration: 2 },
  玉米: { perHour: 10, duration: 2.5 },
  水稻: { perHour: 15, duration: 3 },
  西红柿: { perHour: 12, duration: 2 },
  大豆: { perHour: 7, duration: 2 },
  黄瓜: { perHour: 11, duration: 2 },
  辣椒: { perHour: 9, duration: 1.5 },
}

function generatePlans(): IrrigationPlan[] {
  const plans: IrrigationPlan[] = []
  let id = 1
  const nowHour = now.getHours()

  for (let dayOffset = 0; dayOffset < 8; dayOffset++) {
    const date = new Date(now.getTime() + dayOffset * 86400000)
    const dateStr = date.toISOString().split('T')[0]

    for (const field of mockFields) {
      if (field.status === 'suspended') continue

      const need = cropWaterNeed[field.cropName] || { perHour: 8, duration: 2 }
      const isDry = field.soilMoisture < 50
      if (!isDry && dayOffset > 2 && Math.random() > 0.4) continue

      const startHour = 5 + Math.floor(Math.random() * 4)
      const duration = need.duration + Math.random() * 1.5
      const endHour = Math.min(startHour + Math.ceil(duration), 23)
      const waterAmount = Math.round(need.perHour * duration * (field.area / 1000) * 10) / 10

      let status: IrrigationPlan['status'] = 'pending'
      if (dayOffset === 0) {
        if (nowHour >= startHour && nowHour < endHour) {
          status = 'running'
        } else if (nowHour >= endHour) {
          status = Math.random() > 0.1 ? 'completed' : 'cancelled'
        }
      } else if (dayOffset < 0) {
        status = Math.random() > 0.1 ? 'completed' : 'cancelled'
      }

      plans.push({
        id: id++,
        fieldId: field.id,
        date: dateStr,
        startTime: `${String(startHour).padStart(2, '0')}:00`,
        endTime: `${String(endHour).padStart(2, '0')}:00`,
        waterAmount,
        status,
        isAuto: true,
        reason: isDry ? '土壤湿度低于阈值，自动灌溉' : undefined,
      })
    }
  }
  return plans
}

export const mockIrrigationPlans: IrrigationPlan[] = generatePlans()

export const mockWorkOrders: WorkOrder[] = [
  {
    id: 1,
    code: 'WO-20260615-001',
    type: 'valve_fault',
    priority: 'high',
    status: 'assigned',
    location: '西一号田阀门V-003',
    description: '阀门无法正常开启，检测到压力异常',
    assigneeId: 3,
    creatorId: 2,
    createdAt: new Date(now.getTime() - 3600000).toISOString(),
    photos: [],
    timeline: [
      { time: new Date(now.getTime() - 3600000).toISOString(), action: '工单创建', operator: '李技术员' },
      { time: new Date(now.getTime() - 3000000).toISOString(), action: '已派单给王维修工', operator: '李技术员' },
    ],
  },
  {
    id: 2,
    code: 'WO-20260615-002',
    type: 'sensor_fault',
    priority: 'medium',
    status: 'accepted',
    location: '东二号田湿度传感器',
    description: '传感器数据异常，读数波动过大',
    assigneeId: 3,
    creatorId: 2,
    createdAt: new Date(now.getTime() - 7200000).toISOString(),
    acceptedAt: new Date(now.getTime() - 5400000).toISOString(),
    photos: [],
    timeline: [
      { time: new Date(now.getTime() - 7200000).toISOString(), action: '工单创建', operator: '李技术员' },
      { time: new Date(now.getTime() - 6000000).toISOString(), action: '已派单给王维修工', operator: '李技术员' },
      { time: new Date(now.getTime() - 5400000).toISOString(), action: '维修工已接单', operator: '王维修工' },
    ],
  },
  {
    id: 3,
    code: 'WO-20260614-001',
    type: 'leak',
    priority: 'high',
    status: 'completed',
    location: '南一号田主管线',
    description: '管道渗漏，已修复',
    assigneeId: 3,
    creatorId: 1,
    createdAt: new Date(now.getTime() - 86400000).toISOString(),
    acceptedAt: new Date(now.getTime() - 82800000).toISOString(),
    completedAt: new Date(now.getTime() - 72000000).toISOString(),
    photos: ['repair1.jpg', 'repair2.jpg'],
    timeline: [
      { time: new Date(now.getTime() - 86400000).toISOString(), action: '工单创建', operator: '张农场主' },
      { time: new Date(now.getTime() - 84600000).toISOString(), action: '已派单给王维修工', operator: '张农场主' },
      { time: new Date(now.getTime() - 82800000).toISOString(), action: '维修工已接单', operator: '王维修工' },
      { time: new Date(now.getTime() - 72000000).toISOString(), action: '维修完成', operator: '王维修工' },
    ],
  },
  {
    id: 4,
    code: 'WO-20260615-003',
    type: 'pump_fault',
    priority: 'low',
    status: 'pending',
    location: '二号水泵',
    description: '水泵运行时有异响，需检查',
    creatorId: 2,
    createdAt: new Date(now.getTime() - 1800000).toISOString(),
    photos: [],
    timeline: [
      { time: new Date(now.getTime() - 1800000).toISOString(), action: '工单创建', operator: '李技术员' },
    ],
  },
]

export const mockWaterRecords: WaterRecord[] = (() => {
  const records: WaterRecord[] = []
  let id = 1
  for (let i = 0; i < 30; i++) {
    const date = new Date(now.getTime() - i * 86400000).toISOString().split('T')[0]
    for (const field of mockFields) {
      if (Math.random() > 0.3) {
        const amount = 20 + Math.random() * 60
        records.push({
          id: id++,
          fieldId: field.id,
          date,
          amount: Math.round(amount * 10) / 10,
          startTime: `${String(5 + Math.floor(Math.random() * 2)).padStart(2, '0')}:${String(Math.floor(Math.random() * 60)).padStart(2, '0')}`,
          endTime: `${String(7 + Math.floor(Math.random() * 2)).padStart(2, '0')}:${String(Math.floor(Math.random() * 60)).padStart(2, '0')}`,
        })
      }
    }
  }
  return records
})()

export const mockWaterSummary: WaterSummary = (() => {
  const totalQuota = mockFields.reduce((sum, f) => sum + f.monthlyQuota, 0)
  const totalUsage = mockFields.reduce((sum, f) => sum + f.currentUsage, 0)
  return {
    totalUsage: Math.round(totalUsage * 10) / 10,
    totalQuota,
    usageRate: Math.round((totalUsage / totalQuota) * 1000) / 10,
    savedWater: Math.round(totalQuota * 0.12 * 10) / 10,
    utilizationRate: 87.5,
  }
})()

export const mockWaterUsageByField: FieldWaterStat[] = mockFields.map((f) => ({
  fieldId: f.id,
  fieldName: f.name,
  usage: f.currentUsage,
  quota: f.monthlyQuota,
  rate: Math.round((f.currentUsage / f.monthlyQuota) * 1000) / 10,
}))

export const mockWaterTrend: MonthlyTrendItem[] = (() => {
  const months: MonthlyTrendItem[] = []
  const totalQuota = mockFields.reduce((sum, f) => sum + f.monthlyQuota, 0)
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 30 * 86400000)
    const month = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    const usageFactor = 0.7 + Math.random() * 0.4
    months.push({
      month,
      usage: Math.round(totalQuota * usageFactor * 10) / 10,
      quota: totalQuota,
    })
  }
  return months
})()

export interface DataStore {
  users: User[]
  fields: Field[]
  sensors: Sensor[]
  valves: Valve[]
  pumps: Pump[]
  irrigationPlans: IrrigationPlan[]
  workOrders: WorkOrder[]
  waterRecords: WaterRecord[]
  waterSummary: WaterSummary
  waterUsageByField: FieldWaterStat[]
  waterTrend: MonthlyTrendItem[]
  nextIds: {
    user: number
    field: number
    sensor: number
    valve: number
    pump: number
    irrigationPlan: number
    workOrder: number
    waterRecord: number
  }
}

export const dataStore: DataStore = {
  users: [...mockUsers],
  fields: [...mockFields],
  sensors: [...mockSensors],
  valves: [...mockValves],
  pumps: [...mockPumps],
  irrigationPlans: [...mockIrrigationPlans],
  workOrders: [...mockWorkOrders],
  waterRecords: [...mockWaterRecords],
  waterSummary: mockWaterSummary,
  waterUsageByField: [...mockWaterUsageByField],
  waterTrend: [...mockWaterTrend],
  nextIds: {
    user: mockUsers.length + 1,
    field: mockFields.length + 1,
    sensor: mockSensors.length + 1,
    valve: mockValves.length + 1,
    pump: mockPumps.length + 1,
    irrigationPlan: mockIrrigationPlans.length + 1,
    workOrder: mockWorkOrders.length + 1,
    waterRecord: mockWaterRecords.length + 1,
  },
}
