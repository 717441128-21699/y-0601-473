import { useEffect, useState, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Wrench,
  Droplet,
  Gauge,
  Activity,
  MapPin,
  User,
  Calendar,
  Clock,
  CheckCircle,
  Send,
  PlayCircle,
  ArrowUp,
  Upload,
  X,
  Check,
  ZoomIn,
} from 'lucide-react';
import { useAppStore } from '@/store/app';
import { cn } from '@/lib/utils';
import StatusBadge from '@/components/ui/StatusBadge';
import Modal from '@/components/ui/Modal';
import type {
  WorkOrder,
  WorkOrderType,
  WorkOrderPriority,
  PublicUser,
} from '../../shared/types';

const typeConfig: Record<WorkOrderType, { label: string; icon: React.ElementType; color: string; bg: string }> = {
  leak: { label: '管道泄漏', icon: Droplet, color: 'text-red-400', bg: 'bg-red-500/15 border-red-500/20' },
  valve_fault: { label: '阀门故障', icon: Wrench, color: 'text-orange-400', bg: 'bg-orange-500/15 border-orange-500/20' },
  pump_fault: { label: '水泵故障', icon: Activity, color: 'text-purple-400', bg: 'bg-purple-500/15 border-purple-500/20' },
  sensor_fault: { label: '传感器故障', icon: Gauge, color: 'text-cyan-400', bg: 'bg-cyan-500/15 border-cyan-500/20' },
};

const priorityConfig: Record<WorkOrderPriority, { label: string; className: string }> = {
  high: {
    label: '高优先级',
    className: 'bg-red-500/15 text-red-400 border-red-500/30',
  },
  medium: {
    label: '中优先级',
    className: 'bg-warn-500/15 text-warn-500 border-warn-500/30',
  },
  low: {
    label: '低优先级',
    className: 'bg-blue-500/15 text-blue-400 border-blue-500/30',
  },
};

export default function WorkOrderDetail() {
  const navigate = useNavigate();
  const { id } = useParams();
  const {
    currentWorkOrder,
    users,
    loading,
    fetchWorkOrderById,
    fetchUsers,
    assignWorkOrderById,
    acceptWorkOrderById,
    completeWorkOrderById,
    escalateWorkOrderById,
  } = useAppStore();

  const [assignModal, setAssignModal] = useState(false);
  const [completeModal, setCompleteModal] = useState(false);
  const [escalateModal, setEscalateModal] = useState(false);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [selectedAssignee, setSelectedAssignee] = useState<string>('');
  const [uploadedPhotos, setUploadedPhotos] = useState<string[]>([]);
  const [escalateReason, setEscalateReason] = useState('');
  const [toast, setToast] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  useEffect(() => {
    if (id) {
      fetchWorkOrderById(Number(id));
    }
    fetchUsers();
  }, [id, fetchWorkOrderById, fetchUsers]);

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

  const order = currentWorkOrder;

  const handleAssign = async () => {
    if (!order || !selectedAssignee) return;
    try {
      await assignWorkOrderById(order.id, Number(selectedAssignee));
      showToast('success', '派单成功');
      setAssignModal(false);
    } catch {
      showToast('error', '派单失败');
    }
  };

  const handleAccept = async () => {
    if (!order) return;
    try {
      await acceptWorkOrderById(order.id);
      showToast('success', '接单成功');
    } catch {
      showToast('error', '接单失败');
    }
  };

  const handleComplete = async () => {
    if (!order) return;
    try {
      await completeWorkOrderById(order.id, uploadedPhotos);
      showToast('success', '工单已完成');
      setCompleteModal(false);
    } catch {
      showToast('error', '操作失败');
    }
  };

  const handleEscalate = async () => {
    if (!order) return;
    try {
      await escalateWorkOrderById(order.id, escalateReason || undefined);
      showToast('success', '工单已升级');
      setEscalateModal(false);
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

  if (!order && !loading.workOrders) {
    return (
      <div className="min-h-screen bg-dark-900 text-white grid-bg p-6 flex items-center justify-center">
        <div className="text-center text-white/50">工单不存在</div>
      </div>
    );
  }

  const typeCfg = order ? typeConfig[order.type] : null;
  const TypeIcon = typeCfg?.icon;
  const priorityCfg = order ? priorityConfig[order.priority] : null;

  const allPhotos = order ? [...order.photos, ...uploadedPhotos] : uploadedPhotos;

  return (
    <div className="min-h-screen bg-dark-900 text-white grid-bg p-6">
      <div className="max-w-[1400px] mx-auto space-y-5">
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

        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate(-1)}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-white/70 hover:bg-white/10 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex-1">
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-2xl font-bold text-glow font-mono">{order?.code}</h1>
              {priorityCfg && (
                <span
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm font-medium',
                    priorityCfg.className
                  )}
                >
                  {priorityCfg.label}
                </span>
              )}
              {order && <StatusBadge status={order.status} />}
            </div>
            <p className="text-slate-400 text-sm mt-1">工单详情</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 space-y-5">
            {order && typeCfg && TypeIcon && (
              <div className="rounded-2xl border border-white/5 bg-dark-800/40 backdrop-blur-xl p-6">
                <div className="flex items-start gap-4">
                  <div
                    className={cn(
                      'w-14 h-14 rounded-xl border flex items-center justify-center flex-shrink-0',
                      typeCfg.bg
                    )}
                  >
                    <TypeIcon className={cn('w-7 h-7', typeCfg.color)} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 mb-2 flex-wrap">
                      <h2 className="text-lg font-semibold text-white">{typeCfg.label}</h2>
                      <span className="text-xs text-white/40 font-mono">#{order.id}</span>
                    </div>
                    <div className="flex items-center gap-2 text-white/60 text-sm mb-3">
                      <MapPin className="w-4 h-4 flex-shrink-0" />
                      {order.location}
                    </div>
                    <p className="text-white/80 text-sm leading-relaxed">{order.description}</p>
                  </div>
                </div>
              </div>
            )}

            <div className="rounded-2xl border border-white/5 bg-dark-800/40 backdrop-blur-xl p-6">
              <h3 className="text-base font-semibold text-white mb-4 flex items-center gap-2">
                <span className="w-1 h-4 bg-brand-500 rounded-full" />
                处理时间线
              </h3>
              <div className="relative">
                {order?.timeline.map((item, idx) => {
                  const isLast = idx === order.timeline.length - 1;
                  return (
                    <div key={idx} className="relative flex gap-4 pb-6 last:pb-0">
                      <div className="relative flex flex-col items-center">
                        <div
                          className={cn(
                            'w-3 h-3 rounded-full border-2 flex-shrink-0 z-10',
                            isLast
                              ? 'bg-brand-500 border-brand-400 shadow-[0_0_10px_rgba(34,197,94,0.5)]'
                              : 'bg-dark-800 border-white/30'
                          )}
                        />
                        {!isLast && (
                          <div className="w-0.5 flex-1 bg-white/10 mt-1" />
                        )}
                      </div>
                      <div className="flex-1 pb-2">
                        <div className="flex items-center gap-2 mb-1 flex-wrap">
                          <span className="text-sm font-medium text-white">{item.action}</span>
                          <span className="text-xs text-white/40">· {item.operator}</span>
                        </div>
                        <div className="flex items-center gap-1.5 text-xs text-white/40">
                          <Clock className="w-3 h-3" />
                          {new Date(item.time).toLocaleString('zh-CN')}
                        </div>
                      </div>
                    </div>
                  );
                })}
                {order?.timeline.length === 0 && (
                  <div className="text-center py-8 text-white/40 text-sm">暂无处理记录</div>
                )}
              </div>
            </div>

            <div className="rounded-2xl border border-white/5 bg-dark-800/40 backdrop-blur-xl p-6">
              <h3 className="text-base font-semibold text-white mb-4 flex items-center gap-2">
                <span className="w-1 h-4 bg-brand-500 rounded-full" />
                维修配件照片
              </h3>
              {allPhotos.length === 0 ? (
                <div className="text-center py-12 text-white/40">
                  <Upload className="w-10 h-10 mx-auto mb-2 opacity-40" />
                  <p className="text-sm">暂无维修照片</p>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                  {allPhotos.map((photo, idx) => (
                    <div
                      key={idx}
                      className="relative aspect-video rounded-xl overflow-hidden border border-white/10 group cursor-pointer"
                      onClick={() => setPhotoPreview(photo)}
                    >
                      <img src={photo} alt="" className="w-full h-full object-cover transition-transform group-hover:scale-105" />
                      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-colors flex items-center justify-center">
                        <ZoomIn className="w-6 h-6 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="space-y-5">
            <div className="rounded-2xl border border-white/5 bg-dark-800/40 backdrop-blur-xl p-6">
              <h3 className="text-base font-semibold text-white mb-4 flex items-center gap-2">
                <span className="w-1 h-4 bg-brand-500 rounded-full" />
                基本信息
              </h3>
              <div className="space-y-4">
                {order && (
                  <>
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center flex-shrink-0">
                        <TypeIcon className={cn('w-4 h-4', typeCfg?.color)} />
                      </div>
                      <div>
                        <div className="text-xs text-white/40 mb-0.5">工单类型</div>
                        <div className="text-sm text-white">{typeCfg?.label}</div>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center flex-shrink-0">
                        <MapPin className="w-4 h-4 text-brand-400" />
                      </div>
                      <div>
                        <div className="text-xs text-white/40 mb-0.5">位置/田块</div>
                        <div className="text-sm text-white">{order.location}</div>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center flex-shrink-0">
                        <User className="w-4 h-4 text-cyan-400" />
                      </div>
                      <div>
                        <div className="text-xs text-white/40 mb-0.5">创建人</div>
                        <div className="text-sm text-white">
                          {userMap[order.creatorId]?.name || `用户#${order.creatorId}`}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center flex-shrink-0">
                        <User className="w-4 h-4 text-purple-400" />
                      </div>
                      <div>
                        <div className="text-xs text-white/40 mb-0.5">处理人</div>
                        <div className="text-sm text-white">
                          {order.assigneeId ? userMap[order.assigneeId]?.name || '-' : '未分配'}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center flex-shrink-0">
                        <Calendar className="w-4 h-4 text-yellow-400" />
                      </div>
                      <div>
                        <div className="text-xs text-white/40 mb-0.5">创建时间</div>
                        <div className="text-sm text-white font-mono">
                          {new Date(order.createdAt).toLocaleString('zh-CN')}
                        </div>
                      </div>
                    </div>
                    {order.acceptedAt && (
                      <div className="flex items-start gap-3">
                        <div className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center flex-shrink-0">
                          <PlayCircle className="w-4 h-4 text-cyan-400" />
                        </div>
                        <div>
                          <div className="text-xs text-white/40 mb-0.5">接单时间</div>
                          <div className="text-sm text-white font-mono">
                            {new Date(order.acceptedAt).toLocaleString('zh-CN')}
                          </div>
                        </div>
                      </div>
                    )}
                    {order.completedAt && (
                      <div className="flex items-start gap-3">
                        <div className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center flex-shrink-0">
                          <CheckCircle className="w-4 h-4 text-green-400" />
                        </div>
                        <div>
                          <div className="text-xs text-white/40 mb-0.5">完成时间</div>
                          <div className="text-sm text-white font-mono">
                            {new Date(order.completedAt).toLocaleString('zh-CN')}
                          </div>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>

            <div className="rounded-2xl border border-white/5 bg-dark-800/40 backdrop-blur-xl p-6">
              <h3 className="text-base font-semibold text-white mb-4 flex items-center gap-2">
                <span className="w-1 h-4 bg-brand-500 rounded-full" />
                操作
              </h3>
              <div className="space-y-2.5">
                {order?.status === 'pending' && (
                  <button
                    onClick={() => {
                      setSelectedAssignee(repairmen[0] ? String(repairmen[0].id) : '');
                      setAssignModal(true);
                    }}
                    className="w-full flex items-center justify-center gap-2 bg-brand-500 hover:bg-brand-400 text-white rounded-xl px-4 py-2.5 text-sm font-medium transition-colors"
                  >
                    <Send className="w-4 h-4" />
                    派单
                  </button>
                )}
                {order?.status === 'assigned' && (
                  <button
                    onClick={handleAccept}
                    className="w-full flex items-center justify-center gap-2 bg-cyan-500 hover:bg-cyan-400 text-white rounded-xl px-4 py-2.5 text-sm font-medium transition-colors"
                  >
                    <PlayCircle className="w-4 h-4" />
                    接单
                  </button>
                )}
                {(order?.status === 'accepted' || order?.status === 'processing') && (
                  <button
                    onClick={() => {
                      setUploadedPhotos([]);
                      setCompleteModal(true);
                    }}
                    className="w-full flex items-center justify-center gap-2 bg-green-500 hover:bg-green-400 text-white rounded-xl px-4 py-2.5 text-sm font-medium transition-colors"
                  >
                    <CheckCircle className="w-4 h-4" />
                    处理完成
                  </button>
                )}
                {order && order.status !== 'completed' && order.status !== 'escalated' && (
                  <button
                    onClick={() => {
                      setEscalateReason('');
                      setEscalateModal(true);
                    }}
                    className="w-full flex items-center justify-center gap-2 bg-purple-500/15 hover:bg-purple-500/25 text-purple-400 border border-purple-500/30 rounded-xl px-4 py-2.5 text-sm font-medium transition-colors"
                  >
                    <ArrowUp className="w-4 h-4" />
                    升级工单
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      <Modal
        open={assignModal}
        onClose={() => setAssignModal(false)}
        title="派单"
        size="sm"
        footer={
          <>
            <button
              onClick={() => setAssignModal(false)}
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
        open={completeModal}
        onClose={() => setCompleteModal(false)}
        title="完成工单"
        size="lg"
        footer={
          <>
            <button
              onClick={() => setCompleteModal(false)}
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
                className="aspect-square rounded-xl border-2 border-dashed border-white/15 bg-white/[0.02] flex flex-col items-center justify-center text-white/40 hover:border-green-500/40 hover:text-green-400 hover:bg-green-500/5 transition-colors"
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
        open={escalateModal}
        onClose={() => setEscalateModal(false)}
        title="升级工单"
        size="sm"
        footer={
          <>
            <button
              onClick={() => setEscalateModal(false)}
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

      <Modal
        open={!!photoPreview}
        onClose={() => setPhotoPreview(null)}
        size="xl"
        closeOnOverlayClick
      >
        {photoPreview && (
          <div className="flex items-center justify-center">
            <img src={photoPreview} alt="" className="max-h-[70vh] max-w-full rounded-lg" />
          </div>
        )}
      </Modal>
    </div>
  );
}
