import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { isNativeAndroid } from '@platform/index'

const SESSION_KEY = 'lgsrota_access'
const PASSWORD = import.meta.env.VITE_ACCESS_PASSWORD ?? ''

export function PasswordGate({ children }: { children: React.ReactNode }) {
  const [unlocked, setUnlocked] = useState(() => {
    if (isNativeAndroid() || !PASSWORD) return true
    try { return sessionStorage.getItem(SESSION_KEY) === '1' } catch { return false }
  })
  const [input, setInput] = useState('')
  const [error, setError] = useState(false)
  const [shake, setShake] = useState(false)

  if (unlocked) return <>{children}</>

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (input === PASSWORD) {
      try { sessionStorage.setItem(SESSION_KEY, '1') } catch { /* ignore */ }
      setUnlocked(true)
    } else {
      setError(true)
      setShake(true)
      setInput('')
      setTimeout(() => setShake(false), 500)
    }
  }

  return (
    <div
      className="fixed inset-0 flex items-center justify-center p-4"
      style={{
        background: 'radial-gradient(ellipse 80% 80% at 50% 0%, rgba(99,102,241,0.18) 0%, transparent 60%), #0a0a0f',
      }}
    >
      {/* Ambient blobs */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div style={{
          position: 'absolute', width: 400, height: 400,
          borderRadius: '50%', top: '10%', left: '10%',
          background: 'rgba(99,102,241,0.06)', filter: 'blur(80px)',
        }} />
        <div style={{
          position: 'absolute', width: 300, height: 300,
          borderRadius: '50%', bottom: '15%', right: '10%',
          background: 'rgba(139,92,246,0.06)', filter: 'blur(60px)',
        }} />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 24, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        style={{ width: '100%', maxWidth: 380 }}
      >
        {/* Card */}
        <motion.form
          onSubmit={handleSubmit}
          animate={shake ? { x: [-8, 8, -6, 6, -4, 4, 0] } : {}}
          transition={{ duration: 0.4 }}
          className="relative rounded-3xl p-8 overflow-hidden"
          style={{
            background: 'rgba(255,255,255,0.03)',
            border: '1px solid rgba(255,255,255,0.08)',
            boxShadow: '0 1px 0 rgba(255,255,255,0.06) inset, 0 24px 64px rgba(0,0,0,0.5)',
          }}
        >
          {/* Top accent */}
          <div
            className="absolute inset-x-0 top-0 h-px"
            style={{ background: 'linear-gradient(90deg, transparent, rgba(99,102,241,0.8), rgba(139,92,246,0.8), transparent)' }}
          />

          {/* Logo + title */}
          <div className="flex flex-col items-center mb-8">
            <div
              className="w-16 h-16 rounded-2xl flex items-center justify-center mb-4 text-3xl"
              style={{
                background: 'linear-gradient(135deg, rgba(99,102,241,0.3), rgba(139,92,246,0.25))',
                border: '1px solid rgba(99,102,241,0.3)',
                boxShadow: '0 8px 32px rgba(99,102,241,0.25)',
              }}
            >
              🎯
            </div>
            <h1
              className="text-2xl font-black text-white leading-tight text-center"
              style={{ letterSpacing: '-0.02em' }}
            >
              LGS Rota
            </h1>
            <p className="text-sm mt-1.5 text-center" style={{ color: 'rgba(255,255,255,0.4)' }}>
              Test erişimi — şifrenizi girin
            </p>
          </div>

          {/* Input */}
          <div className="mb-4">
            <input
              type="password"
              value={input}
              onChange={(e) => { setInput(e.target.value); setError(false) }}
              placeholder="Erişim şifresi"
              autoFocus
              className="w-full rounded-xl px-4 py-3.5 text-sm font-medium outline-none transition-all"
              style={{
                background: 'rgba(255,255,255,0.05)',
                border: `1px solid ${error ? 'rgba(239,68,68,0.5)' : 'rgba(255,255,255,0.1)'}`,
                color: 'white',
                caretColor: '#818cf8',
              }}
            />
            <AnimatePresence>
              {error && (
                <motion.p
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="text-xs mt-2 text-center"
                  style={{ color: '#f87171' }}
                >
                  Yanlış şifre, tekrar deneyin
                </motion.p>
              )}
            </AnimatePresence>
          </div>

          {/* Submit */}
          <button
            type="submit"
            className="w-full h-12 rounded-xl font-bold text-sm text-white transition-all hover:brightness-110 active:scale-[0.98]"
            style={{
              background: 'linear-gradient(135deg, #4f46e5, #7c3aed)',
              boxShadow: '0 4px 20px rgba(99,102,241,0.4), 0 1px 0 rgba(255,255,255,0.15) inset',
            }}
          >
            Giriş Yap
          </button>
        </motion.form>

        <p className="text-center text-xs mt-5" style={{ color: 'rgba(255,255,255,0.2)' }}>
          LGS Rota · Test Ortamı
        </p>
      </motion.div>
    </div>
  )
}
