import { useNavigate } from 'react-router-dom'
import { Home, Sprout } from 'lucide-react'
import { cn } from '@/lib/utils'

export default function NotFound() {
  const navigate = useNavigate()

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-dark-900">
      <div
        className="absolute inset-0 opacity-40"
        style={{
          background:
            'radial-gradient(ellipse at 20% 30%, rgba(34, 197, 94, 0.2) 0%, transparent 50%), radial-gradient(ellipse at 80% 70%, rgba(16, 185, 129, 0.15) 0%, transparent 50%)',
        }}
      />
      <div className="absolute inset-0 grid-bg opacity-60" />

      <div className="relative z-10 flex min-h-screen items-center justify-center px-4">
        <div className="text-center animate-fade-in">
          <div className="mb-6 flex justify-center">
            <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-400 to-brand-600 shadow-lg shadow-brand-500/30">
              <Sprout className="h-10 w-10 text-white" />
            </div>
          </div>

          <h1 className="mb-2 text-8xl font-bold text-white text-glow">404</h1>
          <p className="mb-2 text-2xl font-semibold text-slate-200">页面未找到</p>
          <p className="mb-8 text-slate-400">
            抱歉，您访问的页面不存在或已被移动
          </p>

          <button
            onClick={() => navigate('/dashboard')}
            className={cn(
              'inline-flex items-center gap-2 rounded-lg px-6 py-3 text-sm font-semibold text-white',
              'bg-gradient-to-r from-brand-500 to-brand-600 shadow-lg shadow-brand-500/25',
              'transition-all duration-300 hover:shadow-brand-500/40 hover:scale-105'
            )}
          >
            <Home className="h-4 w-4" />
            返回首页
          </button>
        </div>
      </div>
    </div>
  )
}
