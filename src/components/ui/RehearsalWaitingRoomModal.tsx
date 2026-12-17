import { useEffect, useState } from 'react'
import { Wind, X, CheckCircle2, Clock, Play, Square } from 'lucide-react'
import { getRehearsalWindowState } from '@engines/exam/WeeklyRehearsalService'

const BREATH_PHASES = [
  { label: 'Derin Nefes Al', scale: 'scale-110' },
  { label: 'Nefesi Tut', scale: 'scale-110' },
  { label: 'Yavaşça Ver', scale: 'scale-90' },
  { label: 'Bekle', scale: 'scale-90' },
]

export function RehearsalWaitingRoomModal({
  open,
  onClose,
  onAutoStart,
}: {
  open: boolean
  onClose: () => void
  onAutoStart: (lateSeconds: number) => void
}) {
  const [secondsToStart, setSecondsToStart] = useState(() => getRehearsalWindowState().secondsToStart)
  const [breathing, setBreathing] = useState(true)
  const [phaseIdx, setPhaseIdx] = useState(0)
  const [secLeft, setSecLeft] = useState(4)

  useEffect(() => {
    if (!open) return
    const id = setInterval(() => {
      const state = getRehearsalWindowState()
      setSecondsToStart(state.secondsToStart)
      if (state.phase === 'live_open') {
        onAutoStart(state.secondsLate)
      }
    }, 1000)
    return () => clearInterval(id)
  }, [open, onAutoStart])

  useEffect(() => {
    if (!open || !breathing) return
    const id = setInterval(() => {
      setSecLeft((prev) => {
        if (prev <= 1) {
          setPhaseIdx((p) => (p + 1) % BREATH_PHASES.length)
          return 4
        }
        return prev - 1
      })
    }, 1000)
    return () => clearInterval(id)
  }, [open, breathing])

  if (!open) return null

  const mm = String(Math.floor(secondsToStart / 60)).padStart(2, '0')
  const ss = String(secondsToStart % 60).padStart(2, '0')
  const currentPhase = BREATH_PHASES[phaseIdx]

  return (
    <div className="fixed inset-0 z-[1055] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-default)] p-5 shadow-2xl">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Clock size={16} className="text-indigo-500" />
            <h3 className="text-base font-black text-[var(--text-primary)]">
              09:15 Sınav Bekleme Salonu
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-xl flex items-center justify-center hover:bg-[var(--bg-subtle)]"
          >
            <X size={16} />
          </button>
        </div>

        <div className="rounded-2xl bg-indigo-500/10 border border-indigo-500/25 p-4 text-center mb-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-300">
            09:30 Otomatik Başlangıca Kalan (İstanbul Saati)
          </p>
          <p className="text-4xl font-black text-indigo-600 dark:text-indigo-400 tabular-nums mt-1">
            {mm}:{ss}
          </p>
          <p className="text-[11px] text-[var(--text-muted)] mt-1">
            Saat 09:30:00 olduğunda sınav otomatik başlayacaktır.
          </p>
        </div>

        {/* Stres Yönetimi: 4-4-4-4 Nefes */}
        <div className="rounded-2xl bg-sky-500/10 border border-sky-500/20 p-4 text-center mb-4">
          <p className="text-xs font-bold text-sky-600 dark:text-sky-300 mb-2 flex items-center justify-center gap-1.5">
            <Wind size={13} />
            Sınav Öncesi Stres Yönetimi (4-4-4-4 Nefes)
          </p>
          <div className="flex justify-center my-2">
            <div
              className={`w-24 h-24 rounded-full bg-sky-500/20 border-2 border-sky-500 flex flex-col items-center justify-center transition-transform duration-1000 ${
                breathing ? currentPhase.scale : 'scale-100'
              }`}
            >
              <span className="text-xl font-black text-sky-600 dark:text-sky-300 tabular-nums">
                {breathing ? secLeft : '4s'}
              </span>
              <span className="text-[10px] font-bold text-[var(--text-primary)] px-1">
                {breathing ? currentPhase.label : 'Hazır'}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setBreathing((b) => !b)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-[11px] font-bold"
          >
            {breathing ? <Square size={11} fill="white" /> : <Play size={11} fill="white" />}
            {breathing ? 'Nefesi Duraklat' : 'Nefes Egzersizini Başlat'}
          </button>
        </div>

        <div className="space-y-1.5 text-xs text-[var(--text-secondary)]">
          <div className="flex items-start gap-2">
            <CheckCircle2 size={14} className="text-emerald-500 shrink-0 mt-0.5" />
            <span>Bu hafta tüm Türkiye&apos;de aynı 90 soru otomatik seçildi.</span>
          </div>
          <div className="flex items-start gap-2">
            <CheckCircle2 size={14} className="text-emerald-500 shrink-0 mt-0.5" />
            <span>Sınav bitiminde katılımcılar arası gerçek sıranı ve ders ortalamalarını göreceksin.</span>
          </div>
        </div>
      </div>
    </div>
  )
}
