import { useEffect, useState } from 'react'
import { LabChallengeCard, LabHintBox, LabPresetBar } from './LabWidgets'

function simplifySqrt(n: number): { outside: number; inside: number } {
  let outside = 1
  for (let i = Math.floor(Math.sqrt(n)); i >= 2; i--) {
    if (n % (i * i) === 0) {
      outside = i
      break
    }
  }
  return { outside, inside: n / (outside * outside) }
}

const SQRT_CHALLENGES = [
  {
    id: 'sqrt-between',
    prompt: '7 ile 8 arasında ve 7’ye daha yakın olan ilk tam sayıyı (50) seç.',
    check: (num: number) => num === 50,
  },
  {
    id: 'sqrt-3root5',
    prompt: 'Değeri 3√5 olan kareköklü sayıyı bul.',
    check: (num: number) => num === 45,
  },
  {
    id: 'sqrt-6root2',
    prompt: 'Değeri 6√2 olan kareköklü sayıyı bul.',
    check: (num: number) => num === 72,
  },
  {
    id: 'sqrt-perfect',
    prompt: 'Tam kare bir sayı olan 144’ü seç.',
    check: (num: number) => num === 144,
  },
]

export function SqrtLab({ onSolve }: { onSolve?: (id: string) => void }) {
  const [num, setNum] = useState(45)
  const [challengeIdx, setChallengeIdx] = useState(0)

  const sqrtVal = Math.sqrt(num)
  const lowRoot = Math.floor(sqrtVal)
  const isPerfect = lowRoot * lowRoot === num
  const highRoot = isPerfect ? lowRoot : lowRoot + 1
  const lowSq = lowRoot * lowRoot
  const highSq = highRoot * highRoot

  const progress = isPerfect ? 0 : ((num - lowSq) / (highSq - lowSq)) * 100
  const closerTo = isPerfect
    ? 'Tam kare'
    : num - lowSq <= highSq - num
      ? `${lowRoot} sayısına daha yakın`
      : `${highRoot} sayısına daha yakın`

  const { outside, inside } = simplifySqrt(num)
  const currentChallenge = SQRT_CHALLENGES[challengeIdx]
  const solved = currentChallenge.check(num)

  useEffect(() => {
    if (solved) onSolve?.(currentChallenge.id)
  }, [solved, currentChallenge.id, onSolve])

  return (
    <div className="space-y-3">
      <LabPresetBar
        presets={[
          { label: '√45 (3√5)', onClick: () => setNum(45) },
          { label: '√64 (Tam Kare)', onClick: () => setNum(64) },
          { label: '√72 (6√2)', onClick: () => setNum(72) },
          { label: '√180 (6√5)', onClick: () => setNum(180) },
        ]}
        onReset={() => setNum(45)}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="rounded-2xl bg-[var(--bg-subtle)] border border-[var(--border-default)] p-3.5 text-center flex flex-col justify-center">
          <p className="text-3xl font-black text-emerald-600 dark:text-emerald-400 tabular-nums">
            √{num} {isPerfect ? '=' : '≈'} {isPerfect ? lowRoot : sqrtVal.toFixed(2)}
          </p>
          <p className="text-xs font-semibold text-[var(--text-muted)] mt-1">
            {isPerfect
              ? `${num} tam kare sayıdır (${lowRoot}²)`
              : `√${lowSq} (${lowRoot}) ile √${highSq} (${highRoot}) arasındadır`}
          </p>
          <span className="mt-2 inline-block mx-auto px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
            {closerTo}
          </span>
        </div>

        <div className="rounded-2xl bg-[var(--bg-subtle)] border border-[var(--border-default)] p-3.5 flex flex-col justify-center text-center">
          <p className="text-[10px] font-extrabold uppercase tracking-wider text-[var(--text-muted)] mb-1">
            a√b Biçimine Dönüşüm
          </p>
          {inside === 1 ? (
            <p className="text-xl font-black text-indigo-600 dark:text-indigo-400">
              √{num} = {outside}
            </p>
          ) : outside === 1 ? (
            <p className="text-lg font-black text-[var(--text-primary)]">
              √{num} <span className="text-xs font-semibold text-[var(--text-muted)]">(kök dışına çıkmaz)</span>
            </p>
          ) : (
            <div className="space-y-0.5">
              <p className="text-xs text-[var(--text-muted)] font-semibold">
                √({outside * outside} × {inside})
              </p>
              <p className="text-2xl font-black text-indigo-600 dark:text-indigo-400">
                {outside}√{inside}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Visual Number Line */}
      {!isPerfect && (
        <div className="rounded-2xl bg-[var(--bg-subtle)] border border-[var(--border-default)] p-3 space-y-2">
          <div className="flex justify-between text-[11px] font-bold text-[var(--text-muted)]">
            <span>
              {lowRoot} (√{lowSq})
            </span>
            <span className="text-emerald-600 dark:text-emerald-400">
              Mesafe: {num - lowSq} / {highSq - lowSq} birim
            </span>
            <span>
              {highRoot} (√{highSq})
            </span>
          </div>
          <div className="relative h-4 rounded-full bg-slate-200 dark:bg-slate-800 overflow-visible">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-indigo-500 transition-all duration-150"
              style={{ width: `${Math.min(100, Math.max(4, progress))}%` }}
            />
            <div
              className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-5 h-5 rounded-full bg-white border-2 border-emerald-600 shadow-md transition-all duration-150"
              style={{ left: `${progress}%` }}
            />
          </div>
        </div>
      )}

      <div>
        <div className="flex justify-between text-xs font-semibold mb-1">
          <span>Sayı Seç (1 - 200)</span>
          <span className="tabular-nums font-bold">{num}</span>
        </div>
        <input
          type="range"
          min={1}
          max={200}
          value={num}
          onChange={(e) => setNum(Number(e.target.value))}
          className="w-full accent-emerald-600"
        />
      </div>

      <LabChallengeCard
        challenge={{
          id: currentChallenge.id,
          prompt: currentChallenge.prompt,
          solved,
        }}
        onNext={() => setChallengeIdx((i) => (i + 1) % SQRT_CHALLENGES.length)}
      />

      <LabHintBox text="LGS İpucu: Kök içindeki sayıyı bir tam kare çarpanıyla ayırarak a√b şeklinde yazabilir, ardışık iki tam kare arasındaki fark oranıyla yaklaşık değerini saniyeler içinde tahmin edebilirsin." />
    </div>
  )
}
