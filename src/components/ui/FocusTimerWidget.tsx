import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Play, Pause, RotateCcw, Timer, X, Headphones } from 'lucide-react'
import { useStudentStore } from '@app/stores/studentStore'
import { supabase as _supabase } from '@storage/supabase/client'
import { startAmbientFocusSound, stopAmbientFocusSound } from '@engines/audio/FocusAudioService'
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const sb = _supabase as any

interface FocusTimerWidgetProps {
  open: boolean
  onClose: () => void
}

const WORK_SEC = 25 * 60
const BREAK_SEC = 5 * 60

export function FocusTimerWidget({ open, onClose }: FocusTimerWidgetProps) {
  const profile = useStudentStore((s) => s.profile)
  const [phase, setPhase] = useState<'work' | 'break'>('work')
  const [secondsLeft, setSecondsLeft] = useState(WORK_SEC)
  const [running, setRunning] = useState(false)
  const [loggedMinutes, setLoggedMinutes] = useState(0)
  const [ambientOn, setAmbientOn] = useState(false)

  useEffect(() => {
    return () => stopAmbientFocusSound()
  }, [])

  useEffect(() => {
    if (!running) return
    const id = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false)
          if (phase === 'work') {
            recordFocusSeconds(WORK_SEC)
            setPhase('break')
            return BREAK_SEC
          }
          setPhase('work')
          return WORK_SEC
        }
        return prev - 1
      })
    }, 1000)
    return () => clearInterval(id)
  }, [running, phase])

  async function recordFocusSeconds(sec: number) {
    if (!profile || sec < 30) return
    const mins = Math.round(sec / 60)
    setLoggedMinutes((m) => m + mins)
    try {
      const { data } = await sb.from('students').select('settings').eq('id', profile.id).single()
      const settings = (data?.settings ?? {}) as Record<string, unknown>
      const stats = settings.stats as Record<string, unknown> | undefined
      if (stats) {
        const nextTotal = ((stats.totalStudySeconds as number) ?? 0) + sec
        await sb.from('students').update({
          settings: { ...settings, stats: { ...stats, totalStudySeconds: nextTotal, updatedAt: Date.now() } },
        }).eq('id', profile.id)
      }
    } catch { /* ignore */ }
  }

  if (!open) return null

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0')
  const ss = String(secondsLeft % 60).padStart(2, '0')

  return createPortal(
    <div className="fixed bottom-20 lg:bottom-6 right-4 sm:right-6 z-[1055] w-72 max-w-[calc(100vw-2rem)] rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-default)] shadow-[var(--shadow-xl)] p-4">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Timer size={15} className="text-[var(--color-primary-500)]" />
          <span className="text-xs font-black text-[var(--text-primary)]">
            Odak Modu · {phase === 'work' ? 'Çalışma (25 dk)' : 'Mola (5 dk)'}
          </span>
        </div>
        <button
          onClick={onClose}
          aria-label="Odak zamanlayıcısını kapat"
          className="w-6 h-6 rounded-lg flex items-center justify-center text-[var(--text-faint)] hover:bg-[var(--bg-subtle)]"
        >
          <X size={14} />
        </button>
      </div>

      <div
        className="text-4xl font-black text-center py-3 rounded-xl bg-[var(--bg-subtle)] text-[var(--text-primary)] tabular-nums"
        style={{ fontFamily: 'var(--font-display)' }}
      >
        {mm}:{ss}
      </div>

      <div className="flex items-center gap-2 mt-3">
        <button
          onClick={() => setRunning((r) => !r)}
          className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl bg-[var(--color-primary-600)] text-white text-xs font-bold hover:bg-[var(--color-primary-700)] transition-colors"
        >
          {running ? <Pause size={13} /> : <Play size={13} />}
          {running ? 'Duraklat' : 'Başlat'}
        </button>
        <button
          onClick={() => {
            if (ambientOn) {
              stopAmbientFocusSound()
              setAmbientOn(false)
            } else {
              const ok = startAmbientFocusSound('rain')
              if (ok) setAmbientOn(true)
            }
          }}
          aria-label="Ortam odak sesi"
          title={ambientOn ? 'Odak sesini kapat' : 'Yağmur / Odak sesini aç'}
          className={`w-9 h-9 rounded-xl flex items-center justify-center border transition-colors ${
            ambientOn
              ? 'border-indigo-500 bg-indigo-500/15 text-indigo-500'
              : 'border-[var(--border-default)] text-[var(--text-muted)] hover:bg-[var(--bg-subtle)]'
          }`}
        >
          <Headphones size={13} />
        </button>
        <button
          onClick={() => {
            setRunning(false)
            const elapsed = (phase === 'work' ? WORK_SEC : BREAK_SEC) - secondsLeft
            if (phase === 'work' && elapsed >= 60) recordFocusSeconds(elapsed)
            setSecondsLeft(phase === 'work' ? WORK_SEC : BREAK_SEC)
          }}
          aria-label="Zamanlayıcıyı sıfırla"
          className="w-9 h-9 rounded-xl flex items-center justify-center border border-[var(--border-default)] text-[var(--text-muted)] hover:bg-[var(--bg-subtle)]"
        >
          <RotateCcw size={13} />
        </button>
      </div>

      {loggedMinutes > 0 && (
        <p className="text-[10px] text-emerald-500 font-semibold text-center mt-2">
          +{loggedMinutes} dk çalışma süresi kaydedildi
        </p>
      )}
    </div>,
    document.body
  )
}
