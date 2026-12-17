import { motion, AnimatePresence } from 'framer-motion'
import { Download, X } from 'lucide-react'

interface Props {
  show: boolean
  onInstall: () => void
  onDismiss: () => void
}

export function InstallPrompt({ show, onInstall, onDismiss }: Props) {
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ y: 100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 100, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 300, damping: 30 }}
          className="fixed bottom-20 lg:bottom-4 inset-x-4 z-[9998] max-w-sm mx-auto"
        >
          <div className="bg-[var(--bg-card)] border border-[var(--border)] rounded-2xl p-4 shadow-2xl">
            <button
              onClick={onDismiss}
              className="absolute top-3 right-3 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              aria-label="Kapat"
            >
              <X size={16} />
            </button>
            <div className="flex items-start gap-3">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-2xl shrink-0">
                📚
              </div>
              <div className="flex-1 pr-4">
                <p className="font-semibold text-[var(--text-primary)] text-sm">LGS Rota&apos;yı Yükle</p>
                <p className="text-[var(--text-muted)] text-xs mt-0.5">
                  Ana ekrana ekle – internetsiz çalışır
                </p>
              </div>
            </div>
            <button
              onClick={onInstall}
              className="mt-3 w-full flex items-center justify-center gap-2 bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-xl py-2.5 text-sm font-semibold"
            >
              <Download size={16} />
              Yükle
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
