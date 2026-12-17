import { useEffect, useState } from 'react'
import { Sun } from 'lucide-react'
import { LabChallengeCard, LabHintBox } from './LabWidgets'

type SeasonDateId = 'jun21' | 'sep23' | 'dec21' | 'mar21'

const SEASON_DATES: Record<
  SeasonDateId,
  {
    label: string
    title: string
    kykSeason: string
    gykSeason: string
    perpTarget: string
    kykDayHours: number
    kykShadowPct: number
    sunSide: 'left' | 'right' | 'center'
  }
> = {
  jun21: {
    label: '21 Haziran',
    title: 'Yaz Gündönümü (KYK)',
    kykSeason: 'Yaz (En uzun gündüz)',
    gykSeason: 'Kış (En uzun gece)',
    perpTarget: 'Yengeç Dönencesi (KYK)',
    kykDayHours: 15,
    kykShadowPct: 20,
    sunSide: 'right',
  },
  sep23: {
    label: '23 Eylül',
    title: 'Sonbahar Ekinoksu (KYK)',
    kykSeason: 'Sonbahar (12s / 12s)',
    gykSeason: 'İlkbahar (12s / 12s)',
    perpTarget: 'Ekvator (Tüm dünyada eşit)',
    kykDayHours: 12,
    kykShadowPct: 55,
    sunSide: 'center',
  },
  dec21: {
    label: '21 Aralık',
    title: 'Kış Gündönümü (KYK)',
    kykSeason: 'Kış (En uzun gece)',
    gykSeason: 'Yaz (En uzun gündüz)',
    perpTarget: 'Oğlak Dönencesi (GYK)',
    kykDayHours: 9,
    kykShadowPct: 90,
    sunSide: 'left',
  },
  mar21: {
    label: '21 Mart',
    title: 'İlkbahar Ekinoksu (KYK)',
    kykSeason: 'İlkbahar (12s / 12s)',
    gykSeason: 'Sonbahar (12s / 12s)',
    perpTarget: 'Ekvator (Tüm dünyada eşit)',
    kykDayHours: 12,
    kykShadowPct: 55,
    sunSide: 'center',
  },
}

const SEASON_CHALLENGES = [
  {
    id: 'sea-jun21',
    prompt: 'Türkiye’de (KYK) öğle vakti gölge boyunun en kısa olduğu tarihi seç.',
    check: (d: SeasonDateId) => d === 'jun21',
  },
  {
    id: 'sea-dec21',
    prompt: 'Güneş ışınlarının Oğlak Dönencesi’ne dik düştüğü tarihi seç.',
    check: (d: SeasonDateId) => d === 'dec21',
  },
  {
    id: 'sea-eq',
    prompt: 'Dünyanın her yerinde gece-gündüz eşitliğinin yaşandığı ve KYK’da İlkbaharın başladığı tarihi seç.',
    check: (d: SeasonDateId) => d === 'mar21',
  },
]

export function SeasonsLab({ onSolve }: { onSolve?: (id: string) => void }) {
  const [dateId, setDateId] = useState<SeasonDateId>('jun21')
  const [challengeIdx, setChallengeIdx] = useState(0)

  const info = SEASON_DATES[dateId]
  const currentChallenge = SEASON_CHALLENGES[challengeIdx]
  const solved = currentChallenge.check(dateId)

  useEffect(() => {
    if (solved) onSolve?.(currentChallenge.id)
  }, [solved, currentChallenge.id, onSolve])

  const sunX = info.sunSide === 'left' ? 42 : info.sunSide === 'right' ? 238 : 140
  const earthX = info.sunSide === 'left' ? 195 : info.sunSide === 'right' ? 85 : 140
  const earthY = info.sunSide === 'center' ? 92 : 66
  const sunY = info.sunSide === 'center' ? 26 : 66

  return (
    <div className="space-y-3">
      {/* Date Selector */}
      <div className="grid grid-cols-4 gap-1.5">
        {(Object.keys(SEASON_DATES) as SeasonDateId[]).map((id) => (
          <button
            key={id}
            type="button"
            onClick={() => setDateId(id)}
            className={`py-2 px-1.5 rounded-xl text-[11px] font-bold border transition-colors ${
              dateId === id
                ? 'bg-amber-500/18 border-amber-500 text-amber-600 dark:text-amber-300'
                : 'bg-[var(--bg-subtle)] border-[var(--border-default)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            {SEASON_DATES[id].label}
          </button>
        ))}
      </div>

      {/* Sun + Tilted Earth Diagram */}
      <div className="rounded-2xl bg-slate-950/95 border border-slate-800 p-3 text-white">
        <svg viewBox="0 0 280 132" className="w-full h-32">
          {/* Sun */}
          <circle cx={sunX} cy={sunY} r="18" fill="#facc15" />
          <circle cx={sunX} cy={sunY} r="24" fill="#facc15" fillOpacity="0.2" />

          {/* Sun Rays */}
          {info.sunSide === 'center' ? (
            <>
              <line x1={sunX - 10} y1={sunY + 22} x2={earthX - 10} y2={earthY - 26} stroke="#fde047" strokeWidth="1.4" strokeDasharray="3 2" />
              <line x1={sunX} y1={sunY + 22} x2={earthX} y2={earthY - 26} stroke="#fde047" strokeWidth="1.8" strokeDasharray="3 2" />
              <line x1={sunX + 10} y1={sunY + 22} x2={earthX + 10} y2={earthY - 26} stroke="#fde047" strokeWidth="1.4" strokeDasharray="3 2" />
            </>
          ) : (
            <>
              <line x1={sunX + (info.sunSide === 'left' ? 24 : -24)} y1={sunY - 12} x2={earthX + (info.sunSide === 'left' ? -24 : 24)} y2={earthY - 12} stroke="#fde047" strokeWidth="1.5" strokeDasharray="3 2" />
              <line x1={sunX + (info.sunSide === 'left' ? 24 : -24)} y1={sunY} x2={earthX + (info.sunSide === 'left' ? -24 : 24)} y2={earthY} stroke="#fde047" strokeWidth="2" strokeDasharray="3 2" />
              <line x1={sunX + (info.sunSide === 'left' ? 24 : -24)} y1={sunY + 12} x2={earthX + (info.sunSide === 'left' ? -24 : 24)} y2={earthY + 12} stroke="#fde047" strokeWidth="1.5" strokeDasharray="3 2" />
            </>
          )}

          {/* Tilted Earth (23.5 deg) */}
          <g transform={`translate(${earthX}, ${earthY}) rotate(23.5)`}>
            {/* Axis */}
            <line x1="0" y1="-34" x2="0" y2="34" stroke="#94a3b8" strokeWidth="1.2" strokeDasharray="2 2" />
            <circle cx="0" cy="0" r="24" fill="#2563eb" stroke="#60a5fa" strokeWidth="1.5" />
            {/* Equator */}
            <line x1="-24" y1="0" x2="24" y2="0" stroke="#f8fafc" strokeWidth="1.2" />
            {/* Tropics */}
            <line x1="-21" y1="-10" x2="21" y2="-10" stroke="#fde047" strokeWidth="0.9" strokeDasharray="2 2" />
            <line x1="-21" y1="10" x2="21" y2="10" stroke="#fde047" strokeWidth="0.9" strokeDasharray="2 2" />
            <text x="0" y="-13" textAnchor="middle" fontSize="6" fill="#ffffff" fontWeight="bold">
              KYK
            </text>
            <text x="0" y="18" textAnchor="middle" fontSize="6" fill="#ffffff" fontWeight="bold">
              GYK
            </text>
          </g>
        </svg>

        <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-800">
          <span className="inline-flex items-center gap-1.5 font-bold text-amber-400">
            <Sun size={14} />
            {info.title}
          </span>
          <span className="text-[11px] text-slate-300">Dik: {info.perpTarget}</span>
        </div>
      </div>

      {/* Hemisphere Stats */}
      <div className="grid grid-cols-2 gap-2.5 text-xs">
        <div className="rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-default)] p-2.5">
          <p className="text-[10px] font-bold uppercase text-[var(--text-muted)]">Kuzey Yarım Küre (Türkiye)</p>
          <p className="font-black text-[var(--text-primary)] mt-0.5">{info.kykSeason}</p>
          <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold mt-0.5">
            {info.kykDayHours} saat gündüz · {24 - info.kykDayHours} saat gece
          </p>
        </div>
        <div className="rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-default)] p-2.5">
          <p className="text-[10px] font-bold uppercase text-[var(--text-muted)]">Güney Yarım Küre</p>
          <p className="font-black text-[var(--text-primary)] mt-0.5">{info.gykSeason}</p>
          <p className="text-[11px] text-indigo-600 dark:text-indigo-400 font-semibold mt-0.5">
            {24 - info.kykDayHours} saat gündüz · {info.kykDayHours} saat gece
          </p>
        </div>
      </div>

      {/* Shadow Length Meter */}
      <div className="rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-default)] p-2.5 space-y-1">
        <div className="flex justify-between text-[11px] font-bold">
          <span>KYK Öğle Vakti Gölge Boyu</span>
          <span>%{info.kykShadowPct}</span>
        </div>
        <div className="h-2 rounded-full bg-slate-300 dark:bg-slate-700 overflow-hidden">
          <div
            className="h-full bg-amber-500 transition-all duration-300"
            style={{ width: `${info.kykShadowPct}%` }}
          />
        </div>
      </div>

      <LabChallengeCard
        challenge={{
          id: currentChallenge.id,
          prompt: currentChallenge.prompt,
          solved,
        }}
        onNext={() => setChallengeIdx((i) => (i + 1) % SEASON_CHALLENGES.length)}
      />

      <LabHintBox text="LGS İpucu: Mevsimlerin temel sebebi Dünya'nın Güneş'e olan uzaklığı değil, 23°27' eksen eğikliği ve Dünya'nın Güneş etrafında dolanmasıdır. Işınlar ne kadar dik gelirse gölge boyu o kadar kısa olur." />
    </div>
  )
}
