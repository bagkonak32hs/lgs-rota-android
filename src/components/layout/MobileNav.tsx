import { NavLink, Link, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  X, Home, BookOpen, Target, BarChart3, Gamepad2, Trophy,
  AlertCircle, Heart, Zap, Settings, LogOut, ChevronRight, User, Map, School,
} from 'lucide-react'
import { useStudentStore } from '@/app/stores/studentStore'
import { useAppStore } from '@/app/stores/appStore'
import { cn } from '@utils/cn'
import { supabase } from '@storage/supabase/client'
import { getXPToNextLevel } from '@engines/gamification/levels'
import { useLicense } from '@hooks/useLicense'
import { SCHOOL_ENABLED } from '@engines/license/schoolLicense'
import { SchoolBadge } from './SchoolBadge'

const NAV_GROUPS = [
  {
    label: 'Ana Menü',
    items: [
      { to: '/home',      icon: Home,        label: 'Ana Sayfa'      },
      { to: '/subjects',  icon: BookOpen,    label: 'Derslerim'      },
      { to: '/lgs-arena', icon: Target,      label: 'LGS Arena'      },
      { to: '/missions',  icon: Zap,         label: 'Görevler'       },
      { to: '/analytics', icon: BarChart3,   label: 'İstatistikler'  },
      ...(SCHOOL_ENABLED ? [{ to: '/okulum', icon: School, label: 'Okulum' }] : []),
    ],
  },
  {
    label: 'Keşfet',
    items: [
      { to: '/curriculum',   icon: Map,         label: 'Müfredat Haritası' },
      { to: '/game-map',     icon: Gamepad2,    label: 'Macera Haritası' },
      { to: '/achievements', icon: Trophy,      label: 'Başarımlar'      },
      { to: '/mistakes',     icon: AlertCircle, label: 'Yanlışlarım'     },
      { to: '/favorites',    icon: Heart,       label: 'Favorilerim'     },
      { to: '/settings',     icon: Settings,    label: 'Ayarlar'         },
    ],
  },
]

interface Props {
  open: boolean
  onClose: () => void
}

export function MobileNav({ open, onClose }: Props) {
  const profile  = useStudentStore((s) => s.profile)
  const stats    = useStudentStore((s) => s.stats)
  const navigate = useNavigate()
  const setCurrentStudentId = useAppStore((s) => s.setCurrentStudentId)
  const { valid: isPro } = useLicense()

  const totalXP = stats?.totalXP ?? 0
  const level   = stats?.currentLevel ?? 1
  const xpInfo  = getXPToNextLevel(totalXP)
  const xpPct   = xpInfo.next ? Math.min(100, Math.round((xpInfo.current / xpInfo.required) * 100)) : 100

  async function handleLogout() {
    onClose()
    await supabase.auth.signOut()
    useStudentStore.getState().reset()
    setCurrentStudentId(null)
    navigate('/login', { replace: true })
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[1050] lg:hidden"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
        >
          {/* Backdrop */}
          <motion.div
            className="absolute inset-0"
            style={{ background: 'rgba(3, 7, 18, 0.7)', backdropFilter: 'blur(6px)' }}
            onClick={onClose}
          />

          {/* Drawer */}
          <motion.aside
            className="absolute left-0 top-0 h-full w-72 flex flex-col shadow-2xl"
            style={{ background: 'var(--sidebar-bg)', borderRight: '1px solid var(--sidebar-border)' }}
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={{ type: 'spring', bounce: 0.1, duration: 0.35 }}
          >
            {/* Brand + Close */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--sidebar-border)]">
              <div className="flex items-center gap-3">
                <img
                  src="/app-icon.png"
                  alt="LGS Rota"
                  className="w-8 h-8 rounded-xl object-cover"
                  draggable={false}
                />
                <div>
                  <p className="font-black text-sm text-[var(--text-primary)] leading-none">LGS Rota</p>
                  <p className="text-[10px] text-[var(--text-faint)] mt-0.5">{profile?.grade}. Sınıf</p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="w-8 h-8 rounded-xl flex items-center justify-center text-[var(--text-faint)] hover:bg-[var(--bg-subtle)] transition-colors"
                aria-label="Menüyü kapat"
              >
                <X size={16} />
              </button>
            </div>

            {/* Profile block */}
            {profile && (
              <Link
                to={`/profile/${profile.id}`}
                onClick={onClose}
                className="group mx-3 mt-3 p-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-subtle)] hover:border-[var(--color-primary-400)] hover:bg-[var(--nav-active-bg)] transition-all duration-200"
              >
                <div className="flex items-center gap-3">
                  <div className="relative shrink-0">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[var(--color-primary-400)] to-[var(--color-secondary-500)] flex items-center justify-center text-white font-black">
                      {(profile.name ?? '?').charAt(0).toUpperCase()}
                    </div>
                    <div className="absolute -bottom-1 -right-1 w-4 h-4 rounded-md bg-[var(--bg-surface)] border border-[var(--border-default)] flex items-center justify-center">
                      <span className="text-[9px] font-black text-[var(--color-primary-500)]">{level}</span>
                    </div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1">
                      <p className="font-bold text-sm text-[var(--text-primary)] leading-snug break-words">{profile.name}</p>
                      {isPro ? (
                        <span
                          className="inline-flex items-center gap-0.5 text-[9px] font-black text-white px-1.5 py-0.5 rounded-full shrink-0"
                          style={{ background: 'linear-gradient(135deg,#6366f1,#8b5cf6)' }}
                        >
                          ✓ PRO
                        </span>
                      ) : (
                        <User size={10} className="text-[var(--text-faint)] shrink-0" />
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 mt-1.5">
                      <div className="flex-1 h-1 rounded-full bg-[var(--bg-muted)] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[var(--color-primary-400)] to-[var(--color-secondary-500)]"
                          style={{ width: `${xpPct}%`, transition: 'width 0.8s ease' }}
                        />
                      </div>
                      <span className="text-[10px] text-[var(--text-faint)] font-semibold shrink-0">{xpInfo.current} XP</span>
                    </div>
                  </div>
                  <ChevronRight size={14} className="text-[var(--text-faint)] group-hover:text-[var(--color-primary-400)] transition-colors shrink-0" />
                </div>
              </Link>
            )}

            {/* Nav */}
            <nav className="flex-1 overflow-y-auto px-2 pt-3 pb-2 space-y-4" role="navigation">
              {NAV_GROUPS.map((group) => (
                <div key={group.label}>
                  <p className="text-[10px] font-bold text-[var(--text-faint)] uppercase tracking-widest px-3 pb-1.5">{group.label}</p>
                  <div className="space-y-0.5">
                    {group.items.map((item) => (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        onClick={onClose}
                        className={({ isActive }) =>
                          cn(
                            'relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200',
                            isActive
                              ? 'bg-[var(--nav-active-bg)] text-[var(--nav-active-text)] font-semibold'
                              : 'text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-secondary)]'
                          )
                        }
                      >
                        {({ isActive }) => (
                          <>
                            {isActive && <div className="absolute left-0 top-[20%] bottom-[20%] w-[3px] rounded-r-full bg-[var(--color-primary-400)]" />}
                            <item.icon
                              size={17}
                              className={cn('shrink-0', isActive ? 'text-[var(--color-primary-400)]' : 'text-[var(--text-faint)]')}
                            />
                            <span className="flex-1">{item.label}</span>
                            {item.to === '/okulum' && <SchoolBadge />}
                          </>
                        )}
                      </NavLink>
                    ))}
                  </div>
                </div>
              ))}
            </nav>

            {/* Logout */}
            <div className="p-3 border-t border-[var(--sidebar-border)]">
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-[var(--text-faint)] hover:bg-red-500/8 hover:text-red-500 transition-all duration-200 font-medium"
              >
                <LogOut size={15} className="shrink-0" />
                <span>Çıkış Yap</span>
              </button>
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
