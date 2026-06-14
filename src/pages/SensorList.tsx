import { useState, useEffect, useMemo } from 'react'
import {
  Plus,
  Filter,
  Droplets,
  Gauge,
  Activity,
  Edit3,
  Trash2,
  RefreshCw,
  ChevronDown,
  X,
} from 'lucide-react'
import { useAppStore } from '@/store/app'
import { cn } from '@/lib/utils'
import Table from '@/components/ui/Table'
import Modal from '@/components/ui/Modal'
import StatusBadge from '@/components/ui/StatusBadge'
import type { Sensor, SensorType, SensorStatus, Field } from '../../shared/types'

const sensorTypeConfig: Record<SensorType, { label: string; unit: string; color: string; icon: React.ElementType }> = {
  moisture: { label: '湿度', unit: '%', color: 'text-sky-400', icon: Droplets },
  flow: { label: '流量', unit: 'L/min', color: 'text-brand-400', icon: Activity },
  pressure: { label: '压力', unit: 'kPa', color: 'text-purple-400', icon: Gauge },
}

export default function SensorList() {
  const {
    sensors,
    fields,
    fetchSensors,
    fetchFields,
    addSensor,
    editSensor,
    removeSensor,
  } = useAppStore()

  const [typeFilter, setTypeFilter] = useState<string>('all')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [fieldFilter, setFieldFilter] = useState<string>('all')

  const [calibrateModalOpen, setCalibrateModalOpen] = useState(false)
  const [editModalOpen, setEditModalOpen] = useState(false)
  const [addModalOpen, setAddModalOpen] = useState(false)
  const [currentSensor, setCurrentSensor] = useState<Sensor | null>(null)

  const [calibrateValue, setCalibrateValue] = useState('')
  const [editForm, setEditForm] = useState({ code: '', fieldId: 0, type: 'moisture' as SensorType })
  const [addForm, setAddForm] = useState({ code: '', fieldId: 0, type: 'moisture' as SensorType })

  const fieldMap = useMemo(() => {
    const map: Record<number, Field> = {}
    fields.forEach((f) => (map[f.id] = f))
    return map
  }, [fields])

  useEffect(() => {
    fetchSensors()
    fetchFields()
  }, [])

  const filteredSensors = useMemo(() => {
    return sensors.filter((s) => {
      if (typeFilter !== 'all' && s.type !== typeFilter) return false
      if (statusFilter !== 'all' && s.status !== statusFilter) return false
      if (fieldFilter !== 'all' && String(s.fieldId) !== fieldFilter) return false
      return true
    })
  }, [sensors, typeFilter, statusFilter, fieldFilter])

  const handleOpenCalibrate = (sensor: Sensor) => {
    setCurrentSensor(sensor)
    setCalibrateValue(sensor.lastValue.toFixed(2))
    setCalibrateModalOpen(true)
  }

  const handleCalibrate = async () => {
    if (!currentSensor) return
    await editSensor(currentSensor.id, { lastValue: parseFloat(calibrateValue) })
    setCalibrateModalOpen(false)
    setCurrentSensor(null)
  }

  const handleOpenEdit = (sensor: Sensor) => {
    setCurrentSensor(sensor)
    setEditForm({
      code: sensor.code,
      fieldId: sensor.fieldId,
      type: sensor.type,
    })
    setEditModalOpen(true)
  }

  const handleEdit = async () => {
    if (!currentSensor) return
    await editSensor(currentSensor.id, editForm)
    setEditModalOpen(false)
    setCurrentSensor(null)
  }

  const handleOpenAdd = () => {
    setAddForm({ code: '', fieldId: fields[0]?.id || 0, type: 'moisture' })
    setAddModalOpen(true)
  }

  const handleAdd = async () => {
    await addSensor({
      ...addForm,
      status: 'online',
      lastValue: 0,
      lastUpdate: new Date().toISOString(),
    })
    setAddModalOpen(false)
  }

  const handleDelete = async (id: number) => {
    if (confirm('确定要删除此传感器吗？')) {
      await removeSensor(id)
    }
  }

  const formatTime = (isoString: string) => {
    const date = new Date(isoString)
    return date.toLocaleString('zh-CN', {
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  const columns = [
    {
      key: 'code',
      title: '设备编号',
      width: '140px',
      render: (row: Sensor) => (
        <span className="font-mono text-sm text-white">{row.code}</span>
      ),
    },
    {
      key: 'type',
      title: '类型',
      width: '100px',
      render: (row: Sensor) => {
        const config = sensorTypeConfig[row.type]
        const Icon = config.icon
        return (
          <div className="flex items-center gap-2">
            <Icon className={cn('h-4 w-4', config.color)} />
            <span className="text-white/80">{config.label}</span>
          </div>
        )
      },
    },
    {
      key: 'fieldId',
      title: '所属田块',
      render: (row: Sensor) => (
        <span className="text-white/80">{fieldMap[row.fieldId]?.name || `田块#${row.fieldId}`}</span>
      ),
    },
    {
      key: 'lastValue',
      title: '当前数值',
      width: '120px',
      align: 'right' as const,
      render: (row: Sensor) => {
        const config = sensorTypeConfig[row.type]
        return (
          <div className="text-right">
            <span className={cn('text-lg font-bold', config.color)}>
              {row.lastValue.toFixed(2)}
            </span>
            <span className="ml-1 text-xs text-white/40">{config.unit}</span>
          </div>
        )
      },
    },
    {
      key: 'status',
      title: '状态',
      width: '100px',
      render: (row: Sensor) => <StatusBadge status={row.status as SensorStatus} />,
    },
    {
      key: 'lastUpdate',
      title: '最后更新时间',
      width: '140px',
      render: (row: Sensor) => (
        <span className="text-sm text-white/50">{formatTime(row.lastUpdate)}</span>
      ),
    },
    {
      key: 'actions',
      title: '操作',
      width: '180px',
      align: 'right' as const,
      render: (row: Sensor) => (
        <div className="flex items-center justify-end gap-1">
          <button
            onClick={() => handleOpenCalibrate(row)}
            className="flex h-8 items-center gap-1 rounded-lg border border-brand-500/20 bg-brand-500/10 px-2.5 text-xs font-medium text-brand-400 transition-all hover:border-brand-500/40 hover:bg-brand-500/20"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            校准
          </button>
          <button
            onClick={() => handleOpenEdit(row)}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/5 bg-white/5 text-white/60 transition-all hover:border-brand-500/30 hover:bg-brand-500/10 hover:text-brand-400"
          >
            <Edit3 className="h-4 w-4" />
          </button>
          <button
            onClick={() => handleDelete(row.id)}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/5 bg-white/5 text-white/60 transition-all hover:border-red-500/30 hover:bg-red-500/10 hover:text-red-400"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ]

  return (
    <div className="min-h-screen bg-dark-900 text-white p-6">
      <div className="max-w-[1600px] mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">传感器管理</h1>
            <p className="text-sm text-white/40 mt-1">管理所有传感器设备，支持校准和状态监控</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 p-4 rounded-2xl border border-white/5 bg-dark-800/40 backdrop-blur-xl">
          <div className="flex items-center gap-2 text-white/40">
            <Filter className="h-4 w-4" />
            <span className="text-sm">筛选：</span>
          </div>

          <div className="relative">
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="appearance-none bg-dark-700/60 border border-white/5 rounded-lg pl-3 pr-8 py-2 text-sm text-white focus:outline-none focus:border-brand-500/40 cursor-pointer"
            >
              <option value="all">全部类型</option>
              <option value="moisture">湿度传感器</option>
              <option value="flow">流量传感器</option>
              <option value="pressure">压力传感器</option>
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
              <option value="online">在线</option>
              <option value="offline">离线</option>
              <option value="error">故障</option>
            </select>
            <ChevronDown className="w-4 h-4 absolute right-2.5 top-1/2 -translate-y-1/2 text-white/40 pointer-events-none" />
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

          <div className="flex-1" />

          <button
            onClick={handleOpenAdd}
            className="flex items-center gap-2 bg-brand-500/15 hover:bg-brand-500/25 border border-brand-500/30 text-brand-400 rounded-lg px-4 py-2 text-sm font-medium transition-all hover:shadow-lg hover:shadow-brand-500/10"
          >
            <Plus className="h-4 w-4" />
            新增传感器
          </button>
        </div>

        <Table columns={columns} data={filteredSensors} pageSize={10} />
      </div>

      <Modal
        open={calibrateModalOpen}
        onClose={() => {
          setCalibrateModalOpen(false)
          setCurrentSensor(null)
        }}
        title="传感器校准"
        size="sm"
        footer={
          <>
            <button
              onClick={() => {
                setCalibrateModalOpen(false)
                setCurrentSensor(null)
              }}
              className="px-4 py-2 rounded-lg border border-white/10 text-white/60 text-sm hover:bg-white/5 transition-colors"
            >
              取消
            </button>
            <button
              onClick={handleCalibrate}
              className="px-4 py-2 rounded-lg bg-brand-500/20 border border-brand-500/30 text-brand-400 text-sm font-medium hover:bg-brand-500/30 transition-colors"
            >
              确认校准
            </button>
          </>
        }
      >
        {currentSensor && (
          <div className="space-y-5">
            <div className="rounded-xl border border-white/5 bg-dark-700/30 p-4">
              <div className="text-xs text-white/40 mb-1">设备编号</div>
              <div className="font-mono text-white">{currentSensor.code}</div>
            </div>

            <div>
              <label className="block text-sm text-white/60 mb-2">当前读数</label>
              <div className="rounded-xl border border-brand-500/20 bg-brand-500/5 p-4">
                <div className="flex items-baseline gap-2">
                  <span className={cn('text-3xl font-bold', sensorTypeConfig[currentSensor.type].color)}>
                    {currentSensor.lastValue.toFixed(2)}
                  </span>
                  <span className="text-white/40">{sensorTypeConfig[currentSensor.type].unit}</span>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-sm text-white/60 mb-2">校准值输入</label>
              <input
                type="number"
                step="0.01"
                value={calibrateValue}
                onChange={(e) => setCalibrateValue(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-dark-700/50 px-4 py-3 text-white placeholder-white/20 focus:border-brand-500/40 focus:outline-none"
                placeholder="请输入校准值"
              />
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={editModalOpen}
        onClose={() => {
          setEditModalOpen(false)
          setCurrentSensor(null)
        }}
        title="编辑传感器"
        size="sm"
        footer={
          <>
            <button
              onClick={() => {
                setEditModalOpen(false)
                setCurrentSensor(null)
              }}
              className="px-4 py-2 rounded-lg border border-white/10 text-white/60 text-sm hover:bg-white/5 transition-colors"
            >
              取消
            </button>
            <button
              onClick={handleEdit}
              className="px-4 py-2 rounded-lg bg-brand-500/20 border border-brand-500/30 text-brand-400 text-sm font-medium hover:bg-brand-500/30 transition-colors"
            >
              保存
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm text-white/60 mb-2">设备编号</label>
            <input
              type="text"
              value={editForm.code}
              onChange={(e) => setEditForm({ ...editForm, code: e.target.value })}
              className="w-full rounded-xl border border-white/10 bg-dark-700/50 px-4 py-3 text-white placeholder-white/20 focus:border-brand-500/40 focus:outline-none"
              placeholder="设备编号"
            />
          </div>

          <div>
            <label className="block text-sm text-white/60 mb-2">所属田块</label>
            <select
              value={editForm.fieldId}
              onChange={(e) => setEditForm({ ...editForm, fieldId: parseInt(e.target.value) })}
              className="w-full rounded-xl border border-white/10 bg-dark-700/50 px-4 py-3 text-white focus:border-brand-500/40 focus:outline-none cursor-pointer"
            >
              {fields.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm text-white/60 mb-2">传感器类型</label>
            <select
              value={editForm.type}
              onChange={(e) => setEditForm({ ...editForm, type: e.target.value as SensorType })}
              className="w-full rounded-xl border border-white/10 bg-dark-700/50 px-4 py-3 text-white focus:border-brand-500/40 focus:outline-none cursor-pointer"
            >
              <option value="moisture">湿度传感器</option>
              <option value="flow">流量传感器</option>
              <option value="pressure">压力传感器</option>
            </select>
          </div>
        </div>
      </Modal>

      <Modal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        title="新增传感器"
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
              onClick={handleAdd}
              className="px-4 py-2 rounded-lg bg-brand-500/20 border border-brand-500/30 text-brand-400 text-sm font-medium hover:bg-brand-500/30 transition-colors"
            >
              确认新增
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm text-white/60 mb-2">设备编号</label>
            <input
              type="text"
              value={addForm.code}
              onChange={(e) => setAddForm({ ...addForm, code: e.target.value })}
              className="w-full rounded-xl border border-white/10 bg-dark-700/50 px-4 py-3 text-white placeholder-white/20 focus:border-brand-500/40 focus:outline-none"
              placeholder="如：MS-009-M"
            />
          </div>

          <div>
            <label className="block text-sm text-white/60 mb-2">所属田块</label>
            <select
              value={addForm.fieldId}
              onChange={(e) => setAddForm({ ...addForm, fieldId: parseInt(e.target.value) })}
              className="w-full rounded-xl border border-white/10 bg-dark-700/50 px-4 py-3 text-white focus:border-brand-500/40 focus:outline-none cursor-pointer"
            >
              {fields.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm text-white/60 mb-2">传感器类型</label>
            <select
              value={addForm.type}
              onChange={(e) => setAddForm({ ...addForm, type: e.target.value as SensorType })}
              className="w-full rounded-xl border border-white/10 bg-dark-700/50 px-4 py-3 text-white focus:border-brand-500/40 focus:outline-none cursor-pointer"
            >
              <option value="moisture">湿度传感器</option>
              <option value="flow">流量传感器</option>
              <option value="pressure">压力传感器</option>
            </select>
          </div>
        </div>
      </Modal>
    </div>
  )
}
