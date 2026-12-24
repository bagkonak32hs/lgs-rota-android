import { NavLink, Link, useNavigate, useLocation } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Home, BookOpen, Target, BarChart3, Gamepad2, Trophy,
  AlertCircle, Heart, Zap, Settings, LogOut, Flame, Map, Mail, School,
} from 'lucide-react'
import { useStudentStore } from '@/app/stores/studentStore'
import { useAppStore } from '@/app/stores/appStore'
import { cn } from '@utils/cn'
import { supabase } from '@storage/supabase/client'
import { getLevelForXP, getXPToNextLevel } from '@engines/gamification/levels'
import { useLicense } from '@hooks/useLicense'
import { SCHOOL_ENABLED } from '@engines/license/schoolLicense'
import { SchoolBadge } from './SchoolBadge'

/* ── Nav config with per-item accent colors ───────────── */
interface NavConfig {
  to: string
  icon: React.ElementType
  label: string
  color: string
  activeBg: string
}

const NAV_PRIMARY: NavConfig[] = [
  { to: '/home',      icon: Home,     label: 'Ana Sayfa',     color: '#818cf8', activeBg: 'rgba(129,140,248,0.15)' },
  { to: '/subjects',  icon: BookOpen, label: 'Derslerim',     color: '#f472b6', activeBg: 'rgba(244,114,182,0.15)' },
  { to: '/lgs-arena', icon: Target,   label: 'LGS Arena',     color: '#fb923c', activeBg: 'rgba(251,146,60,0.15)'  },
  { to: '/missions',  icon: Zap,      label: 'Görevler',      color: '#a78bfa', activeBg: 'rgba(167,139,250,0.15)' },
  { to: '/analytics', icon: BarChart3,label: 'İstatistikler', color: '#38bdf8', activeBg: 'rgba(56,189,248,0.15)'  },
  ...(SCHOOL_ENABLED ? [{ to: '/okulum', icon: School, label: 'Okulum', color: '#2dd4bf', activeBg: 'rgba(45,212,191,0.15)' }] : []),
]

const NAV_SECONDARY: NavConfig[] = [
  { to: '/curriculum',   icon: Map,         label: 'Müfredat Haritası', color: '#8b5cf6', activeBg: 'rgba(139,92,246,0.15)'  },
  { to: '/game-map',     icon: Gamepad2,    label: 'Macera Haritası', color: '#34d399', activeBg: 'rgba(52,211,153,0.15)'  },
  { to: '/achievements', icon: Trophy,      label: 'Başarımlar',      color: '#fbbf24', activeBg: 'rgba(251,191,36,0.15)'  },
  { to: '/mistakes',     icon: AlertCircle, label: 'Yanlışlarım',     color: '#f87171', activeBg: 'rgba(248,113,113,0.15)' },
  { to: '/favorites',    icon: Heart,       label: 'Favorilerim',     color: '#fb7185', activeBg: 'rgba(251,113,133,0.15)' },
  { to: '/support',      icon: Mail,        label: 'İletişim & Destek', color: '#38bdf8', activeBg: 'rgba(56,189,248,0.15)'  },
  { to: '/settings',     icon: Settings,    label: 'Ayarlar',         color: '#94a3b8', activeBg: 'rgba(148,163,184,0.15)' },
]

/* ── NavItem ──────────────────────────────────────────── */
function NavItem({ to, icon: Icon, label, color, activeBg }: NavConfig) {
  const { pathname } = useLocation()
  const isSubjectChild =
    to === '/subjects' && (pathname.startsWith('/curriculum/') || pathname.startsWith('/topic/'))

  return (
    <NavLink
      to={to}
      className="relative flex items-center gap-3 px-2 py-1.5 xl:py-2 rounded-xl outline-none group"
    >
      {({ isActive: routerActive }) => {
        const isActive = routerActive || isSubjectChild
        return (
        <>
          {/* Animated active background */}
          <AnimatePresence>
            {isActive && (
              <motion.div
                layoutId="sidebar-active-bg"
                className="absolute inset-0 rounded-xl"
                style={{ background: activeBg }}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ type: 'spring', bounce: 0.12, duration: 0.3 }}
              />
            )}
          </AnimatePresence>

          {/* Left accent bar */}
          {isActive && (
            <motion.div
              layoutId="sidebar-accent-bar"
              className="absolute left-0 top-[18%] bottom-[18%] w-[3px] rounded-r-full"
              style={{ background: color }}
              transition={{ type: 'spring', bounce: 0.12, duration: 0.3 }}
            />
          )}

          {/* Icon box */}
          <div
            className={cn(
              'relative z-10 w-7 h-7 xl:w-8 xl:h-8 rounded-lg flex items-center justify-center shrink-0 transition-all duration-200',
              isActive ? 'shadow-sm' : 'group-hover:scale-105'
            )}
            style={{
              background: isActive
                ? color
                : `color-mix(in srgb, ${color} 12%, transparent)`,
            }}
          >
            <Icon
              size={14}
              strokeWidth={isActive ? 2.5 : 2}
              style={{ color: isActive ? '#fff' : color, opacity: isActive ? 1 : 0.8 }}
            />
          </div>

          {/* Label */}
          <span
            className={cn(
              'relative z-10 flex-1 text-sm xl:text-[15px] leading-snug transition-colors duration-200',
              isActive ? 'font-bold' : 'font-medium text-[var(--text-muted)] group-hover:text-[var(--text-secondary)]'
            )}
            style={isActive ? { color } : {}}
          >
            {label}
          </span>

          {to === '/okulum' && <SchoolBadge />}

          {/* Active dot */}
          {isActive && (
            <div
              className="relative z-10 w-1.5 h-1.5 rounded-full shrink-0"
              style={{ background: color, boxShadow: `0 0 6px ${color}` }}
            />
          )}
        </>
        )
      }}
    </NavLink>
  )
}

/* ── Sidebar ──────────────────────────────────────────── */
export function Sidebar() {
  const profile          = useStudentStore((s) => s.profile)
  const stats            = useStudentStore((s) => s.stats)
  const streak           = useStudentStore((s) => s.streak)
  const navigate         = useNavigate()
  const setCurrentStudentId = useAppStore((s) => s.setCurrentStudentId)
  const { valid: isPro } = useLicense()

  async function handleLogout() {
    await supabase.auth.signOut()
    useStudentStore.getState().reset()
    setCurrentStudentId(null)
    navigate('/login', { replace: true })
  }

  const totalXP  = stats?.totalXP ?? 0
  const level    = stats?.currentLevel ?? 1
  const levelObj = getLevelForXP(totalXP)
  const xpInfo   = getXPToNextLevel(totalXP)
  const xpPct    = xpInfo.next ? Math.min(100, Math.round((xpInfo.current / xpInfo.required) * 100)) : 100
  const r        = 20   // SVG ring radius
  const circ     = 2 * Math.PI * r

  return (
    <aside
      className="w-64 xl:w-72 2xl:w-80 flex flex-col h-dvh sticky top-0 overflow-hidden"
      style={{
        background: 'var(--sidebar-bg)',
        borderRight: '1px solid var(--sidebar-border)',
      }}
      aria-label="Ana navigasyon"
    >
      {/* ── Top aurora glow ─────────────────────────────── */}
      <div
        className="absolute inset-x-0 top-0 h-48 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse 160% 60% at 50% 0%, rgba(99,102,241,0.10) 0%, transparent 70%)',
        }}
      />

      {/* ── Brand ───────────────────────────────────────── */}
      <div className="relative flex items-center gap-3 px-5 xl:px-6 pt-5 xl:pt-6 pb-4">
        {/* Logo */}
        <Link to="/bilim-yolunda" className="relative shrink-0 block cursor-pointer" aria-label="LGS Rota">
          <div
            className="absolute inset-0 rounded-xl blur-md opacity-50"
            style={{ background: 'linear-gradient(135deg, #1e3a8a, #f59e0b)' }}
          />
          <img
            src="/app-icon.png"
            alt="LGS Rota"
            className="relative w-9 h-9 xl:w-11 xl:h-11 rounded-xl object-cover"
            draggable={false}
          />
        </Link>
        <div>
          <p
            className="font-black text-[16px] xl:text-[18px] leading-none tracking-tight"
            style={{
              fontFamily: 'var(--font-display)',
              background: 'linear-gradient(90deg, var(--color-primary-400), var(--color-secondary-400))',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}
          >
            LGS Rota
          </p>
          <p className="text-[10px] xl:text-[11px] text-[var(--text-faint)] mt-1 font-semibold tracking-wide">
            LGS Hazırlık Platformu
          </p>
        </div>
      </div>

      {/* ── Profile card ────────────────────────────────── */}
      {profile && (
        <Link
          to={`/profile/${profile.id}`}
          className="relative group mx-3 xl:mx-4 mb-2 rounded-2xl p-3.5 xl:p-4 block transition-all duration-300 hover:scale-[1.01]"
          style={{
            background:
              'linear-gradient(var(--sidebar-bg), var(--sidebar-bg)) padding-box, linear-gradient(135deg, rgba(129,140,248,0.5), rgba(217,70,239,0.5)) border-box',
            border: '1px solid transparent',
          }}
        >
          {/* subtle inner glow on hover */}
          <div
            className="absolute inset-0 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"
            style={{ background: 'linear-gradient(135deg, rgba(99,102,241,0.05), rgba(217,70,239,0.05))' }}
          />

          <div className="relative flex items-center gap-3 xl:gap-4">
            {/* Avatar with level ring */}
            <div className="relative shrink-0 w-12 h-12 xl:w-14 xl:h-14">
              <svg className="absolute inset-0 w-12 h-12 xl:w-14 xl:h-14 -rotate-90" viewBox="0 0 48 48">
                <circle cx="24" cy="24" r={r} fill="none" stroke="rgba(99,102,241,0.15)" strokeWidth="3" />
                <circle
                  cx="24" cy="24" r={r} fill="none"
                  stroke="url(#xpGrad)" strokeWidth="3"
                  strokeDasharray={circ}
                  strokeDashoffset={circ * (1 - xpPct / 100)}
                  strokeLinecap="round"
                  style={{ filter: 'drop-shadow(0 0 4px rgba(129,140,248,0.6))', transition: 'stroke-dashoffset 0.9s ease' }}
                />
                <defs>
                  <linearGradient id="xpGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="var(--color-primary-400)" />
                    <stop offset="100%" stopColor="var(--color-secondary-400)" />
                  </linearGradient>
                </defs>
              </svg>
              {/* Avatar circle */}
              <div
                className="absolute inset-[5px] rounded-full flex items-center justify-center text-white font-black text-base"
                style={{ background: 'linear-gradient(135deg, var(--color-primary-500), var(--color-secondary-500))' }}
              >
                {(profile.name ?? '?').charAt(0).toUpperCase()}
              </div>
              {/* Level badge */}
              <div
                className="absolute -bottom-0.5 -right-0.5 w-[18px] h-[18px] rounded-full flex items-center justify-center border-2"
                style={{
                  background: 'linear-gradient(135deg, var(--color-primary-500), var(--color-secondary-500))',
                  borderColor: 'var(--sidebar-bg)',
                }}
              >
                <span className="text-white text-[8px] font-black leading-none">{level}</span>
              </div>
            </div>

            {/* Info */}
            <div className="flex-1 min-w-0">
              <p className="font-black text-sm xl:text-base text-[var(--text-primary)] leading-snug flex flex-wrap items-center gap-1.5 break-words">
                {profile.name}
                {isPro && (
                  <span
                    className="inline-flex items-center gap-0.5 text-[9px] font-black text-white px-1.5 py-0.5 rounded-full shrink-0"
                    style={{ background: 'linear-gradient(135deg,#6366f1,#8b5cf6)' }}
                  >
                    ✓ PRO
                  </span>
                )}
              </p>
              <p className="text-[10px] xl:text-[11px] font-semibold mt-0.5 leading-snug" style={{ color: 'var(--color-primary-400)' }}>
                {levelObj.name}
              </p>
              {/* XP bar */}
              <div className="flex items-center gap-1.5 mt-1.5">
                <div className="flex-1 h-1 rounded-full overflow-hidden" style={{ background: 'rgba(99,102,241,0.12)' }}>
                  <motion.div
                    className="h-full rounded-full"
                    style={{ background: 'linear-gradient(90deg, var(--color-primary-400), var(--color-secondary-400))' }}
                    initial={{ width: 0 }}
                    animate={{ width: `${xpPct}%` }}
                    transition={{ delay: 0.6, duration: 1, ease: 'easeOut' }}
                  />
                </div>
                <span className="text-[9px] text-[var(--text-faint)] font-bold shrink-0">{xpPct}%</span>
              </div>
            </div>
          </div>

          {/* Streak + XP chips */}
          <div className="flex gap-2 mt-3">
            <div
              className="flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-[10px] font-bold tabular-nums border border-orange-500/15"
              style={{ background: 'rgba(249,115,22,0.10)', color: '#fb923c' }}
            >
              <Flame size={10} className="fill-orange-400" />
              {streak?.currentStreak ?? 0} gün seri
            </div>
            <div
              className="flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-[10px] font-bold tabular-nums border border-indigo-500/15"
              style={{ background: 'rgba(99,102,241,0.10)', color: 'var(--color-primary-400)' }}
            >
              <Zap size={10} />
              {totalXP.toLocaleString('tr-TR')} XP
            </div>
          </div>
        </Link>
      )}

      {/* ── Navigation ──────────────────────────────────── */}
      <nav className="relative flex-1 overflow-y-auto px-3 xl:px-4 pb-2 min-h-0 space-y-0.5" role="navigation">
        {/* Section label */}
        <div className="flex items-center gap-2 px-2 pt-2 pb-2">
          <div className="h-px flex-1" style={{ background: 'var(--sidebar-border)' }} />
          <span className="text-[9px] font-black uppercase tracking-[0.2em] text-[var(--text-faint)]">
            Ana Menü
          </span>
          <div className="h-px flex-1" style={{ background: 'var(--sidebar-border)' }} />
        </div>

        {NAV_PRIMARY.map((item) => (
          <NavItem key={item.to} {...item} />
        ))}

        <div className="flex items-center gap-2 px-2 pt-3 pb-2">
          <div className="h-px flex-1" style={{ background: 'var(--sidebar-border)' }} />
          <span className="text-[9px] font-black uppercase tracking-[0.2em] text-[var(--text-faint)]">
            Keşfet
          </span>
          <div className="h-px flex-1" style={{ background: 'var(--sidebar-border)' }} />
        </div>

        {NAV_SECONDARY.map((item) => (
          <NavItem key={item.to} {...item} />
        ))}
      </nav>

      {/* ── Footer / Logout ─────────────────────────────── */}
      <div
        className="relative p-3 xl:p-4"
        style={{ borderTop: '1px solid var(--sidebar-border)' }}
      >
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3 py-2.5 xl:py-3 rounded-xl text-sm xl:text-[15px] font-semibold transition-all duration-200 group"
          style={{ color: 'var(--text-faint)' }}
          onMouseEnter={(e) => {
            const el = e.currentTarget
            el.style.background = 'rgba(239,68,68,0.08)'
            el.style.color = '#ef4444'
          }}
          onMouseLeave={(e) => {
            const el = e.currentTarget
            el.style.background = ''
            el.style.color = 'var(--text-faint)'
          }}
        >
          <div className="w-7 h-7 rounded-lg flex items-center justify-center transition-all duration-200 group-hover:bg-red-500/15"
            style={{ background: 'rgba(148,163,184,0.10)' }}>
            <LogOut size={13} />
          </div>
          <span>Çıkış Yap</span>
        </button>
      </div>
    </aside>
  )
}
