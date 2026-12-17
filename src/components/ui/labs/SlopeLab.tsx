import { useEffect, useState } from 'react'
import { LabChallengeCard, LabHintBox, LabPresetBar } from './LabWidgets'

const GRID_TICKS = [-4, -3, -2, -1, 1, 2, 3, 4]

const SLOPE_CHALLENGES = [
  {
    id: 'slope-neg2',
    prompt: 'Eğimi -2 olan ve y eksenini +3 noktasında kesen doğruyu oluştur.',
    check: (m: number, b: number) => m === -2 && b === 3,
  },
  {
    id: 'slope-origin',
    prompt: 'Orijinden (0, 0) geçen ve eğimi 1.5 olan doğruyu oluştur.',
    check: (m: number, b: number) => m === 1.5 && b === 0,
  },
  {
    id: 'slope-parallel',
    prompt: '2. doğruyu aç ve 1. doğruya paralel (m₁ = m₂, b₁ ≠ b₂) iki doğru kur.',
    check: (m: number, b: number, showSecond: boolean, m2: number, b2: number) =>
      showSecond && m === m2 && b !== b2,
  },
  {
    id: 'slope-perp',
    prompt: '2. doğruyu aç ve 1. doğruya dik (m₁ · m₂ = -1) iki doğru kur.',
    check: (m: number, _b: number, showSecond: boolean, m2: number) =>
      showSecond && Math.abs(m * m2 + 1) < 0.001,
  },
]

export function SlopeLab({ onSolve }: { onSolve?: (id: string) => void }) {
  const [m, setM] = useState(1)
  const [b, setB] = useState(2)
  const [showSecond, setShowSecond] = useState(false)
  const [m2, setM2] = useState(-1)
  const [b2, setB2] = useState(0)
  const [challengeIdx, setChallengeIdx] = useState(0)

  const mapX = (x: number) => 120 + x * 20
  const mapY = (y: number) => 120 - y * 20

  const currentChallenge = SLOPE_CHALLENGES[challengeIdx]
  const solved = currentChallenge.check(m, b, showSecond, m2, b2)

  useEffect(() => {
    if (solved) onSolve?.(currentChallenge.id)
  }, [solved, currentChallenge.id, onSolve])

  const xIntercept = m !== 0 ? -b / m : null
  const isParallel = showSecond && m === m2 && b !== b2
  const isSameLine = showSecond && m === m2 && b === b2
  const isPerpendicular = showSecond && Math.abs(m * m2 + 1) < 0.001
  const intersection =
    showSecond && m !== m2
      ? {
          x: (b2 - b) / (m - m2),
          y: m * ((b2 - b) / (m - m2)) + b,
        }
      : null

  const formatEq = (slope: number, intercept: number) => {
    const mStr = slope === 0 ? '' : slope === 1 ? 'x' : slope === -1 ? '-x' : `${slope}x`
    if (slope === 0) return `y = ${intercept}`
    if (intercept === 0) return `y = ${mStr}`
    return `y = ${mStr} ${intercept > 0 ? `+ ${intercept}` : `- ${Math.abs(intercept)}`}`
  }

  return (
    <div className="space-y-3">
      <LabPresetBar
        presets={[
          {
            label: 'Orijin',
            onClick: () => {
              setM(2)
              setB(0)
              setShowSecond(false)
            },
          },
          {
            label: 'Sıfır Eğim',
            onClick: () => {
              setM(0)
              setB(3)
              setShowSecond(false)
            },
          },
          {
            label: 'Paralel',
            onClick: () => {
              setM(1)
              setB(2)
              setM2(1)
              setB2(-2)
              setShowSecond(true)
            },
          },
          {
            label: 'Dik Doğrular',
            onClick: () => {
              setM(2)
              setB(0)
              setM2(-0.5)
              setB2(2)
              setShowSecond(true)
            },
          },
        ]}
        onReset={() => {
          setM(1)
          setB(2)
          setShowSecond(false)
          setM2(-1)
          setB2(0)
        }}
      />

      <div className="flex flex-col sm:flex-row items-center gap-4">
        <svg
          viewBox="0 0 240 240"
          className="w-56 h-56 shrink-0 rounded-2xl bg-[var(--bg-subtle)] border border-[var(--border-default)]"
        >
          {/* Grid lines */}
          {[-5, -4, -3, -2, -1, 1, 2, 3, 4, 5].map((tick) => (
            <g key={tick}>
              <line
                x1={mapX(tick)}
                y1={0}
                x2={mapX(tick)}
                y2={240}
                stroke="currentColor"
                className="text-slate-300/40 dark:text-slate-700/50"
                strokeWidth="0.8"
              />
              <line
                x1={0}
                y1={mapY(tick)}
                x2={240}
                y2={mapY(tick)}
                stroke="currentColor"
                className="text-slate-300/40 dark:text-slate-700/50"
                strokeWidth="0.8"
              />
            </g>
          ))}

          {/* Main Axes */}
          <line x1="0" y1="120" x2="240" y2="120" stroke="#64748b" strokeWidth="1.4" />
          <line x1="120" y1="0" x2="120" y2="240" stroke="#64748b" strokeWidth="1.4" />

          {/* Axis Labels */}
          <text x="228" y="114" fontSize="9" fontWeight="bold" fill="#64748b">
            x
          </text>
          <text x="125" y="12" fontSize="9" fontWeight="bold" fill="#64748b">
            y
          </text>
          {GRID_TICKS.map((t) => (
            <g key={`lbl-${t}`}>
              <text x={mapX(t) - 3} y="131" fontSize="7" fill="#94a3b8">
                {t}
              </text>
              <text x="107" y={mapY(t) + 3} fontSize="7" fill="#94a3b8">
                {t}
              </text>
            </g>
          ))}

          {/* Slope Triangle for Line 1 when m != 0 and within view */}
          {m !== 0 && Math.abs(b) <= 4 && Math.abs(m + b) <= 5 && (
            <g>
              <line
                x1={mapX(0)}
                y1={mapY(b)}
                x2={mapX(1)}
                y2={mapY(b)}
                stroke="#f59e0b"
                strokeWidth="1.8"
                strokeDasharray="3 2"
              />
              <line
                x1={mapX(1)}
                y1={mapY(b)}
                x2={mapX(1)}
                y2={mapY(m + b)}
                stroke="#f43f5e"
                strokeWidth="1.8"
                strokeDasharray="3 2"
              />
              <text x={mapX(0.35)} y={mapY(b) + (m > 0 ? 10 : -4)} fontSize="7" fontWeight="bold" fill="#d97706">
                +1
              </text>
              <text x={mapX(1.12)} y={mapY(b + m / 2) + 2} fontSize="7" fontWeight="bold" fill="#e11d48">
                {m > 0 ? `+${m}` : m}
              </text>
            </g>
          )}

          {/* Line 2 */}
          {showSecond && (
            <line
              x1={mapX(-6)}
              y1={mapY(m2 * -6 + b2)}
              x2={mapX(6)}
              y2={mapY(m2 * 6 + b2)}
              stroke="#0ea5e9"
              strokeWidth="2.5"
              strokeDasharray="5 3"
            />
          )}

          {/* Line 1 */}
          <line
            x1={mapX(-6)}
            y1={mapY(m * -6 + b)}
            x2={mapX(6)}
            y2={mapY(m * 6 + b)}
            stroke="#10b981"
            strokeWidth="3"
          />

          {/* x-intercept */}
          {xIntercept !== null && Math.abs(xIntercept) <= 5.5 && (
            <circle cx={mapX(xIntercept)} cy={mapY(0)} r="3.5" fill="#f59e0b" />
          )}

          {/* y-intercept */}
          <circle cx={mapX(0)} cy={mapY(b)} r="4" fill="#6366f1" />

          {/* Intersection point */}
          {intersection && Math.abs(intersection.x) <= 5.5 && Math.abs(intersection.y) <= 5.5 && (
            <g>
              <circle
                cx={mapX(intersection.x)}
                cy={mapY(intersection.y)}
                r="5"
                fill="#ec4899"
                stroke="#ffffff"
                strokeWidth="1.5"
              />
            </g>
          )}
        </svg>

        <div className="flex-1 w-full space-y-2.5">
          <div className="rounded-xl bg-[var(--bg-subtle)] p-2.5 border border-[var(--border-default)] space-y-1">
            <div className="flex items-center justify-between text-xs font-black">
              <span className="text-emerald-600 dark:text-emerald-400">1. Doğru: {formatEq(m, b)}</span>
              <span className="text-[11px] text-[var(--text-muted)]">m₁ = {m}</span>
            </div>
            <p className="text-[11px] text-[var(--text-muted)]">
              y-kesen: <strong className="text-indigo-500">(0, {b})</strong>
              {' · '}
              x-kesen:{' '}
              <strong className="text-amber-500">
                {xIntercept === null ? 'Yok' : `(${Number(xIntercept.toFixed(2))}, 0)`}
              </strong>
            </p>
            {showSecond && (
              <div className="pt-1 border-t border-[var(--border-default)] space-y-0.5">
                <div className="flex items-center justify-between text-xs font-black">
                  <span className="text-sky-500">2. Doğru: {formatEq(m2, b2)}</span>
                  <span className="text-[11px] text-[var(--text-muted)]">m₂ = {m2}</span>
                </div>
                <p className="text-[11px] font-bold text-pink-500">
                  {isSameLine
                    ? 'Çakışık Doğrular (Sonsuz çözüm)'
                    : isParallel
                      ? 'Paralel Doğrular (m₁ = m₂, kesişmez)'
                      : isPerpendicular && intersection
                        ? `Dik Kesişim (m₁·m₂ = -1) → (${intersection.x.toFixed(1)}, ${intersection.y.toFixed(1)})`
                        : intersection
                          ? `Kesişim Noktası: (${intersection.x.toFixed(1)}, ${intersection.y.toFixed(1)})`
                          : ''}
                </p>
              </div>
            )}
          </div>

          <div className="space-y-1.5 text-xs">
            <div>
              <div className="flex justify-between font-semibold mb-0.5">
                <span>1. Eğim (m₁)</span>
                <span className="tabular-nums">{m}</span>
              </div>
              <input
                type="range"
                min={-4}
                max={4}
                step={0.5}
                value={m}
                onChange={(e) => setM(Number(e.target.value))}
                className="w-full accent-emerald-600"
              />
            </div>
            <div>
              <div className="flex justify-between font-semibold mb-0.5">
                <span>1. y-Kesen (b₁)</span>
                <span className="tabular-nums">{b}</span>
              </div>
              <input
                type="range"
                min={-5}
                max={5}
                step={1}
                value={b}
                onChange={(e) => setB(Number(e.target.value))}
                className="w-full accent-indigo-600"
              />
            </div>

            <button
              type="button"
              onClick={() => setShowSecond((v) => !v)}
              className={`w-full py-1.5 rounded-xl text-[11px] font-bold border transition-colors ${
                showSecond
                  ? 'bg-sky-500/15 border-sky-500/40 text-sky-600 dark:text-sky-400'
                  : 'bg-[var(--bg-subtle)] border-[var(--border-default)] text-[var(--text-primary)] hover:border-sky-400'
              }`}
            >
              {showSecond ? '2. Doğruyu Gizle (y₂)' : '+ 2. Doğruyu Ekle (Karşılaştır)'}
            </button>

            {showSecond && (
              <div className="grid grid-cols-2 gap-2 pt-1">
                <div>
                  <div className="flex justify-between text-[11px] font-semibold">
                    <span>m₂</span>
                    <span>{m2}</span>
                  </div>
                  <input
                    type="range"
                    min={-4}
                    max={4}
                    step={0.5}
                    value={m2}
                    onChange={(e) => setM2(Number(e.target.value))}
                    className="w-full accent-sky-500"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[11px] font-semibold">
                    <span>b₂</span>
                    <span>{b2}</span>
                  </div>
                  <input
                    type="range"
                    min={-5}
                    max={5}
                    step={1}
                    value={b2}
                    onChange={(e) => setB2(Number(e.target.value))}
                    className="w-full accent-sky-500"
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <LabChallengeCard
        challenge={{
          id: currentChallenge.id,
          prompt: currentChallenge.prompt,
          solved,
        }}
        onNext={() => setChallengeIdx((i) => (i + 1) % SLOPE_CHALLENGES.length)}
      />

      <LabHintBox text="LGS İpucu: Eğim dikey uzunluğun yatay uzunluğa oranıdır (m = Δy / Δx). Sağa yatık doğrular pozitif, sola yatık doğrular negatif eğimlidir." />
    </div>
  )
}
