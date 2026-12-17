import { useEffect, useState } from 'react'
import { CalendarClock, Radio, Play, Lock, DoorOpen } from 'lucide-react'
import { getRehearsalWindowState } from '@engines/exam/WeeklyRehearsalService'

export function LiveRehearsalCard({
  onEnterWaitingRoom,
  onStartLiveRehearsal,
  disabled,
}: {
  onEnterWaitingRoom: () => void
  onStartLiveRehearsal: (lateSeconds: number, weekKey: string) => void
  disabled?: boolean
}) {
  const [winState, setWinState] = useState(() => getRehearsalWindowState())

  useEffect(() => {
    const id = setInterval(() => setWinState(getRehearsalWindowState()), 1000)
    return () => clearInterval(id)
  }, [])

  const { phase, weekKey, secondsToWaitingRoom, secondsToStart, secondsLate } = winState

  const formatCountdown = (totalSec: number) => {
    const d = Math.floor(totalSec / 86400)
    const h = Math.floor((totalSec % 86400) / 3600)
    const m = Math.floor((totalSec % 3600) / 60)
    const s = totalSec % 60
    if (d > 0) return `${d}g ${h}sa ${m}dk`
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  }

  return (
    <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 shadow-[var(--shadow-sm)]">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 mb-1">
            {phase === 'waiting_room' && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 text-[10px] font-black">
                <DoorOpen size={10} />
                09:15 BEKLEME SALONU AÇIK
              </span>
            )}
            {phase === 'live_open' && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-600 dark:text-rose-400 text-[10px] font-black">
                <Radio size={10} className="animate-pulse" />
                CANLI PROVA AKTİF
              </span>
            )}
            {phase === 'late_locked' && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-500/15 text-slate-600 dark:text-slate-300 text-[10px] font-black">
                <Lock size={10} />
                GEÇ KALMA KİLİDİ (09:40 GEÇTİ)
              </span>
            )}
            {phase === 'before_window' && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-indigo-500/12 text-indigo-600 dark:text-indigo-400 text-[10px] font-bold">
                <CalendarClock size={10} />
                Pazar 09:30 TR Geneli Canlı Prova
              </span>
            )}
          </div>

          <p className="text-sm font-black text-[var(--text-primary)]">
            Haftalık Otomatik LGS Provası ({weekKey})
          </p>

          <p className="text-xs text-[var(--text-muted)] mt-0.5 leading-relaxed">
            {phase === 'waiting_room' &&
              `09:30 otomatik başlangıca ${formatCountdown(secondsToStart)} kaldı. Stres yönetimi salonuna girip bekle!`}
            {phase === 'live_open' &&
              `Sınav 09:30'da başladı (${Math.floor(secondsLate / 60)} dk geçti, süre düşülür). 09:40'ta kapı kapanır!`}
            {phase === 'late_locked' &&
              'Bu haftaki 09:30 canlı provasına geç kaldın; gerçek sınav kuralı gereği giriş kapandı. Aşağıdan serbest deneme çözebilirsin.'}
            {phase === 'before_window' &&
              `09:15 Bekleme Salonu açılışına ${formatCountdown(secondsToWaitingRoom)} (İstanbul saati). Her hafta otomatik yeni 90 soru seçilir; 09:40 sonrası geç giriş kapanır.`}
          </p>
        </div>

        {phase === 'waiting_room' && (
          <button
            type="button"
            onClick={onEnterWaitingRoom}
            disabled={disabled}
            className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-white text-xs font-bold shrink-0 disabled:opacity-40 transition-colors"
          >
            <DoorOpen size={13} />
            Salona Gir
          </button>
        )}

        {phase === 'live_open' && (
          <button
            type="button"
            onClick={() => onStartLiveRehearsal(secondsLate, weekKey)}
            disabled={disabled}
            className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold shrink-0 disabled:opacity-40 transition-colors"
          >
            <Play size={12} fill="white" />
            Canlı Gir
          </button>
        )}
      </div>
    </div>
  )
}
