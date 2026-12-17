import { AnimatePresence, motion } from 'framer-motion'
import { X, CheckCircle2, AlertCircle, Info, AlertTriangle } from 'lucide-react'
import { useAppStore } from '@/app/stores/appStore'
import { cn } from '@utils/cn'
import type { Toast as ToastType } from '@core/types'

const icons = {
  success: CheckCircle2,
  error: AlertCircle,
  warning: AlertTriangle,
  info: Info,
}

const styles = {
  success: 'border-l-[var(--color-success-500)]',
  error: 'border-l-[var(--color-danger-500)]',
  warning: 'border-l-[var(--color-warning-500)]',
  info: 'border-l-[var(--color-primary-500)]',
}

const iconStyles = {
  success: 'text-[var(--color-success-500)]',
  error: 'text-[var(--color-danger-500)]',
  warning: 'text-[var(--color-warning-500)]',
  info: 'text-[var(--color-primary-400)]',
}

function ToastItem({ toast }: { toast: ToastType }) {
  const removeToast = useAppStore((s) => s.removeToast)
  const Icon = icons[toast.type]

  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: 50, scale: 0.95 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      exit={{ opacity: 0, x: 50, scale: 0.95 }}
      transition={{ duration: 0.25, ease: [0.4, 0, 0.2, 1] }}
      className={cn(
        'relative flex items-start gap-3 p-4 rounded-2xl shadow-[var(--shadow-xl)] border-l-4 min-w-72 max-w-sm',
        'bg-[var(--surface-glass)] backdrop-blur-xl border border-[var(--border-glass)]',
        styles[toast.type]
      )}
      role="alert"
      aria-live="polite"
    >
      <Icon size={20} className={cn('shrink-0 mt-0.5', iconStyles[toast.type])} />
      <div className="flex-1 min-w-0">
        <p className="font-semibold text-sm text-[var(--text-primary)]">{toast.title}</p>
        {toast.message && (
          <p className="text-xs text-[var(--text-muted)] mt-0.5">{toast.message}</p>
        )}
        {toast.action && (
          <button
            onClick={toast.action.onClick}
            className="text-xs font-semibold text-[var(--color-primary-600)] mt-1 hover:underline"
          >
            {toast.action.label}
          </button>
        )}
      </div>
      <button
        onClick={() => removeToast(toast.id)}
        className="shrink-0 text-[var(--text-faint)] hover:text-[var(--text-muted)] transition-colors"
        aria-label="Kapat"
      >
        <X size={16} />
      </button>
    </motion.div>
  )
}

export function ToastContainer() {
  const toasts = useAppStore((s) => s.toasts)

  return (
    <div
      className="fixed bottom-6 right-6 z-[var(--z-toast)] flex flex-col gap-2 items-end"
      aria-label="Bildirimler"
    >
      <AnimatePresence mode="popLayout">
        {toasts.map((toast) => (
          <ToastItem key={toast.id} toast={toast} />
        ))}
      </AnimatePresence>
    </div>
  )
}
