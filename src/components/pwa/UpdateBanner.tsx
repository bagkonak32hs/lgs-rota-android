import { motion, AnimatePresence } from 'framer-motion'
import { RefreshCw, X } from 'lucide-react'

interface Props {
  show: boolean
  onUpdate: () => void
  onDismiss: () => void
}

export function UpdateBanner({ show, onUpdate, onDismiss }: Props) {
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ y: -60, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -60, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 300, damping: 30 }}
          className="fixed top-0 inset-x-0 z-[9999] flex items-center gap-3 px-4 py-3 bg-[var(--color-primary)] text-white shadow-lg"
        >
          <RefreshCw className="shrink-0" size={18} />
          <span className="flex-1 text-sm font-medium">Yeni surum mevcut</span>
          <button
            onClick={onUpdate}
            className="text-sm font-semibold bg-white/20 hover:bg-white/30 px-3 py-1 rounded-lg transition-colors"
          >
            Guncelle
          </button>
          <button
            onClick={onDismiss}
            className="text-white/70 hover:text-white transition-colors"
            aria-label="Kapat"
          >
            <X size={18} />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
