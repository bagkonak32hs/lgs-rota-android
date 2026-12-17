import { NavLink, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Home, BookOpen, Target, Zap } from 'lucide-react'
import { useStudentStore } from '@/app/stores/studentStore'
import { cn } from '@utils/cn'

const navItems = [
  { to: '/home',      icon: Home,     label: 'Ana Sayfa' },
  { to: '/subjects',  icon: BookOpen, label: 'Dersler'   },
  { to: '/lgs-arena', icon: Target,   label: 'Arena'     },
  { to: '/missions',  icon: Zap,      label: 'Görevler'  },
]

export function BottomNav() {
  const profile  = useStudentStore((s) => s.profile)
  const navigate = useNavigate()
  const level    = useStudentStore((s) => s.stats?.currentLevel ?? 1)

  return (
    <nav
      className="border-t border-[var(--border-glass)] pb-safe shadow-[0_-8px_24px_rgba(0,0,0,0.08)]"
      style={{ background: 'var(--surface-glass)', backdropFilter: 'blur(24px) saturate(180%)' }}
      role="navigation"
      aria-label="Alt navigasyon"
    >
      <div className="flex items-center h-[62px] px-1">

        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className="relative flex-1 flex flex-col items-center justify-center gap-0.5 py-1 h-full outline-none"
          >
            {({ isActive }) => (
              <>
                {isActive && (
                  <motion.div
                    layoutId="bottom-nav-indicator"
                    className="absolute inset-x-2 inset-y-1.5 rounded-xl bg-[var(--nav-active-bg)]"
                    transition={{ type: 'spring', bounce: 0.2, duration: 0.4 }}
                  />
                )}
                <item.icon
                  size={20}
                  strokeWidth={isActive ? 2.5 : 1.8}
                  className={cn(
                    'relative z-10 transition-all duration-200',
                    isActive ? 'text-[var(--color-primary-400)]' : 'text-[var(--text-faint)]'
                  )}
                />
                <span
                  className={cn(
                    'relative z-10 text-[10px] font-semibold leading-none transition-all duration-200',
                    isActive ? 'text-[var(--color-primary-400)]' : 'text-[var(--text-faint)]'
                  )}
                >
                  {item.label}
                </span>
              </>
            )}
          </NavLink>
        ))}

        {/* Profile tab */}
        <button
          onClick={() => profile && navigate(`/profile/${profile.id}`)}
          className="relative flex-1 flex flex-col items-center justify-center gap-0.5 py-1 h-full outline-none"
        >
          <div className="relative">
            <div className="w-[22px] h-[22px] rounded-lg bg-gradient-to-br from-[var(--color-primary-400)] to-[var(--color-secondary-500)] flex items-center justify-center text-white font-black text-[9px]">
              {(profile?.name ?? '?').charAt(0).toUpperCase()}
            </div>
            <div className="absolute -bottom-1 -right-1 w-3 h-3 rounded-sm bg-[var(--bg-surface)] border border-[var(--border-default)] flex items-center justify-center">
              <span className="text-[7px] font-black text-[var(--color-primary-400)]">{level}</span>
            </div>
          </div>
          <span className="text-[10px] font-semibold leading-none text-[var(--text-faint)] mt-0.5">Profil</span>
        </button>

      </div>
    </nav>
  )
}
