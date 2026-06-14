import { cn } from '@/lib/utils'

export type StatusType =
  | 'online'
  | 'offline'
  | 'normal'
  | 'warning'
  | 'suspended'
  | 'open'
  | 'closed'
  | 'running'
  | 'stopped'
  | 'error'
  | 'high'
  | 'medium'
  | 'low'
  | 'pending'
  | 'assigned'
  | 'accepted'
  | 'processing'
  | 'completed'
  | 'cancelled'
  | 'escalated'

interface StatusBadgeProps {
  status: StatusType
  className?: string
}

const statusConfig: Record<
  StatusType,
  { label: string; className: string; dotClass: string }
> = {
  online: {
    label: '在线',
    className: 'bg-brand-500/15 text-brand-400 border-brand-500/20',
    dotClass: 'bg-brand-400',
  },
  offline: {
    label: '离线',
    className: 'bg-white/5 text-white/40 border-white/10',
    dotClass: 'bg-white/40',
  },
  normal: {
    label: '正常',
    className: 'bg-brand-500/15 text-brand-400 border-brand-500/20',
    dotClass: 'bg-brand-400',
  },
  warning: {
    label: '警告',
    className: 'bg-warn-500/15 text-warn-500 border-warn-500/20',
    dotClass: 'bg-warn-500',
  },
  suspended: {
    label: '暂停',
    className: 'bg-yellow-500/15 text-yellow-400 border-yellow-500/20',
    dotClass: 'bg-yellow-400',
  },
  open: {
    label: '开启',
    className: 'bg-brand-500/15 text-brand-400 border-brand-500/20',
    dotClass: 'bg-brand-400',
  },
  closed: {
    label: '关闭',
    className: 'bg-white/5 text-white/40 border-white/10',
    dotClass: 'bg-white/40',
  },
  running: {
    label: '运行中',
    className: 'bg-brand-500/15 text-brand-400 border-brand-500/20',
    dotClass: 'bg-brand-400 animate-pulse',
  },
  stopped: {
    label: '已停止',
    className: 'bg-white/5 text-white/40 border-white/10',
    dotClass: 'bg-white/40',
  },
  error: {
    label: '故障',
    className: 'bg-red-500/15 text-red-400 border-red-500/20',
    dotClass: 'bg-red-400',
  },
  high: {
    label: '高优先级',
    className: 'bg-red-500/15 text-red-400 border-red-500/20',
    dotClass: 'bg-red-400',
  },
  medium: {
    label: '中优先级',
    className: 'bg-warn-500/15 text-warn-500 border-warn-500/20',
    dotClass: 'bg-warn-500',
  },
  low: {
    label: '低优先级',
    className: 'bg-blue-500/15 text-blue-400 border-blue-500/20',
    dotClass: 'bg-blue-400',
  },
  pending: {
    label: '待分配',
    className: 'bg-yellow-500/15 text-yellow-400 border-yellow-500/20',
    dotClass: 'bg-yellow-400',
  },
  assigned: {
    label: '已分配',
    className: 'bg-blue-500/15 text-blue-400 border-blue-500/20',
    dotClass: 'bg-blue-400',
  },
  accepted: {
    label: '已接单',
    className: 'bg-cyan-500/15 text-cyan-400 border-cyan-500/20',
    dotClass: 'bg-cyan-400',
  },
  processing: {
    label: '处理中',
    className: 'bg-brand-500/15 text-brand-400 border-brand-500/20',
    dotClass: 'bg-brand-400 animate-pulse',
  },
  completed: {
    label: '已完成',
    className: 'bg-brand-500/15 text-brand-400 border-brand-500/20',
    dotClass: 'bg-brand-400',
  },
  cancelled: {
    label: '已取消',
    className: 'bg-white/5 text-white/40 border-white/10',
    dotClass: 'bg-white/40',
  },
  escalated: {
    label: '已升级',
    className: 'bg-purple-500/15 text-purple-400 border-purple-500/20',
    dotClass: 'bg-purple-400',
  },
}

export default function StatusBadge({ status, className }: StatusBadgeProps) {
  const config = statusConfig[status] || statusConfig.offline

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium',
        config.className,
        className
      )}
    >
      <span className={cn('h-1.5 w-1.5 rounded-full', config.dotClass)} />
      {config.label}
    </span>
  )
}
