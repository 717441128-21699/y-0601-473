import { useState, useEffect, useMemo } from 'react'
import {
  Filter,
  ChevronDown,
  Zap,
  ZapOff,
  AlertTriangle,
  Droplets,
  Gauge,
} from 'lucide-react'
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts'
import { useAppStore } from '@/store/app'
import { cn } from '@/lib/utils'
import Modal from '@/components/ui/Modal'
import StatusBadge from '@/components/ui/StatusBadge'
import type { Valve, ValveStatus, Field } from '../../shared/types'

function generate24HourData() {
  const data = []
  const now = new Date()
  for (let i = 23; i >= 0; i--) {
    const time = new Date(now.getTime() - i * 3600000)
    data.push({
      time: `${time.getHours()}:00`,
      流量: 20 + Math.random() * 30,
      压力: 180 + Math.random() * 80,
    })
  }
  return data
}

const statusIconConfig: Record<ValveStatus, { icon: React.ElementType; color: string; bg: string; label: string }> = {
  open: { icon: Zap, color: 'text-brand-400', bg: 'bg-brand-500/15 border-brand-500/30', label: '开启' },
  closed: { icon: ZapOff, color: 'text-white/40', bg: 'bg-white/5 border-white/10', label: '关闭' },
  error: { icon: AlertTriangle, color: 'text-red-400', bg: 'bg-red-500/15 border-red-500/30', label: '故障' },
}

function ToggleSwitch({
  checked,
  onChange,
  disabled,
}: {
  checked: boolean
  onChange: (v: boolean) => void
  disabled?: boolean
}) {
  return (
    <button
      onClick={() => !disabled && onChange(!checked)}
      disabled={disabled}
      className={cn(
        'relative inline-flex h-8 w-16 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-300 ease-in-out focus:outline-none',
        checked ? 'bg-brand-500' : 'bg-white/10',
        disabled && 'opacity-50 cursor-not-allowed'
      )}
    >
      <span
        className={cn(
          'pointer-events-none inline-block h-7 w-7 transform rounded-full bg-white shadow-lg ring-0 transition duration-300 ease-in-out',
          checked ? 'translate-x-8' : 'translate-x-0'
        )}
      />
    </button>
  )
}

export default function ValveControl() {
  const {
    valves,
    fields,
    fetchValves,
    fetchFields,
    openValveById,
    closeValveById,
  } = useAppStore()

  const [fieldFilter, setFieldFilter] = useState<string>('all')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [detailModalOpen, setDetailModalOpen] = useState(false)
  const [currentValve, setCurrentValve] = useState<Valve | null>(null)
  const [togglingId, setTogglingId] = useState<number | null>(null)

  const fieldMap = useMemo(() => {
    const map: Record<number, Field> = {}
    fields.forEach((f) => (map[f.id] = f))
    return map
  }, [fields])

  const chartData = useMemo(() => generate24HourData(), [])

  useEffect(() => {
    fetchValves()
    fetchFields()
  }, [])

  const filteredValves = useMemo(() => {
    return valves.filter((v) => {
      if (fieldFilter !== 'all' && String(v.fieldId) !== fieldFilter) return false
      if (statusFilter !== 'all' && v.status !== statusFilter) return false
      return true
    })
  }, [valves, fieldFilter, statusFilter])

  const handleToggle = async (valve: Valve) => {
    if (valve.status === 'error') return
    setTogglingId(valve.id)
    try {
      if (valve.status === 'open') {
        await closeValveById(valve.id)
      } else {
        await openValveById(valve.id)
      }
    } finally {
      setTogglingId(null)
    }
  }

  const handleOpenDetail = (valve: Valve) => {
    setCurrentValve(valve)
    setDetailModalOpen(true)
  }

  return (
    <div className="min-h-screen bg-dark-900 text-white p-6">
      <div className="max-w-[1600px] mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">阀门控制</h1>
            <p className="text-sm text-white/40 mt-1">实时控制和监控所有阀门状态</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 p-4 rounded-2xl border border-white/5 bg-dark-800/40 backdrop-blur-xl">
          <div className="flex items-center gap-2 text-white/40">
            <Filter className="h-4 w-4" />
            <span className="text-sm">筛选：</span>
          </div>

          <div className="relative">
            <select
              value={fieldFilter}
              onChange={(e) => setFieldFilter(e.target.value)}
              className="appearance-none bg-dark-700/60 border border-white/5 rounded-lg pl-3 pr-8 py-2 text-sm text-white focus:outline-none focus:border-brand-500/40 cursor-pointer"
            >
              <option value="all">全部田块</option>
              {fields.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
            <ChevronDown className="w-4 h-4 absolute right-2.5 top-1/2 -translate-y-1/2 text-white/40 pointer-events-none" />
          </div>

          <div className="relative">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="appearance-none bg-dark-700/60 border border-white/5 rounded-lg pl-3 pr-8 py-2 text-sm text-white focus:outline-none focus:border-brand-500/40 cursor-pointer"
            >
              <option value="all">全部状态</option>
              <option value="open">开启</option>
              <option value="closed">关闭</option>
              <option value="error">故障</option>
            </select>
            <ChevronDown className="w-4 h-4 absolute right-2.5 top-1/2 -translate-y-1/2 text-white/40 pointer-events-none" />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredValves.map((valve) => {
            const statusConfig = statusIconConfig[valve.status]
            const StatusIcon = statusConfig.icon
            const isOpen = valve.status === 'open'

            return (
              <div
                key={valve.id}
                onClick={() => handleOpenDetail(valve)}
                className={cn(
                  'group relative overflow-hidden rounded-2xl border p-5 backdrop-blur-xl transition-all duration-300 cursor-pointer',
                  valve.status === 'error'
                    ? 'border-red-500/20 bg-dark-800/40 hover:border-red-500/40 hover:shadow-lg hover:shadow-red-500/5'
                    : isOpen
                    ? 'border-brand-500/20 bg-dark-800/40 hover:border-brand-500/40 hover:shadow-lg hover:shadow-brand-500/5'
                    : 'border-white/5 bg-dark-800/40 hover:border-white/10'
                )}
              >
                {isOpen && (
                  <div className="absolute inset-0 bg-gradient-to-br from-brand-500/5 via-transparent to-transparent opacity-100" />
                )}
                {valve.status === 'error' && (
                  <div className="absolute inset-0 bg-gradient-to-br from-red-500/5 via-transparent to-transparent opacity-100" />
                )}

                <div className="relative">
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <div className="font-mono text-sm text-white">{valve.code}</div>
                      <div className="text-xs text-white/40 mt-0.5">
                        {fieldMap[valve.fieldId]?.name || `田块#${valve.fieldId}`}
                      </div>
                    </div>
                    <div
                      className={cn(
                        'flex h-14 w-14 items-center justify-center rounded-2xl border',
                        statusConfig.bg
                      )}
                    >
                      <StatusIcon
                        className={cn(
                          'h-7 w-7',
                          statusConfig.color,
                          isOpen && 'animate-pulse-slow'
                        )}
                      />
                    </div>
                  </div>

                  <div className="mb-4">
                    <StatusBadge status={valve.status} />
                  </div>

                  <div className="grid grid-cols-2 gap-3 mb-4">
                    <div className="rounded-xl border border-white/5 bg-dark-700/30 p-3">
                      <div className="flex items-center gap-1.5 text-xs text-white/40 mb-1">
                        <Droplets className="h-3 w-3" />
                        流量
                      </div>
                      <div className="flex items-baseline gap-1">
                        <span className="text-lg font-bold text-brand-400">
                          {valve.currentFlow.toFixed(1)}
                        </span>
                        <span className="text-xs text-white/40">L/min</span>
                      </div>
                    </div>
                    <div className="rounded-xl border border-white/5 bg-dark-700/30 p-3">
                      <div className="flex items-center gap-1.5 text-xs text-white/40 mb-1">
                        <Gauge className="h-3 w-3" />
                        压力
                      </div>
                      <div className="flex items-baseline gap-1">
                        <span className="text-lg font-bold text-purple-400">
                          {valve.currentPressure.toFixed(0)}
                        </span>
                        <span className="text-xs text-white/40">kPa</span>
                      </div>
                    </div>
                  </div>

                  <div
                    className="flex items-center justify-between"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <span className="text-sm text-white/60">
                      {isOpen ? '点击关闭' : '点击开启'}
                    </span>
                    <ToggleSwitch
                      checked={isOpen}
                      onChange={() => handleToggle(valve)}
                      disabled={valve.status === 'error' || togglingId === valve.id}
                    />
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        {filteredValves.length === 0 && (
          <div className="text-center py-16 text-white/40">
            暂无符合条件的阀门
          </div>
        )}
      </div>

      <Modal
        open={detailModalOpen}
        onClose={() => {
          setDetailModalOpen(false)
          setCurrentValve(null)
        }}
        title={currentValve ? `阀门详情 - ${currentValve.code}` : ''}
        size="xl"
      >
        {currentValve && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="rounded-xl border border-white/5 bg-dark-700/30 p-4">
                <div className="text-xs text-white/40 mb-1">所属田块</div>
                <div className="text-white font-medium">
                  {fieldMap[currentValve.fieldId]?.name || `田块#${currentValve.fieldId}`}
                </div>
              </div>
              <div className="rounded-xl border border-white/5 bg-dark-700/30 p-4">
                <div className="text-xs text-white/40 mb-1">当前状态</div>
                <StatusBadge status={currentValve.status} />
              </div>
              <div className="rounded-xl border border-white/5 bg-dark-700/30 p-4">
                <div className="text-xs text-white/40 mb-1">实时数据</div>
                <div className="flex gap-4">
                  <div className="flex items-baseline gap-1">
                    <span className="text-brand-400 font-bold">{currentValve.currentFlow.toFixed(1)}</span>
                    <span className="text-xs text-white/40">L/min</span>
                  </div>
                  <div className="flex items-baseline gap-1">
                    <span className="text-purple-400 font-bold">{currentValve.currentPressure.toFixed(0)}</span>
                    <span className="text-xs text-white/40">kPa</span>
                  </div>
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-base font-semibold text-white mb-3 flex items-center gap-2">
                <span className="w-1 h-4 bg-brand-500 rounded-full" />
                近24小时流量/压力趋势
              </h3>
              <div className="rounded-xl border border-white/5 bg-dark-700/30 p-4 h-[320px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
                    <XAxis
                      dataKey="time"
                      tick={{ fill: '#94a3b8', fontSize: 11 }}
                      axisLine={{ stroke: '#475569' }}
                      tickLine={false}
                    />
                    <YAxis
                      yAxisId="left"
                      tick={{ fill: '#94a3b8', fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(v) => `${v}`}
                    />
                    <YAxis
                      yAxisId="right"
                      orientation="right"
                      tick={{ fill: '#94a3b8', fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(v) => `${v}`}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#1e293b',
                        border: '1px solid rgba(34,197,94,0.2)',
                        borderRadius: '8px',
                        color: 'white',
                      }}
                    />
                    <Legend
                      wrapperStyle={{ fontSize: 12 }}
                      formatter={(value) => <span className="text-slate-400">{value}</span>}
                    />
                    <Line
                      yAxisId="left"
                      type="monotone"
                      dataKey="流量"
                      stroke="#22c55e"
                      strokeWidth={2.5}
                      dot={{ fill: '#22c55e', r: 3, strokeWidth: 2, stroke: '#0f172a' }}
                      activeDot={{ r: 5, stroke: '#22c55e', strokeWidth: 2, fill: '#0f172a' }}
                    />
                    <Line
                      yAxisId="right"
                      type="monotone"
                      dataKey="压力"
                      stroke="#a855f7"
                      strokeWidth={2.5}
                      dot={{ fill: '#a855f7', r: 3, strokeWidth: 2, stroke: '#0f172a' }}
                      activeDot={{ r: 5, stroke: '#a855f7', strokeWidth: 2, fill: '#0f172a' }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
