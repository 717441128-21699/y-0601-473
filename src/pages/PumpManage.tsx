import { useState, useEffect, useMemo } from 'react'
import {
  Plus,
  Filter,
  ChevronDown,
  Play,
  Square,
  Wrench,
  History,
  AlertTriangle,
  Clock,
  Calendar,
  X,
} from 'lucide-react'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts'
import { useAppStore } from '@/store/app'
import { cn } from '@/lib/utils'
import Table from '@/components/ui/Table'
import Modal from '@/components/ui/Modal'
import StatusBadge from '@/components/ui/StatusBadge'
import type { Pump, PumpStatus, WorkOrderPriority, WorkOrderType } from '../../shared/types'

function generate7DayRuntime() {
  const data = []
  const now = new Date()
  for (let i = 6; i >= 0; i--) {
    const date = new Date(now.getTime() - i * 86400000)
    data.push({
      date: `${date.getMonth() + 1}/${date.getDate()}`,
      时长: Math.random() * 8 + 2,
    })
  }
  return data
}

interface FaultRecord {
  id: number
  date: string
  description: string
  status: string
}

function generateFaultHistory(): FaultRecord[] {
  return [
    { id: 1, date: '2026-06-10', description: '水泵异响，轴承磨损更换', status: '已完成' },
    { id: 2, date: '2026-05-22', description: '压力不足，密封圈更换', status: '已完成' },
    { id: 3, date: '2026-04-15', description: '电机过载保护触发', status: '已完成' },
  ]
}

export default function PumpManage() {
  const {
    pumps,
    users,
    fetchPumps,
    fetchUsers,
    addWorkOrder,
  } = useAppStore()

  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [addModalOpen, setAddModalOpen] = useState(false)
  const [repairModalOpen, setRepairModalOpen] = useState(false)
  const [detailModalOpen, setDetailModalOpen] = useState(false)
  const [currentPump, setCurrentPump] = useState<Pump | null>(null)

  const [addForm, setAddForm] = useState({ code: '' })

  const [repairForm, setRepairForm] = useState({
    description: '',
    priority: 'medium' as WorkOrderPriority,
  })

  const runtimeChartData = useMemo(() => generate7DayRuntime(), [])
  const faultHistory = useMemo(() => generateFaultHistory(), [])

  useEffect(() => {
    fetchPumps()
    fetchUsers()
  }, [])

  const filteredPumps = useMemo(() => {
    return pumps.filter((p) => {
      if (statusFilter !== 'all' && p.status !== statusFilter) return false
      return true
    })
  }, [pumps, statusFilter])

  const handleOpenRepair = (pump: Pump) => {
    setCurrentPump(pump)
    setRepairForm({
      description: `${pump.code} 水泵故障报修`,
      priority: 'medium',
    })
    setRepairModalOpen(true)
  }

  const handleRepair = async () => {
    if (!currentPump) return
    await addWorkOrder({
      type: 'pump_fault' as WorkOrderType,
      priority: repairForm.priority,
      status: 'pending',
      location: currentPump.code,
      description: repairForm.description,
      creatorId: users[0]?.id || 1,
      photos: [],
    })
    setRepairModalOpen(false)
    setCurrentPump(null)
  }

  const handleOpenDetail = (pump: Pump) => {
    setCurrentPump(pump)
    setDetailModalOpen(true)
  }

  const handleAdd = () => {
    setAddModalOpen(true)
  }

  const handleConfirmAdd = async () => {
    setAddModalOpen(false)
    setAddForm({ code: '' })
  }

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    })
  }

  const statusColorMap: Record<PumpStatus, string> = {
    running: '#22c55e',
    stopped: '#64748b',
    error: '#ef4444',
  }

  const columns = [
    {
      key: 'code',
      title: '水泵编号',
      width: '120px',
      render: (row: Pump) => (
        <span className="font-mono text-sm text-white">{row.code}</span>
      ),
    },
    {
      key: 'status',
      title: '状态',
      width: '120px',
      render: (row: Pump) => {
        const isError = row.status === 'error'
        return (
          <div className={cn(isError && 'animate-pulse')}>
            <StatusBadge status={row.status as PumpStatus} />
          </div>
        )
      },
    },
    {
      key: 'todayRuntime',
      title: '今日运行时长',
      width: '140px',
      align: 'right' as const,
      render: (row: Pump) => (
        <div className="flex items-center justify-end gap-1.5">
          <Clock className="h-4 w-4 text-water-500" />
          <span className="text-lg font-bold text-water-500">{row.todayRuntime.toFixed(1)}</span>
          <span className="text-xs text-white/40">h</span>
        </div>
      ),
    },
    {
      key: 'totalRuntime',
      title: '累计运行时长',
      width: '140px',
      align: 'right' as const,
      render: (row: Pump) => (
        <div className="flex items-center justify-end gap-1.5">
          <span className="text-lg font-bold text-white/80">{row.totalRuntime.toLocaleString()}</span>
          <span className="text-xs text-white/40">h</span>
        </div>
      ),
    },
    {
      key: 'lastMaintenance',
      title: '上次保养日期',
      width: '150px',
      render: (row: Pump) => (
        <div className="flex items-center gap-1.5">
          <Calendar className="h-4 w-4 text-white/40" />
          <span className="text-sm text-white/60">{formatDate(row.lastMaintenance)}</span>
        </div>
      ),
    },
    {
      key: 'actions',
      title: '操作',
      width: '260px',
      align: 'right' as const,
      render: (row: Pump) => {
        const isRunning = row.status === 'running'
        const isError = row.status === 'error'
        return (
          <div className="flex items-center justify-end gap-1">
            <button
              onClick={() => handleOpenRepair(row)}
              className={cn(
                'flex h-8 items-center gap-1 rounded-lg border px-2.5 text-xs font-medium transition-all',
                isError
                  ? 'border-red-500/30 bg-red-500/15 text-red-400 hover:border-red-500/50 hover:bg-red-500/25'
                  : 'border-warn-500/30 bg-warn-500/10 text-warn-500 hover:border-warn-500/50 hover:bg-warn-500/20'
              )}
            >
              <Wrench className="h-3.5 w-3.5" />
              报修
            </button>
            <button
              disabled={isError}
              className={cn(
                'flex h-8 items-center gap-1 rounded-lg border px-2.5 text-xs font-medium transition-all',
                isError
                  ? 'border-white/5 bg-white/5 text-white/20 cursor-not-allowed'
                  : isRunning
                  ? 'border-red-500/20 bg-red-500/10 text-red-400 hover:border-red-500/40 hover:bg-red-500/20'
                  : 'border-brand-500/20 bg-brand-500/10 text-brand-400 hover:border-brand-500/40 hover:bg-brand-500/20'
              )}
            >
              {isRunning ? (
                <>
                  <Square className="h-3.5 w-3.5" />
                  停止
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" />
                  启动
                </>
              )}
            </button>
            <button
              onClick={() => handleOpenDetail(row)}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/5 bg-white/5 text-white/60 transition-all hover:border-brand-500/30 hover:bg-brand-500/10 hover:text-brand-400"
            >
              <History className="h-4 w-4" />
            </button>
          </div>
        )
      },
    },
  ]

  return (
    <div className="min-h-screen bg-dark-900 text-white p-6">
      <div className="max-w-[1600px] mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">水泵管理</h1>
            <p className="text-sm text-white/40 mt-1">监控水泵运行状态，管理保养和报修</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 p-4 rounded-2xl border border-white/5 bg-dark-800/40 backdrop-blur-xl">
          <div className="flex items-center gap-2 text-white/40">
            <Filter className="h-4 w-4" />
            <span className="text-sm">筛选：</span>
          </div>

          <div className="relative">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="appearance-none bg-dark-700/60 border border-white/5 rounded-lg pl-3 pr-8 py-2 text-sm text-white focus:outline-none focus:border-brand-500/40 cursor-pointer"
            >
              <option value="all">全部状态</option>
              <option value="running">运行中</option>
              <option value="stopped">已停止</option>
              <option value="error">故障</option>
            </select>
            <ChevronDown className="w-4 h-4 absolute right-2.5 top-1/2 -translate-y-1/2 text-white/40 pointer-events-none" />
          </div>

          <div className="flex-1" />

          <button
            onClick={handleAdd}
            className="flex items-center gap-2 bg-brand-500/15 hover:bg-brand-500/25 border border-brand-500/30 text-brand-400 rounded-lg px-4 py-2 text-sm font-medium transition-all hover:shadow-lg hover:shadow-brand-500/10"
          >
            <Plus className="h-4 w-4" />
            新增水泵
          </button>
        </div>

        <Table columns={columns} data={filteredPumps} pageSize={10} />
      </div>

      <Modal
        open={repairModalOpen}
        onClose={() => {
          setRepairModalOpen(false)
          setCurrentPump(null)
        }}
        title="水泵报修工单"
        size="md"
        footer={
          <>
            <button
              onClick={() => {
                setRepairModalOpen(false)
                setCurrentPump(null)
              }}
              className="px-4 py-2 rounded-lg border border-white/10 text-white/60 text-sm hover:bg-white/5 transition-colors"
            >
              取消
            </button>
            <button
              onClick={handleRepair}
              className="px-4 py-2 rounded-lg bg-warn-500/20 border border-warn-500/30 text-warn-500 text-sm font-medium hover:bg-warn-500/30 transition-colors"
            >
              提交报修
            </button>
          </>
        }
      >
        {currentPump && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-white/5 bg-dark-700/30 p-4">
                <div className="text-xs text-white/40 mb-1">水泵编号</div>
                <div className="font-mono text-white">{currentPump.code}</div>
              </div>
              <div className="rounded-xl border border-white/5 bg-dark-700/30 p-4">
                <div className="text-xs text-white/40 mb-1">当前状态</div>
                <StatusBadge status={currentPump.status} />
              </div>
            </div>

            <div>
              <label className="block text-sm text-white/60 mb-2">故障描述</label>
              <textarea
                value={repairForm.description}
                onChange={(e) => setRepairForm({ ...repairForm, description: e.target.value })}
                rows={3}
                className="w-full rounded-xl border border-white/10 bg-dark-700/50 px-4 py-3 text-white placeholder-white/20 focus:border-warn-500/40 focus:outline-none resize-none"
                placeholder="请描述故障现象"
              />
            </div>

            <div>
              <label className="block text-sm text-white/60 mb-2">优先级</label>
              <div className="grid grid-cols-3 gap-2">
                {(['low', 'medium', 'high'] as WorkOrderPriority[]).map((p) => {
                  const config = {
                    low: { label: '低', color: 'text-blue-400', bg: 'bg-blue-500/10 border-blue-500/30' },
                    medium: { label: '中', color: 'text-warn-500', bg: 'bg-warn-500/10 border-warn-500/30' },
                    high: { label: '高', color: 'text-red-400', bg: 'bg-red-500/10 border-red-500/30' },
                  }
                  const c = config[p]
                  const selected = repairForm.priority === p
                  return (
                    <button
                      key={p}
                      onClick={() => setRepairForm({ ...repairForm, priority: p })}
                      className={cn(
                        'rounded-xl border px-4 py-3 text-sm font-medium transition-all',
                        selected ? c.bg : 'border-white/5 bg-dark-700/30 text-white/40 hover:bg-white/5',
                        selected && c.color
                      )}
                    >
                      {c.label}优先级
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={detailModalOpen}
        onClose={() => {
          setDetailModalOpen(false)
          setCurrentPump(null)
        }}
        title={currentPump ? `水泵详情 - ${currentPump.code}` : ''}
        size="xl"
      >
        {currentPump && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <div className="rounded-xl border border-white/5 bg-dark-700/30 p-4">
                <div className="text-xs text-white/40 mb-1">当前状态</div>
                <StatusBadge status={currentPump.status} />
              </div>
              <div className="rounded-xl border border-white/5 bg-dark-700/30 p-4">
                <div className="text-xs text-white/40 mb-1">今日运行</div>
                <div className="flex items-baseline gap-1">
                  <span className="text-xl font-bold text-water-500">{currentPump.todayRuntime.toFixed(1)}</span>
                  <span className="text-xs text-white/40">h</span>
                </div>
              </div>
              <div className="rounded-xl border border-white/5 bg-dark-700/30 p-4">
                <div className="text-xs text-white/40 mb-1">累计运行</div>
                <div className="flex items-baseline gap-1">
                  <span className="text-xl font-bold text-white">{currentPump.totalRuntime.toLocaleString()}</span>
                  <span className="text-xs text-white/40">h</span>
                </div>
              </div>
              <div className="rounded-xl border border-white/5 bg-dark-700/30 p-4">
                <div className="text-xs text-white/40 mb-1">上次保养</div>
                <div className="text-white font-medium">{formatDate(currentPump.lastMaintenance)}</div>
              </div>
            </div>

            <div>
              <h3 className="text-base font-semibold text-white mb-3 flex items-center gap-2">
                <span className="w-1 h-4 bg-water-500 rounded-full" />
                近7天运行时长
              </h3>
              <div className="rounded-xl border border-white/5 bg-dark-700/30 p-4 h-[240px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={runtimeChartData} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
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
                      tickFormatter={(v) => `${v}h`}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#1e293b',
                        border: '1px solid rgba(14,165,233,0.2)',
                        borderRadius: '8px',
                        color: 'white',
                      }}
                      formatter={(value: number) => [`${value.toFixed(1)} h`, '运行时长']}
                    />
                    <Bar dataKey="时长" radius={[4, 4, 0, 0]} barSize={32}>
                      {runtimeChartData.map((_, index) => (
                        <Cell key={`cell-${index}`} fill={statusColorMap[currentPump.status]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div>
              <h3 className="text-base font-semibold text-white mb-3 flex items-center gap-2">
                <span className="w-1 h-4 bg-red-500 rounded-full" />
                故障历史
              </h3>
              <div className="rounded-xl border border-white/5 bg-dark-700/30 overflow-hidden">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-white/5 bg-white/[0.02]">
                      <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-white/60">
                        日期
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-white/60">
                        描述
                      </th>
                      <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-white/60">
                        状态
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {faultHistory.map((record) => (
                      <tr key={record.id} className="hover:bg-white/[0.02]">
                        <td className="px-4 py-3 text-sm text-white/60">{record.date}</td>
                        <td className="px-4 py-3 text-sm text-white/80">{record.description}</td>
                        <td className="px-4 py-3 text-right">
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-500/20 bg-brand-500/10 px-2.5 py-0.5 text-xs font-medium text-brand-400">
                            {record.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        title="新增水泵"
        size="sm"
        footer={
          <>
            <button
              onClick={() => setAddModalOpen(false)}
              className="px-4 py-2 rounded-lg border border-white/10 text-white/60 text-sm hover:bg-white/5 transition-colors"
            >
              取消
            </button>
            <button
              onClick={handleConfirmAdd}
              className="px-4 py-2 rounded-lg bg-brand-500/20 border border-brand-500/30 text-brand-400 text-sm font-medium hover:bg-brand-500/30 transition-colors"
            >
              确认新增
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm text-white/60 mb-2">水泵编号</label>
            <input
              type="text"
              value={addForm.code}
              onChange={(e) => setAddForm({ code: e.target.value })}
              className="w-full rounded-xl border border-white/10 bg-dark-700/50 px-4 py-3 text-white placeholder-white/20 focus:border-brand-500/40 focus:outline-none"
              placeholder="如：P-003"
            />
          </div>
        </div>
      </Modal>
    </div>
  )
}
