import { useEffect, useState } from 'react'
import { LabChallengeCard, LabHintBox, LabPresetBar } from './LabWidgets'

const LIQUIDS = [
  { id: 'oil', label: 'Zeytinyağı (0.8)', density: 0.8, color: '#eab308' },
  { id: 'water', label: 'Saf Su (1.0)', density: 1.0, color: '#0ea5e9' },
  { id: 'brine', label: 'Tuzlu Su (1.5)', density: 1.5, color: '#6366f1' },
] as const

const PRESSURE_CHALLENGES = [
  {
    id: 'pres-max',
    prompt: 'Taban sıvı basıncını maksimuma (150 birim) çıkar.',
    check: (h: number, d: number) => h === 100 && d === 1.5,
  },
  {
    id: 'pres-equal',
    prompt: 'Saf su (1.0) kullanarak 60 cm yükseklikte 60 birim basınç elde et.',
    check: (h: number, d: number) => h === 60 && d === 1.0,
  },
  {
    id: 'pres-oil',
    prompt: 'Zeytinyağı (0.8) ile 80 cm yükseklikte basıncı gözlemle.',
    check: (h: number, d: number) => h === 80 && d === 0.8,
  },
]

export function PressureLab({ onSolve }: { onSolve?: (id: string) => void }) {
  const [heightCm, setHeightCm] = useState(80) // 20..100
  const [liquidId, setLiquidId] = useState<(typeof LIQUIDS)[number]['id']>('water')
  const [challengeIdx, setChallengeIdx] = useState(0)

  const liquid = LIQUIDS.find((l) => l.id === liquidId) ?? LIQUIDS[1]
  const bottomPressure = Math.round(heightCm * liquid.density)

  const currentChallenge = PRESSURE_CHALLENGES[challengeIdx]
  const solved = currentChallenge.check(heightCm, liquid.density)

  useEffect(() => {
    if (solved) onSolve?.(currentChallenge.id)
  }, [solved, currentChallenge.id, onSolve])

  // Tank coordinates: x=35..115, y=20..120 (100px = 100cm)
  const tankBottomY = 120
  const liquidTopY = tankBottomY - heightCm
  const holesCmFromBottom = [70, 45, 20]

  return (
    <div className="space-y-3">
      <LabPresetBar
        presets={[
          {
            label: 'Derinlik Etkisi',
            onClick: () => {
              setLiquidId('water')
              setHeightCm(100)
            },
          },
          {
            label: 'Yoğunluk Etkisi',
            onClick: () => {
              setLiquidId('brine')
              setHeightCm(80)
            },
          },
          {
            label: 'Az Basınç',
            onClick: () => {
              setLiquidId('oil')
              setHeightCm(35)
            },
          },
        ]}
        onReset={() => {
          setHeightCm(80)
          setLiquidId('water')
        }}
      />

      <div className="rounded-2xl bg-[var(--bg-subtle)] border border-[var(--border-default)] p-3">
        <svg viewBox="0 0 280 140" className="w-full h-36">
          {/* Ground */}
          <line x1="20" y1="122" x2="265" y2="122" stroke="#64748b" strokeWidth="2" />

          {/* Liquid fill */}
          <rect
            x="37"
            y={liquidTopY}
            width="76"
            height={heightCm}
            fill={liquid.color}
            fillOpacity="0.35"
            className="transition-all duration-200"
          />
          <line
            x1="37"
            y1={liquidTopY}
            x2="113"
            y2={liquidTopY}
            stroke={liquid.color}
            strokeWidth="2.5"
          />

          {/* Tank Walls */}
          <polyline
            points="36,16 36,121 114,121 114,16"
            fill="none"
            stroke="#475569"
            strokeWidth="2.5"
          />

          {/* Height label */}
          <text x="20" y={liquidTopY + 4} fontSize="8" fontWeight="bold" fill="#64748b">
            {heightCm}cm
          </text>

          {/* 3 Holes and Parabolic Jets */}
          {holesCmFromBottom.map((holeFromBottom, idx) => {
            const holeY = tankBottomY - holeFromBottom
            const depth = heightCm - holeFromBottom // cm above hole
            const isSubmerged = depth > 2
            const reachX = isSubmerged ? Math.min(135, Math.sqrt(depth * liquid.density) * 11.5) : 0
            const endX = 114 + reachX
            const ctrlX = 114 + reachX * 0.55
            const ctrlY = holeY + 4

            return (
              <g key={holeFromBottom}>
                <circle cx="114" cy={holeY} r="2.5" fill="#1e293b" />
                {isSubmerged && (
                  <>
                    <path
                      d={`M 114 ${holeY} Q ${ctrlX} ${ctrlY} ${endX} 121`}
                      fill="none"
                      stroke={liquid.color}
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      strokeDasharray="4 2"
                    />
                    <circle cx={endX} cy="121" r="2.5" fill={liquid.color} />
                    <text x={endX + 3} y={117 - idx * 1} fontSize="7" fontWeight="bold" fill={liquid.color}>
                      {Math.round(depth * liquid.density)}P
                    </text>
                  </>
                )}
              </g>
            )
          })}
        </svg>

        <div className="flex items-center justify-between text-xs pt-2 border-t border-[var(--border-default)]">
          <span className="font-semibold text-[var(--text-muted)]">
            Formül: <strong className="text-[var(--text-primary)]">P = h · d · g</strong>
          </span>
          <span className="font-black text-sky-600 dark:text-sky-400">
            Taban Basıncı: {bottomPressure} birim
          </span>
        </div>
      </div>

      {/* Liquid Type Selector */}
      <div className="grid grid-cols-3 gap-1.5">
        {LIQUIDS.map((l) => (
          <button
            key={l.id}
            type="button"
            onClick={() => setLiquidId(l.id)}
            className={`py-1.5 px-2 rounded-xl text-[11px] font-bold border transition-colors ${
              liquidId === l.id
                ? 'bg-sky-500/15 border-sky-500 text-sky-600 dark:text-sky-300'
                : 'bg-[var(--bg-subtle)] border-[var(--border-default)] text-[var(--text-muted)]'
            }`}
          >
            {l.label}
          </button>
        ))}
      </div>

      <div>
        <div className="flex justify-between text-xs font-semibold mb-1">
          <span>Sıvı Yüksekliği / Derinlik (h)</span>
          <span className="tabular-nums font-bold">{heightCm} cm</span>
        </div>
        <input
          type="range"
          min={20}
          max={100}
          step={5}
          value={heightCm}
          onChange={(e) => setHeightCm(Number(e.target.value))}
          className="w-full accent-sky-500"
        />
      </div>

      <LabChallengeCard
        challenge={{
          id: currentChallenge.id,
          prompt: currentChallenge.prompt,
          solved,
        }}
        onNext={() => setChallengeIdx((i) => (i + 1) % PRESSURE_CHALLENGES.length)}
      />

      <LabHintBox text="LGS İpucu: Sıvı basıncı kabın şekline veya sıvı miktarına değil, yalnızca sıvının derinliğine (h) ve yoğunluğuna (d) bağlıdır. En alttaki delikten su en uzağa fışkırır." />
    </div>
  )
}
