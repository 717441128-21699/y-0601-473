import { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  Filter,
  ChevronDown,
  Wrench,
  Droplet,
  Gauge,
  Activity,
  AlertTriangle,
  Clock,
  UserCheck,
  CheckCircle,
  ArrowUp,
  Send,
  PlayCircle,
  Check,
  TrendingUp,
  X,
  Camera,
  Upload,
} from 'lucide-react';
import { useAppStore } from '@/store/app';
import { cn } from '@/lib/utils';
import Table, { Column } from '@/components/ui/Table';
import StatusBadge from '@/components/ui/StatusBadge';
import StatCard from '@/components/ui/StatCard';
import Modal from '@/components/ui/Modal';
import type {
  WorkOrder,
  WorkOrderStatus,
  WorkOrderPriority,
  WorkOrderType,
  PublicUser,
} from '../../shared/types';

const typeConfig: Record<WorkOrderType, { label: string; icon: React.ElementType; color: string }> = {
  leak: { label: '管道泄漏', icon: Droplet, color: 'text-red-400' },
  valve_fault: { label: '阀门故障', icon: Wrench, color: 'text-orange-400' },
  pump_fault: { label: '水泵故障', icon: Activity, color: 'text-purple-400' },
  sensor_fault: { label: '传感器故障', icon: Gauge, color: 'text-cyan-400' },
};

const statusOptions: { value: WorkOrderStatus | 'all'; label: string }[] = [
  { value: 'all', label: '全部状态' },
  { value: 'pending', label: '待派单' },
  { value: 'assigned', label: '已派单' },
  { value: 'accepted', label: '已接单' },
  { value: 'processing', label: '处理中' },
  { value: 'completed', label: '已完成' },
  { value: 'escalated', label: '已升级' },
];

const priorityOptions: { value: WorkOrderPriority | 'all'; label: string }[] = [
  { value: 'all', label: '全部优先级' },
  { value: 'high', label: '高优先级' },
  { value: 'medium', label: '中优先级' },
  { value: 'low', label: '低优先级' },
];

const typeOptions: { value: WorkOrderType | 'all'; label: string }[] = [
  { value: 'all', label: '全部类型' },
  { value: 'leak', label: '管道泄漏' },
  { value: 'valve_fault', label: '阀门故障' },
  { value: 'pump_fault', label: '水泵故障' },
  { value: 'sensor_fault', label: '传感器故障' },
];

export default function WorkOrderList() {
  const navigate = useNavigate();
  const {
    workOrders,
    users,
    loading,
    fetchWorkOrders,
    fetchUsers,
    assignWorkOrderById,
    acceptWorkOrderById,
    completeWorkOrderById,
    escalateWorkOrderById,
  } = useAppStore();

  const [statusFilter, setStatusFilter] = useState<WorkOrderStatus | 'all'>('all');
  const [priorityFilter, setPriorityFilter] = useState<WorkOrderPriority | 'all'>('all');
  const [typeFilter, setTypeFilter] = useState<WorkOrderType | 'all'>('all');
  const [assigneeFilter, setAssigneeFilter] = useState<string>('all');
  const [searchText, setSearchText] = useState('');

  const [assignModal, setAssignModal] = useState<{ open: boolean; order: WorkOrder | null }>({
    open: false,
    order: null,
  });
  const [completeModal, setCompleteModal] = useState<{ open: boolean; order: WorkOrder | null }>({
    open: false,
    order: null,
  });
  const [escalateModal, setEscalateModal] = useState<{ open: boolean; order: WorkOrder | null }>({
    open: false,
    order: null,
  });
  const [selectedAssignee, setSelectedAssignee] = useState<string>('');
  const [uploadedPhotos, setUploadedPhotos] = useState<string[]>([]);
  const [escalateReason, setEscalateReason] = useState('');
  const [toast, setToast] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  useEffect(() => {
    fetchWorkOrders();
    fetchUsers();
  }, [fetchWorkOrders, fetchUsers]);

  const userMap = useMemo(() => {
    const map: Record<number, PublicUser> = {};
    users.forEach((u) => (map[u.id] = u));
    return map;
  }, [users]);

  const repairmen = useMemo(() => users.filter((u) => u.role === 'repairman'), [users]);

  const showToast = (type: 'success' | 'error', msg: string) => {
    setToast({ type, msg });
    setTimeout(() => setToast(null), 2500);
  };

  const today = new Date().toISOString().split('T')[0];
  const stats = useMemo(() => {
    return {
      pending: workOrders.filter((w) => w.status === 'pending' || w.status === 'assigned').length,
      processing: workOrders.filter((w) => w.status === 'accepted' || w.status === 'processing').length,
      todayCompleted: workOrders.filter((w) => w.status === 'completed' && w.createdAt.startsWith(today)).length,
      escalated: workOrders.filter((w) => w.status === 'escalated').length,
    };
  }, [workOrders, today]);

  const filteredOrders = useMemo(() => {
    return workOrders
      .filter((w) => {
        if (statusFilter !== 'all' && w.status !== statusFilter) return false;
        if (priorityFilter !== 'all' && w.priority !== priorityFilter) return false;
        if (typeFilter !== 'all' && w.type !== typeFilter) return false;
        if (assigneeFilter !== 'all' && String(w.assigneeId ?? '') !== assigneeFilter) return false;
        if (searchText) {
          const q = searchText.toLowerCase();
          if (
            !w.code.toLowerCase().includes(q) &&
            !w.description.toLowerCase().includes(q) &&
            !w.location.toLowerCase().includes(q)
          ) {
            return false;
          }
        }
        return true;
      })
      .sort((a, b) => {
        const priorityWeight = { high: 0, medium: 1, low: 2 };
        if (priorityWeight[a.priority] !== priorityWeight[b.priority]) {
          return priorityWeight[a.priority] - priorityWeight[b.priority];
        }
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });
  }, [workOrders, statusFilter, priorityFilter, typeFilter, assigneeFilter, searchText]);

  const openAssignModal = (order: WorkOrder) => {
    setSelectedAssignee(repairmen[0] ? String(repairmen[0].id) : '');
    setAssignModal({ open: true, order });
  };

  const openCompleteModal = (order: WorkOrder) => {
    setUploadedPhotos([]);
    setCompleteModal({ open: true, order });
  };

  const openEscalateModal = (order: WorkOrder) => {
    setEscalateReason('');
    setEscalateModal({ open: true, order });
  };

  const handleAssign = async () => {
    if (!assignModal.order || !selectedAssignee) return;
    try {
      await assignWorkOrderById(assignModal.order.id, Number(selectedAssignee));
      showToast('success', '派单成功');
      setAssignModal({ open: false, order: null });
    } catch {
      showToast('error', '派单失败');
    }
  };

  const handleAccept = async (order: WorkOrder) => {
    try {
      await acceptWorkOrderById(order.id);
      showToast('success', '接单成功');
    } catch {
      showToast('error', '接单失败');
    }
  };

  const handleComplete = async () => {
    if (!completeModal.order) return;
    try {
      await completeWorkOrderById(completeModal.order.id, uploadedPhotos);
      showToast('success', '工单已完成');
      setCompleteModal({ open: false, order: null });
    } catch {
      showToast('error', '操作失败');
    }
  };

  const handleEscalate = async () => {
    if (!escalateModal.order) return;
    try {
      await escalateWorkOrderById(escalateModal.order.id, escalateReason || undefined);
      showToast('success', '工单已升级');
      setEscalateModal({ open: false, order: null });
    } catch {
      showToast('error', '升级失败');
    }
  };

  const handlePhotoUpload = () => {
    const mockPhotos = [
      `https://picsum.photos/400/300?random=${Date.now()}`,
      `https://picsum.photos/400/300?random=${Date.now() + 1}`,
    ];
    setUploadedPhotos([...uploadedPhotos, ...mockPhotos]);
  };

  const columns: Column<WorkOrder>[] = [
    {
      key: 'code',
      title: '工单编号',
      render: (row) => (
        <span className="font-mono text-sm text-brand-400 font-medium">{row.code}</span>
      ),
    },
    {
      key: 'type',
      title: '类型',
      render: (row) => {
        const cfg = typeConfig[row.type];
        const Icon = cfg.icon;
        return (
          <div className="flex items-center gap-2">
            <div className={cn('w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center', cfg.color)}>
              <Icon className="w-4 h-4" />
            </div>
            <span className="text-white/80 text-sm">{cfg.label}</span>
          </div>
        );
      },
    },
    {
      key: 'priority',
      title: '优先级',
      render: (row) => <StatusBadge status={row.priority} />,
    },
    {
      key: 'location',
      title: '位置/田块',
      render: (row) => <span className="text-white/80 text-sm">{row.location}</span>,
    },
    {
      key: 'description',
      title: '描述摘要',
      render: (row) => (
        <span className="text-white/60 text-sm max-w-[200px] truncate block" title={row.description}>
          {row.description}
        </span>
      ),
    },
    {
      key: 'status',
      title: '状态',
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: 'assignee',
      title: '处理人',
      render: (row) => (
        <span className="text-white/80 text-sm">
          {row.assigneeId ? userMap[row.assigneeId]?.name || '-' : '-'}
        </span>
      ),
    },
    {
      key: 'createdAt',
      title: '创建时间',
      render: (row) => (
        <span className="text-white/50 text-xs font-mono">
          {new Date(row.createdAt).toLocaleString('zh-CN', {
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
          })}
        </span>
      ),
    },
    {
      key: 'actions',
      title: '操作',
      align: 'right',
      render: (row) => (
        <div className="flex items-center justify-end gap-1">
          {row.status === 'pending' && (
            <button
              onClick={() => openAssignModal(row)}
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-brand-500/30 bg-brand-500/10 text-brand-400 hover:bg-brand-500/20 text-xs transition-colors"
            >
              <Send className="w-3.5 h-3.5" />
              派单
            </button>
          )}
          {(row.status === 'assigned') && (
            <button
              onClick={() => handleAccept(row)}
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-cyan-500/30 bg-cyan-500/10 text-cyan-400 hover:bg-cyan-500/20 text-xs transition-colors"
            >
              <PlayCircle className="w-3.5 h-3.5" />
              接单
            </button>
          )}
          {(row.status === 'accepted' || row.status === 'processing') && (
            <button
              onClick={() => openCompleteModal(row)}
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-green-500/30 bg-green-500/10 text-green-400 hover:bg-green-500/20 text-xs transition-colors"
            >
              <CheckCircle className="w-3.5 h-3.5" />
              完成
            </button>
          )}
          {row.status !== 'completed' && row.status !== 'escalated' && (
            <button
              onClick={() => openEscalateModal(row)}
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-purple-500/30 bg-purple-500/10 text-purple-400 hover:bg-purple-500/20 text-xs transition-colors"
            >
              <ArrowUp className="w-3.5 h-3.5" />
              升级
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="min-h-screen bg-dark-900 text-white grid-bg p-6">
      <div className="max-w-[1800px] mx-auto space-y-5">
        {toast && (
          <div
            className={cn(
              'fixed top-6 right-6 z-50 flex items-center gap-2 rounded-xl border px-4 py-3 shadow-lg animate-fade-in',
              toast.type === 'success'
                ? 'border-green-500/30 bg-green-500/10 text-green-400'
                : 'border-red-500/30 bg-red-500/10 text-red-400'
            )}
          >
            {toast.type === 'success' ? <Check className="w-4 h-4" /> : <X className="w-4 h-4" />}
            {toast.msg}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-glow">工单中心</h1>
            <p className="text-slate-400 text-sm mt-1">
              共 {filteredOrders.length} 条工单 · 2小时未接单将自动升级
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            title="待处理工单"
            value={stats.pending}
            unit="个"
            icon={Clock}
            iconClassName="border-yellow-500/20 bg-yellow-500/15"
          />
          <StatCard
            title="进行中工单"
            value={stats.processing}
            unit="个"
            icon={UserCheck}
            iconClassName="border-cyan-500/20 bg-cyan-500/15"
          />
          <StatCard
            title="今日完成"
            value={stats.todayCompleted}
            unit="个"
            icon={CheckCircle}
            iconClassName="border-green-500/20 bg-green-500/15"
          />
          <StatCard
            title="已升级工单"
            value={stats.escalated}
            unit="个"
            icon={TrendingUp}
            iconClassName="border-purple-500/20 bg-purple-500/15"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Filter className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as WorkOrderStatus | 'all')}
              className="appearance-none bg-slate-800/80 border border-slate-700 rounded-xl pl-9 pr-8 py-2 text-sm text-white focus:outline-none focus:border-brand-500/50 cursor-pointer"
            >
              {statusOptions.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
            <ChevronDown className="w-4 h-4 absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          </div>

          <div className="relative">
            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value as WorkOrderPriority | 'all')}
              className="appearance-none bg-slate-800/80 border border-slate-700 rounded-xl pl-3 pr-8 py-2 text-sm text-white focus:outline-none focus:border-brand-500/50 cursor-pointer"
            >
              {priorityOptions.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
            <ChevronDown className="w-4 h-4 absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          </div>

          <div className="relative">
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as WorkOrderType | 'all')}
              className="appearance-none bg-slate-800/80 border border-slate-700 rounded-xl pl-3 pr-8 py-2 text-sm text-white focus:outline-none focus:border-brand-500/50 cursor-pointer"
            >
              {typeOptions.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
            <ChevronDown className="w-4 h-4 absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          </div>

          <div className="relative">
            <select
              value={assigneeFilter}
              onChange={(e) => setAssigneeFilter(e.target.value)}
              className="appearance-none bg-slate-800/80 border border-slate-700 rounded-xl pl-3 pr-8 py-2 text-sm text-white focus:outline-none focus:border-brand-500/50 cursor-pointer"
            >
              <option value="all">全部处理人</option>
              {repairmen.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
            <ChevronDown className="w-4 h-4 absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          </div>

          <div className="flex-1" />

          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="搜索工单号、描述、位置..."
              className="bg-slate-800/80 border border-slate-700 rounded-xl pl-9 pr-4 py-2 text-sm text-white placeholder-white/30 focus:outline-none focus:border-brand-500/50 w-72"
            />
          </div>
        </div>

        <div className="rounded-xl border border-yellow-500/20 bg-yellow-500/5 px-4 py-2.5 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-yellow-400 flex-shrink-0" />
          <span className="text-xs text-yellow-300/80">
            提示：工单超过 2 小时未接单将自动升级，请及时处理
          </span>
        </div>

        <Table
          columns={columns}
          data={filteredOrders}
          rowClassName={(row) =>
            row.priority === 'high'
              ? '!border-l-2 !border-l-red-500/60 bg-red-500/[0.03]'
              : undefined
          }
          onRowClick={(row) => navigate(`/workorders/${row.id}`)}
        />
      </div>

      <Modal
        open={assignModal.open}
        onClose={() => setAssignModal({ open: false, order: null })}
        title={`派单 - ${assignModal.order?.code}`}
        size="sm"
        footer={
          <>
            <button
              onClick={() => setAssignModal({ open: false, order: null })}
              className="px-4 py-2 rounded-lg border border-white/10 text-white/70 hover:bg-white/5 text-sm transition-colors"
            >
              取消
            </button>
            <button
              onClick={handleAssign}
              className="px-5 py-2 rounded-lg bg-brand-500 hover:bg-brand-400 text-white text-sm font-medium transition-colors"
            >
              确认派单
            </button>
          </>
        }
      >
        <div>
          <label className="block text-sm text-white/70 mb-1.5">选择维修工</label>
          <select
            value={selectedAssignee}
            onChange={(e) => setSelectedAssignee(e.target.value)}
            className="w-full bg-slate-800/80 border border-slate-700 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-brand-500/50"
          >
            {repairmen.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name} {u.phone ? `(${u.phone})` : ''}
              </option>
            ))}
          </select>
        </div>
      </Modal>

      <Modal
        open={completeModal.open}
        onClose={() => setCompleteModal({ open: false, order: null })}
        title={`完成工单 - ${completeModal.order?.code}`}
        size="lg"
        footer={
          <>
            <button
              onClick={() => setCompleteModal({ open: false, order: null })}
              className="px-4 py-2 rounded-lg border border-white/10 text-white/70 hover:bg-white/5 text-sm transition-colors"
            >
              取消
            </button>
            <button
              onClick={handleComplete}
              className="px-5 py-2 rounded-lg bg-green-500 hover:bg-green-400 text-white text-sm font-medium transition-colors"
            >
              确认完成
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm text-white/70 mb-2">上传维修配件照片</label>
            <div className="grid grid-cols-4 gap-3">
              {uploadedPhotos.map((photo, idx) => (
                <div
                  key={idx}
                  className="relative aspect-square rounded-xl overflow-hidden border border-white/10 group"
                >
                  <img src={photo} alt="" className="w-full h-full object-cover" />
                  <button
                    onClick={() => setUploadedPhotos(uploadedPhotos.filter((_, i) => i !== idx))}
                    className="absolute top-1 right-1 w-6 h-6 rounded-full bg-black/60 text-white opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
              <button
                onClick={handlePhotoUpload}
                className="aspect-square rounded-xl border-2 border-dashed border-white/15 bg-white/[0.02] flex flex-col items-center justify-center text-white/40 hover:border-brand-500/40 hover:text-brand-400 hover:bg-brand-500/5 transition-colors"
              >
                <Upload className="w-6 h-6 mb-1" />
                <span className="text-xs">上传照片</span>
              </button>
            </div>
            {uploadedPhotos.length > 0 && (
              <p className="text-xs text-white/40 mt-2">已上传 {uploadedPhotos.length} 张照片</p>
            )}
          </div>
        </div>
      </Modal>

      <Modal
        open={escalateModal.open}
        onClose={() => setEscalateModal({ open: false, order: null })}
        title={`升级工单 - ${escalateModal.order?.code}`}
        size="sm"
        footer={
          <>
            <button
              onClick={() => setEscalateModal({ open: false, order: null })}
              className="px-4 py-2 rounded-lg border border-white/10 text-white/70 hover:bg-white/5 text-sm transition-colors"
            >
              取消
            </button>
            <button
              onClick={handleEscalate}
              className="px-5 py-2 rounded-lg bg-purple-500 hover:bg-purple-400 text-white text-sm font-medium transition-colors"
            >
              确认升级
            </button>
          </>
        }
      >
        <div>
          <label className="block text-sm text-white/70 mb-1.5">升级原因（选填）</label>
          <textarea
            value={escalateReason}
            onChange={(e) => setEscalateReason(e.target.value)}
            rows={4}
            placeholder="请输入升级原因..."
            className="w-full bg-slate-800/80 border border-slate-700 rounded-xl px-4 py-2.5 text-white placeholder-white/30 focus:outline-none focus:border-purple-500/50 resize-none"
          />
        </div>
      </Modal>
    </div>
  );
}
