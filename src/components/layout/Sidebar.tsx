import { useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import {
  Home,
  MapPin,
  Gauge,
  Droplets,
  CircleDot,
  Zap,
  ClipboardList,
  BarChart3,
  Users,
  Settings,
  ChevronLeft,
  ChevronRight,
  Sprout,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/store/auth'
import type { UserRole } from '../../../shared/types'

interface MenuItem {
  path: string
  label: string
  icon: React.ComponentType<{ className?: string }>
  roles: UserRole[]
}

const menuItems: MenuItem[] = [
  {
    path: '/',
    label: '首页',
    icon: Home,
    roles: ['farmer', 'technician', 'repairman', 'owner'],
  },
  {
    path: '/fields',
    label: '田块管理',
    icon: MapPin,
    roles: ['farmer', 'technician', 'owner'],
  },
  {
    path: '/sensors',
    label: '传感器',
    icon: Gauge,
    roles: ['farmer', 'technician'],
  },
  {
    path: '/irrigation',
    label: '灌溉计划',
    icon: Droplets,
    roles: ['farmer', 'technician'],
  },
  {
    path: '/valves',
    label: '阀门控制',
    icon: CircleDot,
    roles: ['farmer', 'technician'],
  },
  {
    path: '/pumps',
    label: '水泵管理',
    icon: Zap,
    roles: ['farmer', 'technician'],
  },
  {
    path: '/workorders',
    label: '工单管理',
    icon: ClipboardList,
    roles: ['farmer', 'technician', 'repairman'],
  },
  {
    path: '/statistics',
    label: '统计分析',
    icon: BarChart3,
    roles: ['farmer', 'technician'],
  },
  {
    path: '/users',
    label: '用户管理',
    icon: Users,
    roles: ['farmer'],
  },
  {
    path: '/settings',
    label: '系统设置',
    icon: Settings,
    roles: ['farmer'],
  },
]

const roleLabels: Record<UserRole, string> = {
  farmer: '农场主',
  technician: '技术员',
  repairman: '维修工',
  owner: '农户',
}

export default function Sidebar() {
  const [collapsed, setCollapsed] = useState(false)
  const { user } = useAuthStore()
  const location = useLocation()

  const filteredItems = menuItems.filter((item) =>
    user ? item.roles.includes(user.role) : false
  )

  return (
    <aside
      className={cn(
        'relative flex h-screen flex-col border-r border-white/5 bg-dark-800/80 backdrop-blur-xl transition-all duration-300',
        collapsed ? 'w-20' : 'w-64'
      )}
    >
      <div className="flex h-16 items-center justify-between border-b border-white/5 px-4">
        <div className="flex items-center gap-3 overflow-hidden">
          <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 shadow-lg shadow-brand-500/20">
            <Sprout className="h-6 w-6 text-white" />
          </div>
          {!collapsed && (
            <div className="overflow-hidden">
              <h1 className="truncate text-lg font-bold text-white">智慧灌溉</h1>
              <p className="truncate text-xs text-white/50">Smart Irrigation</p>
            </div>
          )}
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 scrollbar-thin">
        <ul className="space-y-1">
          {filteredItems.map((item) => {
            const Icon = item.icon
            const isActive = location.pathname === item.path
            return (
              <li key={item.path}>
                <NavLink
                  to={item.path}
                  className={cn(
                    'group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200',
                    isActive
                      ? 'bg-brand-500/15 text-brand-400 shadow-inner shadow-brand-500/10'
                      : 'text-white/60 hover:bg-white/5 hover:text-white'
                  )}
                  title={collapsed ? item.label : undefined}
                >
                  <Icon
                    className={cn(
                      'h-5 w-5 flex-shrink-0 transition-colors',
                      isActive
                        ? 'text-brand-400'
                        : 'text-white/50 group-hover:text-white'
                    )}
                  />
                  {!collapsed && <span>{item.label}</span>}
                  {isActive && !collapsed && (
                    <span className="ml-auto h-2 w-2 rounded-full bg-brand-400 shadow-lg shadow-brand-400/50" />
                  )}
                </NavLink>
              </li>
            )
          })}
        </ul>
      </nav>

      {user && !collapsed && (
        <div className="border-t border-white/5 p-4">
          <div className="rounded-xl bg-white/5 p-3">
            <p className="text-xs text-white/40">当前角色</p>
            <p className="mt-1 text-sm font-medium text-brand-400">
              {roleLabels[user.role]}
            </p>
          </div>
        </div>
      )}

      <button
        onClick={() => setCollapsed(!collapsed)}
        className={cn(
          'absolute -right-3 top-20 flex h-6 w-6 items-center justify-center rounded-full border border-white/10 bg-dark-700 text-white/60 shadow-lg transition-all hover:bg-brand-500 hover:text-white',
          collapsed ? 'rotate-180' : ''
        )}
      >
        {collapsed ? (
          <ChevronRight className="h-3.5 w-3.5" />
        ) : (
          <ChevronLeft className="h-3.5 w-3.5" />
        )}
      </button>
    </aside>
  )
}
