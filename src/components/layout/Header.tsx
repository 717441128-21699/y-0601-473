import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Clock,
  User,
  LogOut,
  ChevronDown,
  Sprout,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/store/auth'
import type { UserRole } from '../../../shared/types'

const roleLabels: Record<UserRole, string> = {
  farmer: '农户',
  technician: '技术员',
  repairman: '维修工',
  owner: '农场主',
}

interface HeaderProps {
  title?: string
}

export default function Header({ title = '首页' }: HeaderProps) {
  const [currentTime, setCurrentTime] = useState(new Date())
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)
  const { user, logout } = useAuthStore()
  const navigate = useNavigate()

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date())
    }, 1000)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setDropdownOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  const formatDate = (date: Date) => {
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    const weekDays = ['日', '一', '二', '三', '四', '五', '六']
    const weekDay = weekDays[date.getDay()]
    return `${year}-${month}-${day} 星期${weekDay}`
  }

  const formatTime = (date: Date) => {
    const hours = String(date.getHours()).padStart(2, '0')
    const minutes = String(date.getMinutes()).padStart(2, '0')
    const seconds = String(date.getSeconds()).padStart(2, '0')
    return `${hours}:${minutes}:${seconds}`
  }

  return (
    <header className="flex h-16 items-center justify-between border-b border-white/5 bg-dark-800/60 px-6 backdrop-blur-xl">
      <div className="flex items-center gap-4">
        <h2 className="text-lg font-semibold text-white">{title}</h2>
      </div>

      <div className="flex items-center gap-6">
        <div className="flex items-center gap-3 rounded-xl bg-white/5 px-4 py-2">
          <Clock className="h-4 w-4 text-brand-400" />
          <div className="flex flex-col leading-tight">
            <span className="font-mono text-sm font-medium text-white">
              {formatTime(currentTime)}
            </span>
            <span className="text-xs text-white/40">
              {formatDate(currentTime)}
            </span>
          </div>
        </div>

        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setDropdownOpen(!dropdownOpen)}
            className="flex items-center gap-3 rounded-xl bg-white/5 px-3 py-2 transition-all hover:bg-white/10"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-brand-500 to-brand-700">
              {user ? (
                <span className="text-sm font-semibold text-white">
                  {user.name.charAt(0)}
                </span>
              ) : (
                <User className="h-5 w-5 text-white" />
              )}
            </div>
            <div className="hidden flex-col items-start leading-tight sm:flex">
              <span className="text-sm font-medium text-white">
                {user?.name || '未登录'}
              </span>
              <span className="text-xs text-brand-400">
                {user ? roleLabels[user.role] : ''}
              </span>
            </div>
            <ChevronDown
              className={cn(
                'h-4 w-4 text-white/50 transition-transform',
                dropdownOpen ? 'rotate-180' : ''
              )}
            />
          </button>

          {dropdownOpen && (
            <div className="absolute right-0 top-full z-50 mt-2 w-56 animate-fade-in overflow-hidden rounded-xl border border-white/10 bg-dark-800 shadow-2xl shadow-black/50">
              <div className="border-b border-white/5 p-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br from-brand-500 to-brand-700">
                    {user ? (
                      <span className="font-semibold text-white">
                        {user.name.charAt(0)}
                      </span>
                    ) : (
                      <Sprout className="h-5 w-5 text-white" />
                    )}
                  </div>
                  <div>
                    <p className="font-medium text-white">{user?.name}</p>
                    <p className="text-xs text-white/40">
                      {user?.username}
                    </p>
                  </div>
                </div>
              </div>
              <div className="p-2">
                <div className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-white/60">
                  <div className="h-2 w-2 rounded-full bg-brand-400" />
                  <span>{user ? roleLabels[user.role] : ''}</span>
                </div>
              </div>
              <div className="border-t border-white/5 p-2">
                <button
                  onClick={handleLogout}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-red-400 transition-colors hover:bg-red-500/10"
                >
                  <LogOut className="h-4 w-4" />
                  退出登录
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
