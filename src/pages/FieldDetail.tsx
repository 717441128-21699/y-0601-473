import { useEffect, useState, useMemo } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  MapPin,
  User,
  Droplets,
  Sprout,
  Gauge,
  Activity,
  Settings2,
  Save,
  Waves,
} from 'lucide-react'
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'
import { useAppStore } from '@/store/app'
import { useAuthStore } from '@/store/auth'
import { cn } from '@/lib/utils'
import Table from '@/components/ui/Table'
import type { Column } from '@/components/ui/Table'
import StatusBadge from '@/components/ui/StatusBadge'
import Modal from '@/components/ui/Modal'
import type {
  Field,
  Sensor,
  Valve,
  IrrigationPlan,
  SensorType,
} from '../../shared/types'

const sensorTypeLabels: Record<SensorType, string> = {
  moisture: '湿度传感器',
  flow: '流量传感器',
  pressure: '压力传感器',
}

const sensorUnitLabels: Record<SensorType, string> = {
  moisture: '%',
  flow: 'm³/h',
  pressure: 'kPa',
}

function SectionTitle({ icon: Icon, children }: { icon: React.ElementType; children: React.ReactNode }) {
  return (
    <h3 className="text-base font-semibold text-white mb-4 flex items-center gap-2">
      <span className="w-1 h-4 bg-brand-500 rounded-full" />
      <Icon className="w-4 h-4 text-brand-400" />
      {children}
    </h3>
  )
}

function GlassCard({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        'rounded-2xl border border-white/5 bg-dark-800/40 backdrop-blur-xl p-5',
        className
      )}
    >
      {children}
    </div>
  )
}

export default function FieldDetail() {
  const navigate = useNavigate()
  const { id } = useParams<{ id: string }>()
  const fieldId = Number(id)

  const { user } = useAuthStore()
  const isOwner = user?.role === 'owner'

  const {
    fields,
    sensors,
    valves,
    irrigationPlans,
    users,
    fetchFields,
    fetchSensorsByFieldId,
    fetchValvesByFieldId,
    fetchIrrigationPlans,
    fetchUsers,
    editField,
  } = useAppStore()

  const [quotaModalOpen, setQuotaModalOpen] = useState(false)
  const [newQuota, setNewQuota] = useState(0)

  useEffect(() => {
    fetchFields()
    fetchSensorsByFieldId(fieldId)
    fetchValvesByFieldId(fieldId)
    fetchIrrigationPlans()
    fetchUsers()
  }, [fieldId])

  const field = useMemo(() => fields.find((f) => f.id === fieldId), [fields, fieldId])
  const fieldSensors = useMemo(() => sensors.filter((s) => s.fieldId === fieldId), [sensors, fieldId])
  const fieldValves = useMemo(() => valves.filter((v) => v.fieldId === fieldId), [valves, fieldId])
  const fieldPlans = useMemo(
    () =>
      irrigationPlans
        .filter((p) => p.fieldId === fieldId)
        .sort((a, b) => {
          const dateA = `${a.date} ${a.startTime}`
          const dateB = `${b.date} ${b.startTime}`
          return dateB.localeCompare(dateA)
        })
        .slice(0, 10),
    [irrigationPlans, fieldId]
  )
  const farmer = useMemo(
    () => (field?.farmerId ? users.find((u) => u.id === field.farmerId) : undefined),
    [field, users]
  )

  const moistureTrendData = useMemo(() => {
    const data = []
    const now = new Date()
    for (let i = 6; i >= 0; i--) {
      const date = new Date(now.getTime() - i * 86400000)
      const label = `${date.getMonth() + 1}/${date.getDate()}`
      const base = field?.soilMoisture ?? 50
      const variation = Math.sin(i * 0.8) * 8 + (Math.random() - 0.5) * 6
      data.push({
        date: label,
        湿度: Math.round(Math.max(20, Math.min(85, base + variation))),
      })
    }
    return data
  }, [field])

  const waterUsageData = useMemo(() => {
    const data = []
    const now = new Date()
    for (let i = 29; i >= 0; i--) {
      const date = new Date(now.getTime() - i * 86400000)
      const label = `${date.getDate()}`
      const hasIrrigation = Math.random() > 0.3
      const amount = hasIrrigation ? Math.round(20 + Math.random() * 50) : 0
      data.push({
        date: label,
        用水量: amount,
      })
    }
    return data
  }, [fieldId])

  const usagePercent = field && field.monthlyQuota > 0
    ? Math.round((field.currentUsage / field.monthlyQuota) * 100)
    : 0

  const handleOpenQuotaModal = () => {
    if (field) {
      setNewQuota(field.monthlyQuota)
      setQuotaModalOpen(true)
    }
  }

  const handleSaveQuota = async () => {
    if (field && newQuota > 0) {
      await editField(field.id, { monthlyQuota: newQuota })
      setQuotaModalOpen(false)
    }
  }

  const sensorColumns: Column<Sensor>[] = [
    {
      key: 'code',
      title: '设备编号',
      render: (row) => <span className="font-mono text-sm text-white/80">{row.code}</span>,
    },
    {
      key: 'type',
      title: '类型',
      render: (row) => (
        <span className="inline-flex items-center rounded-md bg-brand-500/10 px-2 py-0.5 text-xs font-medium text-brand-400">
          {sensorTypeLabels[row.type]}
        </span>
      ),
    },
    {
      key: 'status',
      title: '状态',
      align: 'center',
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: 'lastValue',
      title: '实时数值',
      align: 'right',
      render: (row) => (
        <span className="font-semibold text-brand-400">
          {row.lastValue.toFixed(1)}
          <span className="text-xs text-white/40 ml-1">{sensorUnitLabels[row.type]}</span>
        </span>
      ),
    },
    {
      key: 'lastUpdate',
      title: '最后更新',
      align: 'right',
      render: (row) => (
        <span className="text-xs text-white/40">
          {new Date(row.lastUpdate).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}
        </span>
      ),
    },
  ]

  const planColumns: Column<IrrigationPlan>[] = [
    {
      key: 'date',
      title: '日期',
      render: (row) => <span className="text-white/80">{row.date}</span>,
    },
    {
      key: 'time',
      title: '时段',
      render: (row) => (
        <span className="text-white/70">
          {row.startTime} - {row.endTime}
        </span>
      ),
    },
    {
      key: 'waterAmount',
      title: '用水量(m³)',
      align: 'right',
      render: (row) => <span className="font-medium text-brand-400">{row.waterAmount}</span>,
    },
    {
      key: 'isAuto',
      title: '类型',
      align: 'center',
      render: (row) => (
        <span
          className={cn(
            'inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium',
            row.isAuto
              ? 'bg-blue-500/10 text-blue-400'
              : 'bg-purple-500/10 text-purple-400'
          )}
        >
          {row.isAuto ? '自动' : '手动'}
        </span>
      ),
    },
    {
      key: 'status',
      title: '状态',
      align: 'center',
      render: (row) => <StatusBadge status={row.status} />,
    },
  ]

  if (!field) {
    return (
      <div className="min-h-screen bg-dark-900 text-white grid-bg p-6 flex items-center justify-center">
        <div className="text-center">
          <p className="text-white/50">田块不存在</p>
          <button
            onClick={() => navigate('/fields')}
            className="mt-4 rounded-xl bg-brand-500 px-4 py-2 text-sm font-medium text-white hover:bg-brand-600 transition-colors"
          >
            返回列表
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-dark-900 text-white grid-bg p-6">
      <div className="max-w-[1800px] mx-auto space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate('/fields')}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/5 bg-white/5 text-white/60 transition-all hover:border-brand-500/30 hover:bg-brand-500/10 hover:text-brand-400"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-2xl font-bold text-glow">{field.name}</h1>
                <StatusBadge status={field.status} />
              </div>
              <p className="text-slate-400 text-sm mt-1">田块详情监控与管理</p>
            </div>
          </div>

          {isOwner && (
            <button
              onClick={handleOpenQuotaModal}
              className="flex items-center gap-2 rounded-xl border border-brand-500/30 bg-brand-500/10 px-4 py-2.5 text-sm font-medium text-brand-400 transition-all hover:bg-brand-500/20"
            >
              <Settings2 className="h-4 w-4" />
              调整配额
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <GlassCard>
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-500/15 border border-brand-500/20">
                <Sprout className="h-5 w-5 text-brand-400" />
              </div>
              <div>
                <p className="text-xs text-white/50">种植作物</p>
                <p className="text-lg font-semibold text-white mt-0.5">{field.cropName}</p>
                <p className="text-xs text-white/40">{field.cropType}</p>
              </div>
            </div>
          </GlassCard>

          <GlassCard>
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-water-500/15 border border-water-500/20">
                <MapPin className="h-5 w-5 text-water-500" />
              </div>
              <div>
                <p className="text-xs text-white/50">面积</p>
                <p className="text-lg font-semibold text-white mt-0.5">{field.area.toLocaleString()} m²</p>
                <p className="text-xs text-white/40">
                  {field.location.lat.toFixed(2)}, {field.location.lng.toFixed(2)}
                </p>
              </div>
            </div>
          </GlassCard>

          <GlassCard>
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-purple-500/15 border border-purple-500/20">
                <User className="h-5 w-5 text-purple-400" />
              </div>
              <div>
                <p className="text-xs text-white/50">负责人农户</p>
                <p className="text-lg font-semibold text-white mt-0.5">
                  {farmer?.name ?? '未分配'}
                </p>
                <p className="text-xs text-white/40">{farmer?.phone ?? '-'}</p>
              </div>
            </div>
          </GlassCard>

          <GlassCard>
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-warn-500/15 border border-warn-500/20">
                <Droplets className="h-5 w-5 text-warn-500" />
              </div>
              <div>
                <p className="text-xs text-white/50">月度用水配额</p>
                <p className="text-lg font-semibold text-white mt-0.5">
                  {field.currentUsage}/{field.monthlyQuota} m³
                </p>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/5">
                  <div
                    className={cn(
                      'h-full rounded-full transition-all',
                      usagePercent >= 95
                        ? 'bg-red-500'
                        : usagePercent >= 80
                        ? 'bg-warn-500'
                        : 'bg-brand-500'
                    )}
                    style={{ width: `${Math.min(usagePercent, 100)}%` }}
                  />
                </div>
              </div>
            </div>
          </GlassCard>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <GlassCard className="min-h-[340px]">
            <SectionTitle icon={Activity}>土壤湿度趋势（最近7天）</SectionTitle>
            <div className="h-[260px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={moistureTrendData} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
                  <defs>
                    <linearGradient id="moistureGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#22c55e" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
                  <XAxis
                    dataKey="date"
                    tick={{ fill: '#94a3b8', fontSize: 11 }}
                    axisLine={{ stroke: '#475569' }}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: '#94a3b8', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    domain={[0, 100]}
                    tickFormatter={(v) => `${v}%`}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#1e293b',
                      border: '1px solid rgba(34,197,94,0.2)',
                      borderRadius: '8px',
                      color: 'white',
                    }}
                    formatter={(value: number) => [`${value}%`, '土壤湿度']}
                  />
                  <Line
                    type="monotone"
                    dataKey="湿度"
                    stroke="#22c55e"
                    strokeWidth={2.5}
                    dot={{ fill: '#22c55e', r: 3, strokeWidth: 2, stroke: '#0f172a' }}
                    activeDot={{ r: 5, stroke: '#22c55e', strokeWidth: 2, fill: '#0f172a' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </GlassCard>

          <GlassCard className="min-h-[340px]">
            <SectionTitle icon={Waves}>本月用水明细</SectionTitle>
            <div className="h-[260px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={waterUsageData} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
                  <XAxis
                    dataKey="date"
                    tick={{ fill: '#94a3b8', fontSize: 10 }}
                    axisLine={{ stroke: '#475569' }}
                    tickLine={false}
                    interval={3}
                  />
                  <YAxis
                    tick={{ fill: '#94a3b8', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => `${v}m³`}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#1e293b',
                      border: '1px solid rgba(14,165,233,0.2)',
                      borderRadius: '8px',
                      color: 'white',
                    }}
                    formatter={(value: number) => [`${value} m³`, '用水量']}
                  />
                  <Bar dataKey="用水量" fill="#0ea5e9" radius={[4, 4, 0, 0]} barSize={12} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </GlassCard>
        </div>

        <GlassCard>
          <SectionTitle icon={Gauge}>关联传感器</SectionTitle>
          {fieldSensors.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {fieldSensors.map((sensor) => (
                <div
                  key={sensor.id}
                  className="rounded-xl border border-white/5 bg-white/[0.02] p-4 transition-all hover:border-brand-500/20 hover:bg-white/[0.04]"
                >
                  <div className="flex items-center justify-between mb-3">
                    <span className="font-mono text-xs text-white/60">{sensor.code}</span>
                    <StatusBadge status={sensor.status} />
                  </div>
                  <div className="flex items-end justify-between">
                    <div>
                      <p className="text-xs text-white/40">{sensorTypeLabels[sensor.type]}</p>
                      <p className="text-2xl font-bold text-brand-400 mt-1">
                        {sensor.lastValue.toFixed(1)}
                        <span className="text-sm text-white/40 ml-1">{sensorUnitLabels[sensor.type]}</span>
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-white/30">更新于</p>
                      <p className="text-xs text-white/50 mt-0.5">
                        {new Date(sensor.lastUpdate).toLocaleTimeString('zh-CN', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-white/40 text-center py-8">暂无传感器</p>
          )}
        </GlassCard>

        <GlassCard>
          <SectionTitle icon={Droplets}>关联阀门</SectionTitle>
          {fieldValves.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {fieldValves.map((valve) => (
                <div
                  key={valve.id}
                  className="rounded-xl border border-white/5 bg-white/[0.02] p-4 transition-all hover:border-brand-500/20 hover:bg-white/[0.04]"
                >
                  <div className="flex items-center justify-between mb-3">
                    <span className="font-mono text-xs text-white/60">{valve.code}</span>
                    <StatusBadge status={valve.status} />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-xs text-white/40">当前流量</p>
                      <p className="text-lg font-semibold text-water-500 mt-1">
                        {valve.currentFlow.toFixed(1)}
                        <span className="text-xs text-white/40 ml-1">m³/h</span>
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-white/40">管道压力</p>
                      <p className="text-lg font-semibold text-warn-500 mt-1">
                        {valve.currentPressure.toFixed(0)}
                        <span className="text-xs text-white/40 ml-1">kPa</span>
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-white/40 text-center py-8">暂无阀门</p>
          )}
        </GlassCard>

        <GlassCard>
          <SectionTitle icon={Activity}>历史灌溉计划（最近10条）</SectionTitle>
          <Table<IrrigationPlan>
            columns={planColumns}
            data={fieldPlans}
            pageSize={10}
            showPagination={false}
            emptyText="暂无灌溉记录"
          />
        </GlassCard>
      </div>

      <Modal
        open={quotaModalOpen}
        onClose={() => setQuotaModalOpen(false)}
        title="调整月度用水配额"
        size="sm"
        footer={
          <>
            <button
              onClick={() => setQuotaModalOpen(false)}
              className="rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-sm text-white/70 transition-all hover:bg-white/10"
            >
              取消
            </button>
            <button
              onClick={handleSaveQuota}
              className="flex items-center gap-2 rounded-xl bg-brand-500 px-4 py-2 text-sm font-medium text-white transition-all hover:bg-brand-600"
            >
              <Save className="h-4 w-4" />
              保存
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="rounded-xl border border-brand-500/10 bg-brand-500/5 p-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-white/60">当前配额</span>
              <span className="text-lg font-semibold text-brand-400">{field.monthlyQuota} m³</span>
            </div>
            <div className="flex items-center justify-between mt-2">
              <span className="text-sm text-white/60">已使用</span>
              <span className="text-lg font-semibold text-white">
                {field.currentUsage} m³
                <span className="text-sm text-white/40 ml-2">({usagePercent}%)</span>
              </span>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm text-white/60">新月度配额 (m³)</label>
            <input
              type="number"
              value={newQuota}
              onChange={(e) => setNewQuota(Number(e.target.value))}
              min="0"
              className="w-full rounded-xl border border-white/5 bg-white/5 px-3 py-2.5 text-sm text-white placeholder:text-white/30 focus:border-brand-500/30 focus:outline-none focus:ring-1 focus:ring-brand-500/20"
            />
          </div>
        </div>
      </Modal>
    </div>
  )
}
