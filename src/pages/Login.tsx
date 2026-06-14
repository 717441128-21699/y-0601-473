import { useState, useEffect } from 'react'
import { useNavigate, useLocation, Navigate } from 'react-router-dom'
import { Sprout, Eye, EyeOff, Loader2, AlertCircle } from 'lucide-react'
import { useAuthStore } from '@/store/auth'
import { cn } from '@/lib/utils'

export default function Login() {
  const navigate = useNavigate()
  const location = useLocation()
  const { login, isAuthenticated, isLoading, error, clearError } = useAuthStore()

  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)

  const from = (location.state as { from?: string })?.from || '/dashboard'

  useEffect(() => {
    clearError()
  }, [clearError])

  if (isAuthenticated) {
    return <Navigate to={from} replace />
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!username || !password) return
    try {
      await login({ username, password })
      navigate(from, { replace: true })
    } catch {
    }
  }

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-dark-900">
      <div
        className="absolute inset-0 opacity-40"
        style={{
          background:
            'radial-gradient(ellipse at 20% 30%, rgba(34, 197, 94, 0.25) 0%, transparent 50%), radial-gradient(ellipse at 80% 70%, rgba(16, 185, 129, 0.2) 0%, transparent 50%), radial-gradient(ellipse at 50% 100%, rgba(22, 163, 74, 0.15) 0%, transparent 60%)',
        }}
      />
      <div className="absolute inset-0 grid-bg opacity-60" />
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, rgba(15, 23, 42, 0) 0%, rgba(15, 23, 42, 0.6) 100%)',
        }}
      />

      <div className="relative z-10 flex min-h-screen items-center justify-center px-4 py-8">
        <div
          className={cn(
            'w-full max-w-md animate-fade-in',
            'rounded-2xl border border-white/10 bg-white/5 backdrop-blur-xl',
            'shadow-2xl shadow-black/40'
          )}
        >
          <div className="p-8">
            <div className="mb-8 flex flex-col items-center text-center">
              <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-400 to-brand-600 shadow-lg shadow-brand-500/30">
                <Sprout className="h-8 w-8 text-white" />
              </div>
              <h1 className="text-2xl font-bold text-white text-glow">
                智慧农田灌溉系统
              </h1>
              <p className="mt-2 text-sm text-slate-400">
                Smart Farm Irrigation Management
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              {error && (
                <div className="flex items-start gap-2 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400">
                  <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-300">
                  账号
                </label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="请输入账号"
                  className={cn(
                    'w-full rounded-lg border border-white/10 bg-white/5 px-4 py-2.5 text-white',
                    'placeholder:text-slate-500 outline-none transition-all',
                    'focus:border-brand-500/50 focus:bg-white/10 focus:ring-2 focus:ring-brand-500/20'
                  )}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-300">
                  密码
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="请输入密码"
                    className={cn(
                      'w-full rounded-lg border border-white/10 bg-white/5 px-4 py-2.5 pr-10 text-white',
                      'placeholder:text-slate-500 outline-none transition-all',
                      'focus:border-brand-500/50 focus:bg-white/10 focus:ring-2 focus:ring-brand-500/20'
                    )}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 transition-colors hover:text-white"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading || !username || !password}
                className={cn(
                  'group relative w-full overflow-hidden rounded-lg py-3 text-sm font-semibold text-white',
                  'bg-gradient-to-r from-brand-500 to-brand-600 shadow-lg shadow-brand-500/25',
                  'transition-all duration-300 hover:shadow-brand-500/40',
                  'disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none'
                )}
              >
                <span className="relative z-10 flex items-center justify-center gap-2">
                  {isLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      登录中...
                    </>
                  ) : (
                    '登 录'
                  )}
                </span>
                <div className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/20 to-transparent transition-transform duration-500 group-hover:translate-x-full" />
              </button>
            </form>

            <div className="mt-6 rounded-lg border border-white/5 bg-white/[0.02] p-4">
              <p className="mb-2 text-xs font-medium text-slate-400">
                测试账号（密码均为 123456）：
              </p>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="flex items-center gap-2">
                  <span className="inline-block h-2 w-2 rounded-full bg-brand-500" />
                  <span className="text-slate-300">owner</span>
                  <span className="text-slate-500">- 农场主</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="inline-block h-2 w-2 rounded-full bg-water-500" />
                  <span className="text-slate-300">tech</span>
                  <span className="text-slate-500">- 技术员</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="inline-block h-2 w-2 rounded-full bg-warn-500" />
                  <span className="text-slate-300">repair</span>
                  <span className="text-slate-500">- 维修工</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="inline-block h-2 w-2 rounded-full bg-slate-500" />
                  <span className="text-slate-300">farmer</span>
                  <span className="text-slate-500">- 农户</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
