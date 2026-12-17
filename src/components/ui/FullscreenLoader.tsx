import { motion } from 'framer-motion'

interface FullscreenLoaderProps {
  message?: string
}

export function FullscreenLoader({ message }: FullscreenLoaderProps) {
  return (
    <div className="fixed inset-0 flex flex-col items-center justify-center bg-[var(--bg-base)] z-50">
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 50% 45%, rgba(99,102,241,0.12) 0%, transparent 55%)',
        }}
      />
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
        className="relative flex flex-col items-center gap-5"
      >
        {/* Logo / Brand */}
        <div className="relative">
          <div
            className="absolute -inset-2 rounded-3xl blur-xl opacity-45"
            style={{ background: 'linear-gradient(135deg, var(--color-primary-500), var(--color-secondary-500))' }}
          />
          <div className="relative w-16 h-16 rounded-2xl bg-gradient-to-br from-[var(--color-primary-500)] to-[var(--color-secondary-500)] flex items-center justify-center shadow-xl border border-white/20">
            <span
              className="text-white text-xl font-black tracking-tight"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              LGS
            </span>
          </div>
        </div>

        {/* Spinner */}
        <div className="relative w-7 h-7">
          <motion.div
            className="absolute inset-0 rounded-full border-2 border-[var(--border-default)]"
          />
          <motion.div
            className="absolute inset-0 rounded-full border-2 border-transparent border-t-[var(--color-primary-400)]"
            animate={{ rotate: 360 }}
            transition={{ duration: 0.75, repeat: Infinity, ease: 'linear' }}
          />
        </div>

        {message && (
          <p className="text-xs font-semibold tracking-wide text-[var(--text-muted)]">{message}</p>
        )}
      </motion.div>
    </div>
  )
}
