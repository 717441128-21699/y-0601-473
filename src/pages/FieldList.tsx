import { useEffect, useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Search,
  Plus,
  Edit3,
  Trash2,
  Eye,
  ChevronDown,
  Filter,
} from 'lucide-react'
import { useAppStore } from '@/store/app'
import { cn } from '@/lib/utils'
import Table from '@/components/ui/Table'
import type { Column } from '@/components/ui/Table'
import Modal from '@/components/ui/Modal'
import StatusBadge from '@/components/ui/StatusBadge'
import type { Field, FieldStatus } from '../../shared/types'

const cropTypeOptions = [
  { value: 'all', label: '全部作物' },
  { value: 'grain', label: '粮食作物' },
  { value: 'rice', label: '水稻' },
  { value: 'vegetable', label: '蔬菜' },
]

const statusOptions: { value: FieldStatus | 'all'; label: string }[] = [
  { value: 'all', label: '全部状态' },
  { value: 'normal', label: '正常' },
  { value: 'warning', label: '警告' },
  { value: 'suspended', label: '暂停' },
]

interface FieldFormData {
  name: string
  area: number
  cropType: string
  cropName: string
  lat: number
  lng: number
  monthlyQuota: number
  status: FieldStatus
  farmerId?: number
}

const emptyFormData: FieldFormData = {
  name: '',
  area: 0,
  cropType: 'grain',
  cropName: '',
  lat: 0,
  lng: 0,
  monthlyQuota: 0,
  status: 'normal',
}

export default function FieldList() {
  const navigate = useNavigate()
  const { fields, users, fetchFields, fetchUsers, addField, editField, removeField } = useAppStore()

  const [searchText, setSearchText] = useState('')
  const [cropTypeFilter, setCropTypeFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState<FieldStatus | 'all'>('all')
  const [modalOpen, setModalOpen] = useState(false)
  const [editingField, setEditingField] = useState<Field | null>(null)
  const [formData, setFormData] = useState<FieldFormData>(emptyFormData)
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null)

  useEffect(() => {
    fetchFields()
    fetchUsers()
  }, [])

  const farmers = useMemo(() => users.filter((u) => u.role === 'farmer'), [users])

  const filteredFields = useMemo(() => {
    return fields.filter((f) => {
      if (searchText && !f.name.toLowerCase().includes(searchText.toLowerCase())) return false
      if (cropTypeFilter !== 'all' && f.cropType !== cropTypeFilter) return false
      if (statusFilter !== 'all' && f.status !== statusFilter) return false
      return true
    })
  }, [fields, searchText, cropTypeFilter, statusFilter])

  const usagePercent = (field: Field) => {
    if (field.monthlyQuota === 0) return 0
    return Math.round((field.currentUsage / field.monthlyQuota) * 100)
  }

  const getUsageColor = (percent: number) => {
    if (percent >= 95) return 'bg-red-500'
    if (percent >= 80) return 'bg-warn-500'
    return 'bg-brand-500'
  }

  const columns: Column<Field>[] = [
    {
      key: 'name',
      title: '田块名称',
      render: (row) => (
        <div className="font-medium text-white">{row.name}</div>
      ),
    },
    {
      key: 'area',
      title: '面积(㎡)',
      align: 'right',
      render: (row) => (
        <span className="text-white/80">{row.area.toLocaleString()}</span>
      ),
    },
    {
      key: 'cropName',
      title: '作物',
      render: (row) => (
        <span className="inline-flex items-center rounded-md bg-brand-500/10 px-2 py-0.5 text-xs font-medium text-brand-400">
          {row.cropName}
        </span>
      ),
    },
    {
      key: 'soilMoisture',
      title: '土壤湿度%',
      align: 'center',
      render: (row) => {
        const color =
          row.soilMoisture < 30
            ? 'text-red-400'
            : row.soilMoisture < 45
            ? 'text-warn-500'
            : 'text-brand-400'
        return <span className={cn('font-medium', color)}>{row.soilMoisture}%</span>
      },
    },
    {
      key: 'monthlyQuota',
      title: '月度配额(m³)',
      align: 'right',
      render: (row) => <span className="text-white/80">{row.monthlyQuota}</span>,
    },
    {
      key: 'currentUsage',
      title: '已用水量(m³)',
      align: 'right',
      render: (row) => <span className="text-white/80">{row.currentUsage}</span>,
    },
    {
      key: 'usageRate',
      title: '使用率',
      width: '180px',
      render: (row) => {
        const percent = usagePercent(row)
        return (
          <div className="flex items-center gap-3">
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/5">
              <div
                className={cn('h-full rounded-full transition-all', getUsageColor(percent))}
                style={{ width: `${Math.min(percent, 100)}%` }}
              />
            </div>
            <span
              className={cn(
                'w-12 text-right text-xs font-medium',
                percent >= 95
                  ? 'text-red-400'
                  : percent >= 80
                  ? 'text-warn-500'
                  : 'text-white/70'
              )}
            >
              {percent}%
            </span>
          </div>
        )
      },
    },
    {
      key: 'status',
      title: '状态',
      align: 'center',
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: 'actions',
      title: '操作',
      width: '160px',
      align: 'center',
      render: (row) => (
        <div className="flex items-center justify-center gap-1" onClick={(e) => e.stopPropagation()}>
          <button
            onClick={() => navigate(`/fields/${row.id}`)}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-white/40 transition-all hover:bg-brand-500/10 hover:text-brand-400"
            title="查看详情"
          >
            <Eye className="h-4 w-4" />
          </button>
          <button
            onClick={() => handleEdit(row)}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-white/40 transition-all hover:bg-brand-500/10 hover:text-brand-400"
            title="编辑"
          >
            <Edit3 className="h-4 w-4" />
          </button>
          <button
            onClick={() => setDeleteConfirmId(row.id)}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-white/40 transition-all hover:bg-red-500/10 hover:text-red-400"
            title="删除"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ]

  const handleAdd = () => {
    setEditingField(null)
    setFormData(emptyFormData)
    setModalOpen(true)
  }

  const handleEdit = (field: Field) => {
    setEditingField(field)
    setFormData({
      name: field.name,
      area: field.area,
      cropType: field.cropType,
      cropName: field.cropName,
      lat: field.location.lat,
      lng: field.location.lng,
      monthlyQuota: field.monthlyQuota,
      status: field.status,
      farmerId: field.farmerId,
    })
    setModalOpen(true)
  }

  const handleSubmit = async () => {
    if (!formData.name || !formData.cropName || formData.area <= 0 || formData.monthlyQuota <= 0) {
      return
    }

    const payload = {
      name: formData.name,
      area: Number(formData.area),
      cropType: formData.cropType,
      cropName: formData.cropName,
      location: { lat: Number(formData.lat), lng: Number(formData.lng) },
      monthlyQuota: Number(formData.monthlyQuota),
      currentUsage: editingField?.currentUsage ?? 0,
      soilMoisture: editingField?.soilMoisture ?? 50,
      status: formData.status,
      farmerId: formData.farmerId,
    }

    if (editingField) {
      await editField(editingField.id, payload)
    } else {
      await addField(payload)
    }
    setModalOpen(false)
  }

  const handleDelete = async () => {
    if (deleteConfirmId !== null) {
      await removeField(deleteConfirmId)
      setDeleteConfirmId(null)
    }
  }

  return (
    <div className="min-h-screen bg-dark-900 text-white grid-bg p-6">
      <div className="max-w-[1800px] mx-auto space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-glow">田块管理</h1>
            <p className="text-slate-400 text-sm mt-1">管理所有田块信息、作物种植状态与用水数据</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-white/5 bg-dark-800/40 backdrop-blur-xl p-4">
          <div className="relative flex-1 min-w-[240px]">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="按田块名称搜索..."
              className="w-full rounded-xl border border-white/5 bg-white/5 py-2.5 pl-10 pr-4 text-sm text-white placeholder:text-white/30 focus:border-brand-500/30 focus:outline-none focus:ring-1 focus:ring-brand-500/20"
            />
          </div>

          <div className="relative">
            <Filter className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
            <select
              value={cropTypeFilter}
              onChange={(e) => setCropTypeFilter(e.target.value)}
              className="appearance-none rounded-xl border border-white/5 bg-white/5 py-2.5 pl-9 pr-8 text-sm text-white focus:border-brand-500/30 focus:outline-none focus:ring-1 focus:ring-brand-500/20 cursor-pointer"
            >
              {cropTypeOptions.map((opt) => (
                <option key={opt.value} value={opt.value} className="bg-dark-800">
                  {opt.label}
                </option>
              ))}
            </select>
            <ChevronDown className="absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40 pointer-events-none" />
          </div>

          <div className="relative">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as FieldStatus | 'all')}
              className="appearance-none rounded-xl border border-white/5 bg-white/5 py-2.5 pl-3 pr-8 text-sm text-white focus:border-brand-500/30 focus:outline-none focus:ring-1 focus:ring-brand-500/20 cursor-pointer"
            >
              {statusOptions.map((opt) => (
                <option key={opt.value} value={opt.value} className="bg-dark-800">
                  {opt.label}
                </option>
              ))}
            </select>
            <ChevronDown className="absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40 pointer-events-none" />
          </div>

          <button
            onClick={handleAdd}
            className="flex items-center gap-2 rounded-xl bg-brand-500 px-4 py-2.5 text-sm font-medium text-white transition-all hover:bg-brand-600 hover:shadow-lg hover:shadow-brand-500/25"
          >
            <Plus className="h-4 w-4" />
            新增田块
          </button>
        </div>

        <Table<Field>
          columns={columns}
          data={filteredFields}
          pageSize={10}
          showPagination
          onRowClick={(row) => navigate(`/fields/${row.id}`)}
        />
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingField ? '编辑田块' : '新增田块'}
        size="lg"
        footer={
          <>
            <button
              onClick={() => setModalOpen(false)}
              className="rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-sm text-white/70 transition-all hover:bg-white/10"
            >
              取消
            </button>
            <button
              onClick={handleSubmit}
              className="rounded-xl bg-brand-500 px-4 py-2 text-sm font-medium text-white transition-all hover:bg-brand-600"
            >
              {editingField ? '保存修改' : '创建田块'}
            </button>
          </>
        }
      >
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2">
            <label className="mb-1.5 block text-sm text-white/60">田块名称</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="请输入田块名称"
              className="w-full rounded-xl border border-white/5 bg-white/5 px-3 py-2 text-sm text-white placeholder:text-white/30 focus:border-brand-500/30 focus:outline-none focus:ring-1 focus:ring-brand-500/20"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm text-white/60">面积(㎡)</label>
            <input
              type="number"
              value={formData.area}
              onChange={(e) => setFormData({ ...formData, area: Number(e.target.value) })}
              placeholder="0"
              min="0"
              className="w-full rounded-xl border border-white/5 bg-white/5 px-3 py-2 text-sm text-white placeholder:text-white/30 focus:border-brand-500/30 focus:outline-none focus:ring-1 focus:ring-brand-500/20"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm text-white/60">月度配额(m³)</label>
            <input
              type="number"
              value={formData.monthlyQuota}
              onChange={(e) => setFormData({ ...formData, monthlyQuota: Number(e.target.value) })}
              placeholder="0"
              min="0"
              className="w-full rounded-xl border border-white/5 bg-white/5 px-3 py-2 text-sm text-white placeholder:text-white/30 focus:border-brand-500/30 focus:outline-none focus:ring-1 focus:ring-brand-500/20"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm text-white/60">作物类型</label>
            <select
              value={formData.cropType}
              onChange={(e) => setFormData({ ...formData, cropType: e.target.value })}
              className="w-full rounded-xl border border-white/5 bg-white/5 px-3 py-2 text-sm text-white focus:border-brand-500/30 focus:outline-none focus:ring-1 focus:ring-brand-500/20"
            >
              {cropTypeOptions.filter((o) => o.value !== 'all').map((opt) => (
                <option key={opt.value} value={opt.value} className="bg-dark-800">
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-sm text-white/60">作物名称</label>
            <input
              type="text"
              value={formData.cropName}
              onChange={(e) => setFormData({ ...formData, cropName: e.target.value })}
              placeholder="如：小麦、水稻"
              className="w-full rounded-xl border border-white/5 bg-white/5 px-3 py-2 text-sm text-white placeholder:text-white/30 focus:border-brand-500/30 focus:outline-none focus:ring-1 focus:ring-brand-500/20"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm text-white/60">纬度</label>
            <input
              type="number"
              step="0.01"
              value={formData.lat}
              onChange={(e) => setFormData({ ...formData, lat: Number(e.target.value) })}
              className="w-full rounded-xl border border-white/5 bg-white/5 px-3 py-2 text-sm text-white placeholder:text-white/30 focus:border-brand-500/30 focus:outline-none focus:ring-1 focus:ring-brand-500/20"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm text-white/60">经度</label>
            <input
              type="number"
              step="0.01"
              value={formData.lng}
              onChange={(e) => setFormData({ ...formData, lng: Number(e.target.value) })}
              className="w-full rounded-xl border border-white/5 bg-white/5 px-3 py-2 text-sm text-white placeholder:text-white/30 focus:border-brand-500/30 focus:outline-none focus:ring-1 focus:ring-brand-500/20"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm text-white/60">状态</label>
            <select
              value={formData.status}
              onChange={(e) => setFormData({ ...formData, status: e.target.value as FieldStatus })}
              className="w-full rounded-xl border border-white/5 bg-white/5 px-3 py-2 text-sm text-white focus:border-brand-500/30 focus:outline-none focus:ring-1 focus:ring-brand-500/20"
            >
              <option value="normal" className="bg-dark-800">正常</option>
              <option value="warning" className="bg-dark-800">警告</option>
              <option value="suspended" className="bg-dark-800">暂停</option>
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-sm text-white/60">负责人农户</label>
            <select
              value={formData.farmerId ?? ''}
              onChange={(e) =>
                setFormData({ ...formData, farmerId: e.target.value ? Number(e.target.value) : undefined })
              }
              className="w-full rounded-xl border border-white/5 bg-white/5 px-3 py-2 text-sm text-white focus:border-brand-500/30 focus:outline-none focus:ring-1 focus:ring-brand-500/20"
            >
              <option value="" className="bg-dark-800">未分配</option>
              {farmers.map((f) => (
                <option key={f.id} value={f.id} className="bg-dark-800">
                  {f.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </Modal>

      <Modal
        open={deleteConfirmId !== null}
        onClose={() => setDeleteConfirmId(null)}
        title="确认删除"
        size="sm"
        footer={
          <>
            <button
              onClick={() => setDeleteConfirmId(null)}
              className="rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-sm text-white/70 transition-all hover:bg-white/10"
            >
              取消
            </button>
            <button
              onClick={handleDelete}
              className="rounded-xl bg-red-500 px-4 py-2 text-sm font-medium text-white transition-all hover:bg-red-600"
            >
              确认删除
            </button>
          </>
        }
      >
        <p className="text-sm text-white/70">确定要删除该田块吗？此操作不可撤销。</p>
      </Modal>
    </div>
  )
}
