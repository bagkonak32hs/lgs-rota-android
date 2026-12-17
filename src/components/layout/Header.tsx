import { useEffect, useRef, useState } from 'react'
import { Bell, Moon, Sun, Tv, Wifi, WifiOff, Flame, Menu, Zap, Search, Timer } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAppStore } from '@/app/stores/appStore'
import { useStudentStore } from '@/app/stores/studentStore'
import { useNotificationStore } from '@app/stores/notificationStore'
import { NotificationPanel } from '@components/ui/NotificationPanel'
import { FocusTimerWidget } from '@components/ui/FocusTimerWidget'
import { GlobalSearchModal } from '@components/ui/GlobalSearchModal'
import { cn } from '@utils/cn'
import { getXPToNextLevel } from '@engines/gamification/levels'

interface HeaderProps {
  onMenuClick?: () => void
}

export function Header({ onMenuClick }: HeaderProps) {
  const resolvedTheme    = useAppStore((s) => s.resolvedTheme)
  const setThemeMode     = useAppStore((s) => s.setThemeMode)
  const isTVMode         = useAppStore((s) => s.isTVMode)
  const setTVMode        = useAppStore((s) => s.setTVMode)
  const isOnline         = useAppStore((s) => s.isOnline)
  const stats            = useStudentStore((s) => s.stats)
  const streak           = useStudentStore((s) => s.streak)
  const profile          = useStudentStore((s) => s.profile)
  const notifications    = useNotificationStore((s) => s.notifications)
  const unreadCount      = notifications.filter((n) => !n.read).length
  const [notifOpen, setNotifOpen] = useState(false)
  const [focusOpen, setFocusOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const bellRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setSearchOpen((v) => !v)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const totalXP   = stats?.totalXP ?? 0
  const level     = stats?.currentLevel ?? 1
  const xpInfo    = getXPToNextLevel(totalXP)
  const xpPct     = xpInfo.next ? Math.min(100, Math.round((xpInfo.current / xpInfo.required) * 100)) : 100

  return (
    <header
      className="sticky top-0 z-[var(--z-sticky)] border-b border-[var(--border-subtle)]"
      style={{ background: 'var(--bg-surface-overlay)', backdropFilter: 'blur(20px) saturate(180%)' }}
      role="banner"
    >
      <div className="h-14 px-4 flex items-center gap-3">

        {/* Left: Mobile hamburger + brand */}
        <div className="lg:hidden flex items-center gap-2 shrink-0">
          <button
            onClick={onMenuClick}
            className="w-9 h-9 rounded-xl flex items-center justify-center text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] transition-colors"
            aria-label="Menüyü aç"
          >
            <Menu size={19} />
          </button>
          <Link to="/bilim-yolunda" className="shrink-0 cursor-pointer" aria-label="LGS Rota">
            <img
              src="/app-icon.png"
              alt="LGS Rota"
              className="w-7 h-7 rounded-lg object-cover"
              draggable={false}
            />
          </Link>
        </div>

        {/* Center: Search */}
        <div className="hidden md:flex flex-1 max-w-sm">
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            aria-label="Konu, kazanım veya soru ara"
            className="w-full h-9 rounded-xl bg-[var(--bg-subtle)]/80 border border-[var(--border-default)] px-3.5 flex items-center gap-2.5 text-sm text-[var(--text-faint)] cursor-pointer hover:border-[var(--color-primary-400)]/50 hover:bg-[var(--bg-surface)] transition-all duration-200 shadow-[var(--highlight-inset)]"
          >
            <Search size={14} className="shrink-0 opacity-75" />
            <span className="font-medium text-xs flex-1 text-left">Konu, kazanım veya soru ara...</span>
            <kbd className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[var(--bg-surface)] border border-[var(--border-default)] text-[var(--text-faint)]">
              Ctrl K
            </kbd>
          </button>
        </div>

        <div className="flex-1 lg:flex-none" />

        {/* Right: stats + actions */}
        <div className="flex items-center gap-1.5">

          {/* Streak */}
          {streak && streak.currentStreak > 0 && (
            <div className="hidden sm:flex items-center gap-1.5 bg-orange-500/10 text-orange-500 border border-orange-500/20 px-2.5 py-1 rounded-xl shadow-[0_0_12px_rgba(249,115,22,0.12)]">
              <Flame size={13} className="fill-orange-500" />
              <span className="text-xs font-extrabold tabular-nums">{streak.currentStreak}</span>
            </div>
          )}

          {/* XP + Level badge — links to profile */}
          {stats && profile && (
            <Link
              to={`/profile/${profile.id}`}
              className="hidden sm:flex items-center gap-2 px-2.5 py-1.5 rounded-xl hover:bg-[var(--bg-subtle)] transition-all duration-200 group"
            >
              {/* Level ring */}
              <div className="relative w-7 h-7 shrink-0">
                <svg className="w-7 h-7 -rotate-90" viewBox="0 0 28 28">
                  <circle cx="14" cy="14" r="11" fill="none" stroke="var(--border-default)" strokeWidth="2.5" />
                  <circle
                    cx="14" cy="14" r="11" fill="none"
                    stroke="var(--color-primary-400)" strokeWidth="2.5"
                    strokeDasharray={`${2 * Math.PI * 11}`}
                    strokeDashoffset={`${2 * Math.PI * 11 * (1 - xpPct / 100)}`}
                    strokeLinecap="round"
                    style={{ transition: 'stroke-dashoffset 0.6s ease' }}
                  />
                </svg>
                <span className="absolute inset-0 flex items-center justify-center text-[10px] font-black text-[var(--color-primary-400)]">{level}</span>
              </div>
              <div className="hidden md:block">
                <p className="text-xs font-bold text-[var(--text-primary)] leading-none tabular-nums">{stats.currentXP.toLocaleString('tr-TR')} XP</p>
                <p className="text-[10px] text-[var(--text-faint)] mt-0.5 font-medium tabular-nums">Seviye {level}</p>
              </div>
              <Zap size={11} className="text-[var(--color-primary-400)] opacity-0 group-hover:opacity-100 transition-opacity" />
            </Link>
          )}

          {/* Online */}
          <div
            className={cn(
              'w-8 h-8 rounded-lg flex items-center justify-center',
              isOnline ? 'text-[var(--color-success-500)]' : 'text-[var(--color-warning-500)]'
            )}
            title={isOnline ? 'Çevrimiçi' : 'Çevrimdışı'}
          >
            {isOnline ? <Wifi size={15} /> : <WifiOff size={15} />}
          </div>

          {/* Focus Mode */}
          <button
            onClick={() => setFocusOpen((v) => !v)}
            className={cn(
              'w-8 h-8 rounded-lg flex items-center justify-center transition-all',
              focusOpen
                ? 'bg-[var(--color-primary-500)]/10 text-[var(--color-primary-400)]'
                : 'text-[var(--text-faint)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-muted)]'
            )}
            title="Odak Modu (Pomodoro)"
            aria-label="Odak Modu"
          >
            <Timer size={15} />
          </button>

          {/* TV Mode */}
          <button
            onClick={() => setTVMode(!isTVMode)}
            className={cn(
              'w-8 h-8 rounded-lg flex items-center justify-center transition-all',
              isTVMode
                ? 'bg-[var(--color-primary-500)]/10 text-[var(--color-primary-400)]'
                : 'text-[var(--text-faint)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-muted)]'
            )}
            title="TV Modu"
            aria-pressed={isTVMode}
          >
            <Tv size={15} />
          </button>

          {/* Theme toggle */}
          <button
            onClick={() => setThemeMode(resolvedTheme === 'dark' ? 'light' : 'dark')}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-faint)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-muted)] transition-all"
            aria-label={resolvedTheme === 'dark' ? 'Açık tema' : 'Koyu tema'}
          >
            {resolvedTheme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
          </button>

          {/* Notifications */}
          <button
            ref={bellRef}
            onClick={() => setNotifOpen((v) => !v)}
            className="relative w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-faint)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-muted)] transition-all"
            aria-label="Bildirimler"
          >
            <Bell size={15} />
            {unreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 rounded-full bg-rose-500 text-white text-[9px] font-black flex items-center justify-center px-0.5 leading-none">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>
        </div>
      </div>

      <NotificationPanel open={notifOpen} onClose={() => setNotifOpen(false)} bellRef={bellRef} />
      <FocusTimerWidget open={focusOpen} onClose={() => setFocusOpen(false)} />
      <GlobalSearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
    </header>
  )
}
