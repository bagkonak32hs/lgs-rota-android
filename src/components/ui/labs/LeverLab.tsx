import { useEffect, useState } from 'react'
import { LabChallengeCard, LabHintBox, LabPresetBar } from './LabWidgets'

const LEVER_CHALLENGES = [
  {
    id: 'lever-2x',
    prompt: 'Yük 60 N iken 30 N kuvvetle (2 kat kazanç) kaldıracı dengeye getir.',
    check: (loadN: number, effortN: number, fulcrum: number) =>
      loadN === 60 && effortN === 30 && loadN * (fulcrum - 1) === effortN * (9 - fulcrum),
  },
  {
    id: 'lever-equal',
    prompt: 'Destek tam ortadayken (5) eşit kollu terazi dengesi (40 N = 40 N) kur.',
    check: (loadN: number, effortN: number, fulcrum: number) =>
      fulcrum === 5 && loadN === 40 && effortN === 40,
  },
  {
    id: 'lever-loss',
    prompt: 'Kuvvetten kayıp olan (Kuvvet kolu < Yük kolu) dengeli bir sistem kur.',
    check: (loadN: number, effortN: number, fulcrum: number) =>
      9 - fulcrum < fulcrum - 1 && loadN * (fulcrum - 1) === effortN * (9 - fulcrum),
  },
]

export function LeverLab({ onSolve }: { onSolve?: (id: string) => void }) {
  const [fulcrum, setFulcrum] = useState(5) // 2..8
  const [loadN, setLoadN] = useState(40)
  const [effortN, setEffortN] = useState(40)
  const [challengeIdx, setChallengeIdx] = useState(0)

  const loadArm = fulcrum - 1 // at index 1
  const effortArm = 9 - fulcrum // at index 9
  const loadTorque = loadN * loadArm
  const effortTorque = effortN * effortArm
  const diff = effortTorque - loadTorque // >0 tilts right, <0 tilts left
  const tiltDeg = diff === 0 ? 0 : Math.max(-13, Math.min(13, diff / 22))
  const balanced = loadTorque === effortTorque
  const mechAdv = effortArm / loadArm

  const currentChallenge = LEVER_CHALLENGES[challengeIdx]
  const solved = currentChallenge.check(loadN, effortN, fulcrum)

  useEffect(() => {
    if (solved) onSolve?.(currentChallenge.id)
  }, [solved, currentChallenge.id, onSolve])

  const fulcrumX = 30 + fulcrum * 24
  const pivotY = 92

  return (
    <div className="space-y-3">
      <LabPresetBar
        presets={[
          {
            label: 'Eşit Kol',
            onClick: () => {
              setFulcrum(5)
              setLoadN(40)
              setEffortN(40)
            },
          },
          {
            label: '3 Kat Kazanç',
            onClick: () => {
              setFulcrum(3) // loadArm=2, effortArm=6 => 3x
              setLoadN(60)
              setEffortN(20)
            },
          },
          {
            label: 'Kuvvetten Kayıp',
            onClick: () => {
              setFulcrum(7) // loadArm=6, effortArm=2
              setLoadN(20)
              setEffortN(60)
            },
          },
        ]}
        onReset={() => {
          setFulcrum(5)
          setLoadN(40)
          setEffortN(40)
        }}
      />

      {/* Seesaw / Lever SVG */}
      <div className="rounded-2xl bg-[var(--bg-subtle)] border border-[var(--border-default)] p-3">
        <svg viewBox="0 0 300 135" className="w-full h-36">
          {/* Ground */}
          <line x1="20" y1="122" x2="280" y2="122" stroke="#64748b" strokeWidth="2" />

          {/* Fulcrum Triangle */}
          <polygon
            points={`${fulcrumX},95 ${fulcrumX - 13},122 ${fulcrumX + 13},122`}
            fill="#f59e0b"
            stroke="#d97706"
            strokeWidth="1.5"
          />

          {/* Rotating Lever Beam */}
          <g
            style={{
              transform: `rotate(${tiltDeg}deg)`,
              transformOrigin: `${fulcrumX}px ${pivotY}px`,
              transition: 'transform 250ms ease-out',
            }}
          >
            <rect x="34" y={pivotY - 4} width="232" height="8" rx="4" fill="#334155" />

            {/* Unit tick marks 1..9 */}
            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((u) => (
              <circle
                key={u}
                cx={30 + u * 24}
                cy={pivotY}
                r={u === fulcrum ? 3 : 1.5}
                fill={u === fulcrum ? '#facc15' : '#94a3b8'}
              />
            ))}

            {/* Load Box at pos 1 (x = 54) */}
            <rect x="40" y={pivotY - 32} width="28" height="28" rx="5" fill="#6366f1" />
            <text x="54" y={pivotY - 15} textAnchor="middle" fontSize="9" fontWeight="bold" fill="#ffffff">
              {loadN}N
            </text>
            <text x="54" y={pivotY - 36} textAnchor="middle" fontSize="8" fontWeight="bold" fill="#6366f1">
              YÜK
            </text>

            {/* Effort Box / Arrow at pos 9 (x = 246) */}
            <rect x="232" y={pivotY - 30} width="28" height="26" rx="5" fill="#10b981" />
            <text x="246" y={pivotY - 14} textAnchor="middle" fontSize="9" fontWeight="bold" fill="#ffffff">
              {effortN}N
            </text>
            <text x="246" y={pivotY - 35} textAnchor="middle" fontSize="8" fontWeight="bold" fill="#10b981">
              KUVVET
            </text>
          </g>
        </svg>

        <div className="grid grid-cols-3 gap-2 text-center text-[11px] pt-1">
          <div className="rounded-xl bg-[var(--bg-surface)] p-2 border border-[var(--border-default)]">
            <p className="text-[var(--text-muted)] font-semibold">Yük Torku</p>
            <p className="font-black text-indigo-500">
              {loadN} × {loadArm} = {loadTorque}
            </p>
          </div>
          <div
            className={`rounded-xl p-2 border font-black flex items-center justify-center ${
              balanced
                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-600 dark:text-emerald-400'
                : 'bg-amber-500/10 border-amber-500/30 text-amber-600 dark:text-amber-400'
            }`}
          >
            {balanced ? 'DENGEDE!' : diff < 0 ? 'Yük Ağır Bastı' : 'Kuvvet Ağır Bastı'}
          </div>
          <div className="rounded-xl bg-[var(--bg-surface)] p-2 border border-[var(--border-default)]">
            <p className="text-[var(--text-muted)] font-semibold">Kuvvet Torku</p>
            <p className="font-black text-emerald-500">
              {effortN} × {effortArm} = {effortTorque}
            </p>
          </div>
        </div>
        <p className="text-center text-[11px] font-bold text-[var(--text-primary)] mt-2">
          Kuvvet Kazancı: <span className="text-emerald-500">{mechAdv.toFixed(2)}×</span>{' '}
          <span className="text-[var(--text-muted)] font-normal">
            (
            {mechAdv > 1
              ? 'Kuvvetten kazanç, yoldan kayıp'
              : mechAdv < 1
                ? 'Kuvvetten kayıp, yoldan kazanç'
                : 'Kazanç ya da kayıp yok'}
            )
          </span>
        </p>
      </div>

      {/* Sliders */}
      <div className="space-y-2 text-xs">
        <div>
          <div className="flex justify-between font-semibold mb-0.5">
            <span>Destek Noktası (Yük Kolu: {loadArm} · Kuvvet Kolu: {effortArm})</span>
            <span className="tabular-nums">{fulcrum}</span>
          </div>
          <input
            type="range"
            min={2}
            max={8}
            step={1}
            value={fulcrum}
            onChange={(e) => setFulcrum(Number(e.target.value))}
            className="w-full accent-amber-500"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <div className="flex justify-between font-semibold mb-0.5">
              <span>Yük (P)</span>
              <span>{loadN} N</span>
            </div>
            <input
              type="range"
              min={10}
              max={100}
              step={10}
              value={loadN}
              onChange={(e) => setLoadN(Number(e.target.value))}
              className="w-full accent-indigo-600"
            />
          </div>
          <div>
            <div className="flex justify-between font-semibold mb-0.5">
              <span>Kuvvet (F)</span>
              <span>{effortN} N</span>
            </div>
            <input
              type="range"
              min={10}
              max={100}
              step={10}
              value={effortN}
              onChange={(e) => setEffortN(Number(e.target.value))}
              className="w-full accent-emerald-600"
            />
          </div>
        </div>
      </div>

      <LabChallengeCard
        challenge={{
          id: currentChallenge.id,
          prompt: currentChallenge.prompt,
          solved,
        }}
        onNext={() => setChallengeIdx((i) => (i + 1) % LEVER_CHALLENGES.length)}
      />

      <LabHintBox text="LGS İpucu: Kaldıraçlarda denge şartı Yük × Yük Kolu = Kuvvet × Kuvvet Kolu şeklindedir. Kuvvet kolu uzadıkça gereken kuvvet azalır (kuvvet kazancı artar)." />
    </div>
  )
}
