import { useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Bell, X, CheckCheck, Trash2 } from 'lucide-react'
import { useNotificationStore, type AppNotification, type NotificationType } from '@app/stores/notificationStore'
import { cn } from '@utils/cn'

function timeAgo(ms: number): string {
  const diff = Date.now() - ms
  if (diff < 60_000) return 'Az önce'
  if (diff < 3_600_000) return `${Math.floor(diff / 60_000)} dk önce`
  if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)} sa önce`
  return `${Math.floor(diff / 86_400_000)} gün önce`
}

/** Kendi bağlantısı olmayan bildirimlerin açacağı sayfa */
const PAGE_BY_TYPE: Partial<Record<NotificationType, string>> = {
  badge: '/achievements',
  level_up: '/achievements',
  daily_complete: '/missions',
  weekly_complete: '/missions',
  streak: '/missions',
  quiz_complete: '/analytics',
  xp_gain: '/analytics',
}

interface Props {
  open: boolean
  onClose: () => void
  bellRef: React.RefObject<HTMLButtonElement | null>
}

export function NotificationPanel({ open, onClose, bellRef }: Props) {
  const { notifications, markAllRead, clearAll, markRead } = useNotificationStore()
  const navigate = useNavigate()
  const panelRef = useRef<HTMLDivElement>(null)
  const unread = notifications.filter((n) => !n.read).length

  function openNotification(n: AppNotification) {
    markRead(n.id)
    const link = n.link ?? PAGE_BY_TYPE[n.type]
    if (!link) return
    onClose()
    navigate(link)
  }

  useEffect(() => {
    if (!open) return
    function handleClick(e: MouseEvent) {
      if (
        panelRef.current &&
        !panelRef.current.contains(e.target as Node) &&
        bellRef.current &&
        !bellRef.current.contains(e.target as Node)
      ) {
        onClose()
      }
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [open, onClose, bellRef])

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          ref={panelRef}
          initial={{ opacity: 0, scale: 0.95, y: -6 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: -6 }}
          transition={{ duration: 0.15, ease: 'easeOut' }}
          className="fixed right-4 top-[60px] z-[300] w-80 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] overflow-hidden"
          style={{ boxShadow: '0 20px 60px rgba(0,0,0,0.35)' }}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--border-subtle)]">
            <div className="flex items-center gap-2">
              <Bell size={14} className="text-[var(--color-primary-400)]" />
              <span className="text-sm font-bold text-[var(--text-primary)]">Bildirimler</span>
              {unread > 0 && (
                <span className="text-[9px] font-black px-1.5 py-0.5 rounded-full bg-[var(--color-primary-500)] text-white leading-none">
                  {unread}
                </span>
              )}
            </div>
            <div className="flex items-center gap-0.5">
              {notifications.length > 0 && (
                <>
                  <button
                    onClick={markAllRead}
                    title="Tümünü okundu işaretle"
                    className="w-7 h-7 rounded-lg flex items-center justify-center text-[var(--text-faint)] hover:text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] transition-colors"
                  >
                    <CheckCheck size={13} />
                  </button>
                  <button
                    onClick={clearAll}
                    title="Tümünü temizle"
                    className="w-7 h-7 rounded-lg flex items-center justify-center text-[var(--text-faint)] hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                  >
                    <Trash2 size={13} />
                  </button>
                </>
              )}
              <button
                onClick={onClose}
                className="w-7 h-7 rounded-lg flex items-center justify-center text-[var(--text-faint)] hover:text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] transition-colors"
              >
                <X size={13} />
              </button>
            </div>
          </div>

          {/* List */}
          <div className="max-h-[420px] overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="py-12 text-center">
                <div className="text-3xl mb-3">🔔</div>
                <p className="text-sm font-semibold text-[var(--text-muted)]">Bildirim yok</p>
                <p className="text-xs text-[var(--text-faint)] mt-1">
                  Quiz çöz, rozet kazan — bildirimler burada görünecek
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[var(--border-subtle)]">
                {notifications.map((n) => (
                  <NotificationItem key={n.id} n={n} onOpen={() => openNotification(n)} />
                ))}
              </div>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

function NotificationItem({ n, onOpen }: { n: AppNotification; onOpen: () => void }) {
  return (
    <button
      onClick={onOpen}
      className={cn(
        'w-full flex items-start gap-3 px-4 py-3 text-left transition-colors',
        n.read
          ? 'opacity-50 hover:opacity-70 hover:bg-[var(--bg-subtle)]'
          : 'bg-[var(--color-primary-500)]/5 hover:bg-[var(--color-primary-500)]/10'
      )}
    >
      <div className="w-9 h-9 rounded-xl bg-[var(--bg-subtle)] flex items-center justify-center text-lg shrink-0 mt-0.5">
        {n.icon}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-[var(--text-primary)] leading-tight">{n.title}</p>
        <p className="text-xs text-[var(--text-muted)] mt-0.5 leading-tight">{n.body}</p>
        <p className="text-[10px] text-[var(--text-faint)] mt-1">{timeAgo(n.createdAt)}</p>
      </div>
      {!n.read && (
        <div className="w-2 h-2 rounded-full bg-[var(--color-primary-500)] shrink-0 mt-2" />
      )}
    </button>
  )
}
