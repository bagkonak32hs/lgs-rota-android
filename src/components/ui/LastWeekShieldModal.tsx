import { useEffect, useState } from 'react'
import { HeartHandshake, Wind, X, CheckCircle2, Play, Square } from 'lucide-react'

const PHASES = [
  { label: 'Derin Nefes Al', seconds: 4, scale: 'scale-110' },
  { label: 'Nefesi Tut', seconds: 4, scale: 'scale-110' },
  { label: 'Yavaşça Ver', seconds: 4, scale: 'scale-90' },
  { label: 'Bekle', seconds: 4, scale: 'scale-90' },
]

const CHECKLIST = [
  'Son 7 günde yeni ağır konu yerine yüksek getirili tekrarlara odaklan.',
  'Formül ve kavramları Tekrar Kartları ile günde 10 dakika gözden geçir.',
  'Sınav sabahı 09:30 temposu için uyku saatini sabitle.',
  'Sınavda takıldığın soruda turlama tekniğini kullan; moralini koru.',
]

export function LastWeekShieldModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [breathing, setBreathing] = useState(false)
  const [phaseIdx, setPhaseIdx] = useState(0)
  const [secLeft, setSecLeft] = useState(4)

  useEffect(() => {
    if (!open || !breathing) return
    const id = setInterval(() => {
      setSecLeft((prev) => {
        if (prev <= 1) {
          setPhaseIdx((p) => (p + 1) % PHASES.length)
          return 4
        }
        return prev - 1
      })
    }, 1000)
    return () => clearInterval(id)
  }, [open, breathing])

  if (!open) return null

  const currentPhase = PHASES[phaseIdx]

  return (
    <div
      className="fixed inset-0 z-[1055] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-default)] p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <HeartHandshake size={18} className="text-sky-500" />
            <h3 className="text-base font-black text-[var(--text-primary)]">
              Sınav Kaygısı &amp; Son 7 Gün Kalkanı
            </h3>
          </div>
          <button
            onClick={() => {
              setBreathing(false)
              onClose()
            }}
            className="w-8 h-8 rounded-xl flex items-center justify-center hover:bg-[var(--bg-subtle)]"
          >
            <X size={16} />
          </button>
        </div>

        {/* Box Breathing */}
        <div className="rounded-2xl bg-sky-500/10 border border-sky-500/20 p-4 text-center mb-4">
          <p className="text-xs font-bold text-sky-600 dark:text-sky-300 mb-3 flex items-center justify-center gap-1.5">
            <Wind size={13} />
            4-4-4-4 Odak &amp; Sakinleşme Nefesi
          </p>
          <div className="flex justify-center my-3">
            <div
              className={`w-28 h-28 rounded-full bg-sky-500/20 border-2 border-sky-500 flex flex-col items-center justify-center transition-transform duration-1000 ${
                breathing ? currentPhase.scale : 'scale-100'
              }`}
            >
              <span className="text-2xl font-black text-sky-600 dark:text-sky-300 tabular-nums">
                {breathing ? secLeft : '4s'}
              </span>
              <span className="text-[11px] font-bold text-[var(--text-primary)] px-2">
                {breathing ? currentPhase.label : 'Hazır'}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setPhaseIdx(0)
              setSecLeft(4)
              setBreathing((b) => !b)
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold"
          >
            {breathing ? <Square size={12} fill="white" /> : <Play size={12} fill="white" />}
            {breathing ? 'Durdur' : 'Nefes Egzersizini Başlat'}
          </button>
        </div>

        {/* Checklist */}
        <div className="space-y-2">
          <p className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider">
            Son Hafta Altın Kurallar
          </p>
          {CHECKLIST.map((item) => (
            <div key={item} className="flex items-start gap-2 text-xs text-[var(--text-secondary)]">
              <CheckCircle2 size={14} className="text-emerald-500 shrink-0 mt-0.5" />
              <span>{item}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
