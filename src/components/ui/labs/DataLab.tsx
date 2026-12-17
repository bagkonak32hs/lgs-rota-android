import { useEffect, useState } from 'react'
import { LabChallengeCard, LabHintBox, LabPresetBar } from './LabWidgets'

const CATEGORIES = [
  { key: 'mat', label: 'Matematik', color: '#10b981' },
  { key: 'fen', label: 'Fen', color: '#6366f1' },
  { key: 'tur', label: 'Türkçe', color: '#f59e0b' },
  { key: 'sos', label: 'Sosyal', color: '#ec4899' },
] as const

type Values = Record<(typeof CATEGORIES)[number]['key'], number>

const DATA_CHALLENGES = [
  {
    id: 'data-120',
    prompt: 'Matematik diliminin merkez açısını tam 120° (toplamın 1/3’ü) yap.',
    check: (v: Values) => {
      const total = v.mat + v.fen + v.tur + v.sos
      return total > 0 && Math.abs((v.mat / total) * 360 - 120) < 0.01
    },
  },
  {
    id: 'data-90all',
    prompt: 'Tüm dersleri eşit (her biri 90° merkez açılı) hale getir.',
    check: (v: Values) => v.mat === v.fen && v.fen === v.tur && v.tur === v.sos,
  },
  {
    id: 'data-180',
    prompt: 'Matematik dilimini yarım daire (180° = %50) yap.',
    check: (v: Values) => {
      const total = v.mat + v.fen + v.tur + v.sos
      return total > 0 && Math.abs((v.mat / total) * 360 - 180) < 0.01
    },
  },
]

export function DataLab({ onSolve }: { onSolve?: (id: string) => void }) {
  const [values, setValues] = useState<Values>({ mat: 30, fen: 25, tur: 25, sos: 10 })
  const [challengeIdx, setChallengeIdx] = useState(0)

  const total = values.mat + values.fen + values.tur + values.sos
  const maxVal = Math.max(values.mat, values.fen, values.tur, values.sos, 1)

  const currentChallenge = DATA_CHALLENGES[challengeIdx]
  const solved = currentChallenge.check(values)

  useEffect(() => {
    if (solved) onSolve?.(currentChallenge.id)
  }, [solved, currentChallenge.id, onSolve])

  // Build SVG donut segments using strokeDasharray on circle of r=36 (C ≈ 226.195)
  const r = 36
  const circ = 2 * Math.PI * r
  let accPct = 0
  const segments = CATEGORIES.map((cat) => {
    const val = values[cat.key]
    const pct = total > 0 ? val / total : 0.25
    const deg = pct * 360
    const len = pct * circ
    const offset = -accPct * circ
    accPct += pct
    return { ...cat, val, pct, deg, len, offset }
  })

  return (
    <div className="space-y-3">
      <LabPresetBar
        presets={[
          {
            label: 'Eşit (90°)',
            onClick: () => setValues({ mat: 20, fen: 20, tur: 20, sos: 20 }),
          },
          {
            label: 'Mat 120°',
            onClick: () => setValues({ mat: 30, fen: 25, tur: 25, sos: 10 }),
          },
          {
            label: 'Yarım Daire (180°)',
            onClick: () => setValues({ mat: 45, fen: 15, tur: 15, sos: 15 }),
          },
        ]}
        onReset={() => setValues({ mat: 30, fen: 25, tur: 25, sos: 10 })}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-2xl bg-[var(--bg-subtle)] border border-[var(--border-default)] p-3 items-center">
        {/* Pie / Donut Chart */}
        <div className="flex flex-col items-center">
          <svg viewBox="0 0 110 110" className="w-32 h-32 -rotate-90">
            {segments.map((seg) => (
              <circle
                key={seg.key}
                cx="55"
                cy="55"
                r={r}
                fill="none"
                stroke={seg.color}
                strokeWidth="22"
                strokeDasharray={`${seg.len} ${circ}`}
                strokeDashoffset={seg.offset}
                className="transition-all duration-200"
              />
            ))}
          </svg>
          <p className="text-[11px] font-bold text-[var(--text-muted)] -mt-1">
            Toplam Veri: <strong className="text-[var(--text-primary)]">{total}</strong> (360°)
          </p>
        </div>

        {/* Bar Chart + Angles */}
        <div className="space-y-2">
          {segments.map((seg) => (
            <div key={seg.key} className="space-y-0.5">
              <div className="flex justify-between text-[11px] font-bold">
                <span className="flex items-center gap-1.5">
                  <span
                    className="w-2.5 h-2.5 rounded-full inline-block"
                    style={{ backgroundColor: seg.color }}
                  />
                  {seg.label} ({seg.val})
                </span>
                <span className="tabular-nums text-[var(--text-primary)]">
                  {seg.deg.toFixed(0)}° · %{(seg.pct * 100).toFixed(0)}
                </span>
              </div>
              <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-200"
                  style={{
                    width: `${(seg.val / maxVal) * 100}%`,
                    backgroundColor: seg.color,
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Sliders */}
      <div className="grid grid-cols-2 gap-x-3 gap-y-2 text-xs">
        {CATEGORIES.map((cat) => (
          <div key={cat.key}>
            <div className="flex justify-between font-semibold mb-0.5">
              <span>{cat.label}</span>
              <span className="tabular-nums">{values[cat.key]}</span>
            </div>
            <input
              type="range"
              min={5}
              max={60}
              step={5}
              value={values[cat.key]}
              onChange={(e) =>
                setValues((prev) => ({ ...prev, [cat.key]: Number(e.target.value) }))
              }
              className="w-full accent-emerald-600"
            />
          </div>
        ))}
      </div>

      <LabChallengeCard
        challenge={{
          id: currentChallenge.id,
          prompt: currentChallenge.prompt,
          solved,
        }}
        onNext={() => setChallengeIdx((i) => (i + 1) % DATA_CHALLENGES.length)}
      />

      <LabHintBox text="LGS İpucu: Daire grafiğinde bir dilimin merkez açısı (Parça / Bütün) × 360° formülüyle bulunur. Toplam 90 ise her 1 birim 360/90 = 4° açıya karşılık gelir." />
    </div>
  )
}
