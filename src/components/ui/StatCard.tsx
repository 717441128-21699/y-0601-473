import { type LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

interface StatCardProps {
  title: string
  value: string | number
  icon: LucideIcon
  description?: string
  unit?: string
  className?: string
  iconClassName?: string
}

export default function StatCard({
  title,
  value,
  icon: Icon,
  description,
  unit,
  className,
  iconClassName,
}: StatCardProps) {
  return (
    <div
      className={cn(
        'group relative overflow-hidden rounded-2xl border border-white/5 bg-dark-800/40 p-6 backdrop-blur-xl transition-all duration-500 hover:border-brand-500/30 hover:shadow-lg hover:shadow-brand-500/10',
        className
      )}
    >
      <div className="absolute -right-8 -top-8 h-32 w-32 rounded-full bg-brand-500/10 blur-2xl transition-all duration-500 group-hover:bg-brand-500/20" />
      <div className="absolute -bottom-8 -left-8 h-24 w-24 rounded-full bg-brand-500/5 blur-xl" />

      <div className="relative">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <p className="text-sm font-medium text-white/50">{title}</p>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-4xl font-bold tracking-tight text-white text-glow">
                {value}
              </span>
              {unit && (
                <span className="text-base text-white/40">{unit}</span>
              )}
            </div>
            {description && (
              <p className="mt-2 text-sm text-white/40">{description}</p>
            )}
          </div>

          <div className="relative">
            <div className="absolute inset-0 animate-ping rounded-xl bg-brand-500/20 opacity-40" />
            <div
              className={cn(
                'relative flex h-14 w-14 items-center justify-center rounded-xl border border-brand-500/20 bg-brand-500/15',
                iconClassName
              )}
            >
              <Icon className="h-7 w-7 text-brand-400" strokeWidth={1.8} />
            </div>
          </div>
        </div>

        <div className="mt-6 h-1 overflow-hidden rounded-full bg-white/5">
          <div className="h-full w-1/3 animate-pulse rounded-full bg-gradient-to-r from-brand-500/0 via-brand-500 to-brand-500/0" />
        </div>
      </div>
    </div>
  )
}
