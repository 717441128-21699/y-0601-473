import { useEffect, useState, useMemo } from 'react';
import {
  Calendar,
  Filter,
  ChevronDown,
  Plus,
  List,
  Clock,
  Play,
  X,
  Edit2,
  Trash2,
  RefreshCw,
  Droplets,
  Sparkles,
  Check,
} from 'lucide-react';
import { useAppStore } from '@/store/app';
import { cn } from '@/lib/utils';
import Table, { Column } from '@/components/ui/Table';
import StatusBadge from '@/components/ui/StatusBadge';
import Modal from '@/components/ui/Modal';
import type { IrrigationPlan, IrrigationPlanStatus } from '../../shared/types';

const statusColors: Record<IrrigationPlanStatus, { bg: string; border: string; text: string; label: string }> = {
  pending: {
    bg: 'bg-slate-500/20',
    border: 'border-slate-500/40',
    text: 'text-slate-300',
    label: '待执行',
  },
  running: {
    bg: 'bg-green-500/20',
    border: 'border-green-500/40',
    text: 'text-green-400',
    label: '进行中',
  },
  completed: {
    bg: 'bg-teal-500/20',
    border: 'border-teal-500/40',
    text: 'text-teal-400',
    label: '已完成',
  },
  cancelled: {
    bg: 'bg-red-500/20',
    border: 'border-red-500/40',
    text: 'text-red-400',
    label: '已取消',
  },
};

function getNext7Days() {
  const days: { value: string; label: string; weekday: string }[] = [];
  const today = new Date();
  for (let i = 0; i < 7; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    const value = d.toISOString().split('T')[0];
    const weekday = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][d.getDay()];
    const label = i === 0 ? '今日' : `${d.getMonth() + 1}/${d.getDate()}`;
    days.push({ value, label, weekday });
  }
  return days;
}

function parseTime(t: string): number {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
}

export default function IrrigationPlan() {
  const {
    fields,
    irrigationPlans,
    loading,
    fetchFields,
    fetchIrrigationPlans,
    generatePlans,
    addIrrigationPlan,
    editIrrigationPlan,
    removeIrrigationPlan,
    executePlan,
  } = useAppStore();

  const next7Days = useMemo(() => getNext7Days(), []);
  const [selectedDate, setSelectedDate] = useState(next7Days[0].value);
  const [selectedField, setSelectedField] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'timeline' | 'table'>('timeline');
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingPlan, setEditingPlan] = useState<IrrigationPlan | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  const [formData, setFormData] = useState({
    fieldId: '',
    startTime: '08:00',
    endTime: '10:00',
    waterAmount: 50,
  });

  useEffect(() => {
    fetchFields();
    fetchIrrigationPlans();
  }, [fetchFields, fetchIrrigationPlans]);

  const filteredPlans = useMemo(() => {
    return irrigationPlans.filter((p) => {
      if (p.date !== selectedDate) return false;
      if (selectedField !== 'all' && String(p.fieldId) !== selectedField) return false;
      return true;
    }).sort((a, b) => parseTime(a.startTime) - parseTime(b.startTime));
  }, [irrigationPlans, selectedDate, selectedField]);

  const fieldMap = useMemo(() => {
    const map: Record<number, string> = {};
    fields.forEach((f) => (map[f.id] = f.name));
    return map;
  }, [fields]);

  const showToast = (type: 'success' | 'error', msg: string) => {
    setToast({ type, msg });
    setTimeout(() => setToast(null), 2500);
  };

  const handleGenerate = async () => {
    try {
      await generatePlans();
      showToast('success', '今日计划生成成功！');
    } catch {
      showToast('error', '生成计划失败');
    }
  };

  const openAddModal = (plan?: IrrigationPlan) => {
    if (plan) {
      setEditingPlan(plan);
      setFormData({
        fieldId: String(plan.fieldId),
        startTime: plan.startTime,
        endTime: plan.endTime,
        waterAmount: plan.waterAmount,
      });
    } else {
      setEditingPlan(null);
      setFormData({ fieldId: fields[0] ? String(fields[0].id) : '', startTime: '08:00', endTime: '10:00', waterAmount: 50 });
    }
    setShowAddModal(true);
  };

  const handleSubmit = async () => {
    if (!formData.fieldId) return;
    try {
      const data = {
        fieldId: Number(formData.fieldId),
        date: selectedDate,
        startTime: formData.startTime,
        endTime: formData.endTime,
        waterAmount: formData.waterAmount,
        status: 'pending' as IrrigationPlanStatus,
        isAuto: false,
      };
      if (editingPlan) {
        await editIrrigationPlan(editingPlan.id, data);
        showToast('success', '计划更新成功！');
      } else {
        await addIrrigationPlan(data);
        showToast('success', '计划创建成功！');
      }
      setShowAddModal(false);
    } catch {
      showToast('error', editingPlan ? '更新失败' : '创建失败');
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await removeIrrigationPlan(id);
      showToast('success', '删除成功');
    } catch {
      showToast('error', '删除失败');
    }
  };

  const handleExecute = async (id: number) => {
    try {
      await executePlan(id);
      showToast('success', '已开始执行');
    } catch {
      showToast('error', '执行失败');
    }
  };

  const handleCancel = async (plan: IrrigationPlan) => {
    try {
      await editIrrigationPlan(plan.id, { status: 'cancelled' });
      showToast('success', '已取消');
    } catch {
      showToast('error', '操作失败');
    }
  };

  const columns: Column<IrrigationPlan & { fieldName: string }>[] = [
    {
      key: 'date',
      title: '日期',
      render: (row) => <span className="text-white/80">{row.date}</span>,
    },
    {
      key: 'fieldName',
      title: '田块',
      render: (row) => <span className="text-white font-medium">{row.fieldName}</span>,
    },
    {
      key: 'time',
      title: '时段',
      render: (row) => (
        <span className="text-white/80">
          {row.startTime} - {row.endTime}
        </span>
      ),
    },
    {
      key: 'waterAmount',
      title: '用水量',
      align: 'right',
      render: (row) => (
        <span className="text-water-500 font-medium">
          <Droplets className="w-3 h-3 inline mr-1" />
          {row.waterAmount} m³
        </span>
      ),
    },
    {
      key: 'status',
      title: '状态',
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: 'isAuto',
      title: '类型',
      render: (row) => (
        <span
          className={cn(
            'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs',
            row.isAuto
              ? 'bg-purple-500/15 text-purple-400 border-purple-500/20'
              : 'bg-blue-500/15 text-blue-400 border-blue-500/20'
          )}
        >
          {row.isAuto ? <Sparkles className="w-3 h-3" /> : null}
          {row.isAuto ? '自动' : '手动'}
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
            <>
              <button
                onClick={() => handleExecute(row.id)}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-green-500/30 bg-green-500/10 text-green-400 hover:bg-green-500/20 transition-colors"
                title="执行"
              >
                <Play className="h-4 w-4" />
              </button>
              <button
                onClick={() => handleCancel(row)}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-red-500/30 bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-colors"
                title="取消"
              >
                <X className="h-4 w-4" />
              </button>
            </>
          )}
          <button
            onClick={() => openAddModal(row)}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-white/60 hover:border-blue-500/30 hover:bg-blue-500/10 hover:text-blue-400 transition-colors"
            title="编辑"
          >
            <Edit2 className="h-4 w-4" />
          </button>
          <button
            onClick={() => handleDelete(row.id)}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-white/60 hover:border-red-500/30 hover:bg-red-500/10 hover:text-red-400 transition-colors"
            title="删除"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ];

  const tableData = filteredPlans.map((p) => ({ ...p, fieldName: fieldMap[p.fieldId] || `田块#${p.fieldId}` }));

  const timelineStart = 6 * 60;
  const timelineEnd = 22 * 60;
  const timelineRange = timelineEnd - timelineStart;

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
            <h1 className="text-2xl font-bold text-glow">灌溉计划管理</h1>
            <p className="text-slate-400 text-sm mt-1">
              共 {filteredPlans.length} 条计划 · 今日 {next7Days.find((d) => d.value === selectedDate)?.label}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex rounded-xl border border-white/10 bg-dark-800/50 overflow-hidden">
              <button
                onClick={() => setViewMode('timeline')}
                className={cn(
                  'flex items-center gap-1.5 px-4 py-2 text-sm transition-colors',
                  viewMode === 'timeline' ? 'bg-brand-500/15 text-brand-400' : 'text-white/50 hover:text-white/80'
                )}
              >
                <Clock className="w-4 h-4" />
                时间轴
              </button>
              <button
                onClick={() => setViewMode('table')}
                className={cn(
                  'flex items-center gap-1.5 px-4 py-2 text-sm transition-colors',
                  viewMode === 'table' ? 'bg-brand-500/15 text-brand-400' : 'text-white/50 hover:text-white/80'
                )}
              >
                <List className="w-4 h-4" />
                列表
              </button>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex rounded-xl border border-white/10 bg-dark-800/50 p-1 overflow-x-auto scrollbar-thin">
            {next7Days.map((d) => (
              <button
                key={d.value}
                onClick={() => setSelectedDate(d.value)}
                className={cn(
                  'flex flex-col items-center px-4 py-2 rounded-lg text-sm whitespace-nowrap transition-colors',
                  selectedDate === d.value
                    ? 'bg-brand-500/20 text-brand-400'
                    : 'text-white/60 hover:text-white hover:bg-white/5'
                )}
              >
                <span className="text-xs opacity-70">{d.weekday}</span>
                <span className="font-medium">{d.label}</span>
              </button>
            ))}
          </div>

          <div className="relative">
            <Filter className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <select
              value={selectedField}
              onChange={(e) => setSelectedField(e.target.value)}
              className="appearance-none bg-slate-800/80 border border-slate-700 rounded-xl pl-9 pr-8 py-2 text-sm text-white focus:outline-none focus:border-brand-500/50 cursor-pointer"
            >
              <option value="all">全部田块</option>
              {fields.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
            <ChevronDown className="w-4 h-4 absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          </div>

          <div className="flex-1" />

          <button
            onClick={handleGenerate}
            disabled={loading.irrigationPlans}
            className="flex items-center gap-2 bg-gradient-to-r from-brand-500 to-brand-600 hover:from-brand-400 hover:to-brand-500 text-white rounded-xl px-5 py-2 text-sm font-medium transition-all shadow-lg shadow-brand-500/20 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading.irrigationPlans ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
            一键生成今日计划
          </button>

          <button
            onClick={() => openAddModal()}
            className="flex items-center gap-2 bg-slate-800/80 hover:bg-slate-700/80 border border-white/10 text-white rounded-xl px-4 py-2 text-sm transition-colors"
          >
            <Plus className="w-4 h-4" />
            新增计划
          </button>
        </div>

        {viewMode === 'timeline' ? (
          <div className="rounded-2xl border border-white/5 bg-dark-800/40 backdrop-blur-xl p-6">
            {filteredPlans.length === 0 ? (
              <div className="text-center py-20 text-white/40">
                <Calendar className="w-12 h-12 mx-auto mb-3 opacity-40" />
                <p className="text-sm">暂无灌溉计划，点击右上角生成或手动新增</p>
              </div>
            ) : (
              <div className="relative">
                <div className="relative h-12 border-b border-white/5 mb-2">
                  {Array.from({ length: 9 }).map((_, i) => {
                    const hour = 6 + i * 2;
                    const left = ((hour * 60 - timelineStart) / timelineRange) * 100;
                    return (
                      <div
                        key={hour}
                        className="absolute -translate-x-1/2 text-xs text-white/40"
                        style={{ left: `${left}%` }}
                      >
                        {hour.toString().padStart(2, '0')}:00
                      </div>
                    );
                  })}
                </div>

                <div className="relative h-12">
                  {Array.from({ length: 9 }).map((_, i) => {
                    const hour = 6 + i * 2;
                    const left = ((hour * 60 - timelineStart) / timelineRange) * 100;
                    return (
                      <div
                        key={hour}
                        className="absolute top-0 bottom-0 w-px bg-white/5"
                        style={{ left: `${left}%` }}
                      />
                    );
                  })}

                  {filteredPlans.map((plan) => {
                    const start = Math.max(parseTime(plan.startTime), timelineStart);
                    const end = Math.min(parseTime(plan.endTime), timelineEnd);
                    const left = ((start - timelineStart) / timelineRange) * 100;
                    const width = ((end - start) / timelineRange) * 100;
                    const config = statusColors[plan.status];

                    return (
                      <div
                        key={plan.id}
                        className={cn(
                          'absolute top-2 bottom-2 rounded-lg px-3 py-1.5 overflow-hidden cursor-pointer transition-all hover:scale-[1.02] border',
                          config.bg,
                          config.border,
                          plan.status === 'running' && 'animate-pulse'
                        )}
                        style={{ left: `${left}%`, width: `${Math.max(width, 4)}%` }}
                        onClick={() => openAddModal(plan)}
                      >
                        <div className="flex items-center justify-between h-full gap-2 min-w-0">
                          <span className="text-sm font-medium truncate text-white">
                            {fieldMap[plan.fieldId] || `田块#${plan.fieldId}`}
                          </span>
                          <span className={cn('text-xs whitespace-nowrap', config.text)}>
                            {plan.startTime}-{plan.endTime}
                          </span>
                          <span className="text-xs text-water-500 whitespace-nowrap flex items-center gap-1">
                            <Droplets className="w-3 h-3" />
                            {plan.waterAmount}m³
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-4 mt-6 pt-4 border-t border-white/5">
              {(['pending', 'running', 'completed', 'cancelled'] as IrrigationPlanStatus[]).map((s) => {
                const cfg = statusColors[s];
                const count = filteredPlans.filter((p) => p.status === s).length;
                return (
                  <div key={s} className="flex items-center gap-2">
                    <span className={cn('w-3 h-3 rounded', cfg.bg, cfg.border, 'border')} />
                    <span className="text-xs text-white/60">
                      {cfg.label}: <span className="text-white font-medium">{count}</span>
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <Table columns={columns} data={tableData} />
        )}
      </div>

      <Modal
        open={showAddModal}
        onClose={() => setShowAddModal(false)}
        title={editingPlan ? '编辑灌溉计划' : '新增灌溉计划'}
        size="md"
        footer={
          <>
            <button
              onClick={() => setShowAddModal(false)}
              className="px-4 py-2 rounded-lg border border-white/10 text-white/70 hover:bg-white/5 text-sm transition-colors"
            >
              取消
            </button>
            <button
              onClick={handleSubmit}
              className="px-5 py-2 rounded-lg bg-brand-500 hover:bg-brand-400 text-white text-sm font-medium transition-colors"
            >
              {editingPlan ? '保存' : '创建'}
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm text-white/70 mb-1.5">选择田块</label>
            <select
              value={formData.fieldId}
              onChange={(e) => setFormData({ ...formData, fieldId: e.target.value })}
              className="w-full bg-slate-800/80 border border-slate-700 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-brand-500/50"
            >
              {fields.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-white/70 mb-1.5">开始时间</label>
              <input
                type="time"
                value={formData.startTime}
                onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
                className="w-full bg-slate-800/80 border border-slate-700 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-brand-500/50"
              />
            </div>
            <div>
              <label className="block text-sm text-white/70 mb-1.5">结束时间</label>
              <input
                type="time"
                value={formData.endTime}
                onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
                className="w-full bg-slate-800/80 border border-slate-700 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-brand-500/50"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm text-white/70 mb-1.5">计划用水量 (m³)</label>
            <input
              type="number"
              min={1}
              value={formData.waterAmount}
              onChange={(e) => setFormData({ ...formData, waterAmount: Number(e.target.value) })}
              className="w-full bg-slate-800/80 border border-slate-700 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-brand-500/50"
            />
          </div>
        </div>
      </Modal>
    </div>
  );
}
