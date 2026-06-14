import { useEffect } from 'react'
import { useLocation, Outlet } from 'react-router-dom'
import Sidebar from './layout/Sidebar'
import Header from './layout/Header'
import { useAuthStore } from '@/store/auth'

const pageTitles: Record<string, string> = {
  '/dashboard': '总览大屏',
  '/fields': '农田管理',
  '/sensors': '传感器监控',
  '/irrigation': '灌溉计划调度',
  '/valves': '阀门控制',
  '/pumps': '水泵管理',
  '/workorders': '工单中心',
  '/water-stats': '用水统计分析',
  '/reports': '报表导出中心',
  '/settings/users': '用户管理',
  '/settings/config': '系统配置',
}

const getTitle = (pathname: string): string => {
  if (pageTitles[pathname]) return pageTitles[pathname]
  if (pathname.startsWith('/fields/')) return '农田详情'
  if (pathname.startsWith('/workorders/')) return '工单详情'
  return '智慧农田灌溉平台'
}

export default function AppLayout() {
  const location = useLocation()
  const { hydrateAuth } = useAuthStore()

  useEffect(() => {
    hydrateAuth()
  }, [hydrateAuth])

  return (
    <div className="flex min-h-screen bg-dark-900 text-white">
      <Sidebar />
      <div className="flex flex-1 flex-col overflow-hidden">
        <Header title={getTitle(location.pathname)} />
        <main className="grid-bg flex-1 overflow-y-auto p-6 scrollbar-thin">
          <div key={location.pathname} className="animate-fade-in">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}
