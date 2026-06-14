import { type LucideIcon, TrendingUp, TrendingDown } from 'lucide-react'
import { cn } from '@/lib/utils'

export type TrendType = 'up' | 'down' | 'neutral'

interface DataCardProps {
  title: string
  value: string | number
  icon?: LucideIcon
  trend?: TrendType
  trendValue?: string
  unit?: string
  className?: string
  iconClassName?: string
}

export default function DataCard({
  title,
  value,
  icon: Icon,
  trend,
  trendValue,
  unit,
  className,
  iconClassName,
}: DataCardProps) {
  const trendConfig = {
    up: {
      icon: TrendingUp,
      className: 'text-brand-400',
      bgClass: 'bg-brand-500/10',
    },
    down: {
      icon: TrendingDown,
      className: 'text-red-400',
      bgClass: 'bg-red-500/10',
    },
    neutral: {
      icon: TrendingUp,
      className: 'text-white/40',
      bgClass: 'bg-white/5',
    },
  }

  return (
    <div
      className={cn(
        'group relative overflow-hidden rounded-2xl border border-white/5 bg-dark-800/40 p-5 backdrop-blur-xl transition-all duration-300 hover:border-brand-500/20 hover:shadow-lg hover:shadow-brand-500/5',
        className
      )}
    >
      <div className="absolute inset-0 bg-gradient-to-br from-brand-500/5 via-transparent to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100" />

      <div className="relative">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm font-medium text-white/50">{title}</p>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="text-2xl font-bold text-white">{value}</span>
              {unit && (
                <span className="text-sm text-white/40">{unit}</span>
              )}
            </div>
          </div>

          {Icon && (
            <div
              className={cn(
                'flex h-11 w-11 items-center justify-center rounded-xl border border-white/5 bg-white/5 transition-colors group-hover:border-brand-500/20 group-hover:bg-brand-500/10',
                iconClassName
              )}
            >
              <Icon className="h-5 w-5 text-brand-400" />
            </div>
          )}
        </div>

        {trend && trendValue && (
          <div className="mt-3 flex items-center gap-2">
            <div
              className={cn(
                'flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium',
                trendConfig[trend].bgClass,
                trendConfig[trend].className
              )}
            >
              {(() => {
                const TrendIcon = trendConfig[trend].icon
                return <TrendIcon className="h-3 w-3" />
              })()}
              {trendValue}
            </div>
            <span className="text-xs text-white/30">较上周期</span>
          </div>
        )}
      </div>
    </div>
  )
}
