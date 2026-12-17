import { useEffect, useState } from 'react'
import { Dna } from 'lucide-react'
import { LabChallengeCard, LabHintBox, LabPresetBar } from './LabWidgets'

type Genotype = 'AA' | 'Aa' | 'aa'
type TraitId = 'flower' | 'seedColor' | 'seedShape'

const TRAITS: Record<
  TraitId,
  {
    label: string
    domName: string
    recName: string
    domColor: string
    recColor: string
  }
> = {
  flower: {
    label: 'Çiçek Rengi',
    domName: 'Mor Çiçek',
    recName: 'Beyaz Çiçek',
    domColor: '#9333ea',
    recColor: '#e2e8f0',
  },
  seedColor: {
    label: 'Tohum Rengi',
    domName: 'Sarı Tohum',
    recName: 'Yeşil Tohum',
    domColor: '#eab308',
    recColor: '#22c55e',
  },
  seedShape: {
    label: 'Tohum Şekli',
    domName: 'Düz Tohum',
    recName: 'Buruşuk Tohum',
    domColor: '#f59e0b',
    recColor: '#94a3b8',
  },
}

const GENETICS_CHALLENGES = [
  {
    id: 'gen-50rec',
    prompt: '%50 çekinik fenotip oluşturan (Kontrol) çaprazlamasını kur.',
    check: (p1: Genotype, p2: Genotype) =>
      (p1 === 'Aa' && p2 === 'aa') || (p1 === 'aa' && p2 === 'Aa'),
  },
  {
    id: 'gen-100het',
    prompt: 'Yavruların tamamının (%100) heterozigot (Aa) olacağı çaprazlamayı kur.',
    check: (p1: Genotype, p2: Genotype) =>
      (p1 === 'AA' && p2 === 'aa') || (p1 === 'aa' && p2 === 'AA'),
  },
  {
    id: 'gen-3to1',
    prompt: '3:1 fenotip oranını (%75 Baskın, %25 Çekinik) elde et.',
    check: (p1: Genotype, p2: Genotype) => p1 === 'Aa' && p2 === 'Aa',
  },
]

function TraitIcon({ trait, dominant }: { trait: TraitId; dominant: boolean }) {
  const cfg = TRAITS[trait]
  const fill = dominant ? cfg.domColor : cfg.recColor
  if (trait === 'flower') {
    return (
      <svg viewBox="0 0 24 24" className="w-6 h-6 mx-auto">
        <circle cx="12" cy="7" r="3.5" fill={fill} stroke="#64748b" strokeWidth="0.7" />
        <circle cx="17" cy="12" r="3.5" fill={fill} stroke="#64748b" strokeWidth="0.7" />
        <circle cx="12" cy="17" r="3.5" fill={fill} stroke="#64748b" strokeWidth="0.7" />
        <circle cx="7" cy="12" r="3.5" fill={fill} stroke="#64748b" strokeWidth="0.7" />
        <circle cx="12" cy="12" r="2.5" fill="#facc15" />
      </svg>
    )
  }
  if (trait === 'seedShape' && !dominant) {
    return (
      <svg viewBox="0 0 24 24" className="w-6 h-6 mx-auto">
        <path
          d="M12 4 C16 4, 19 7, 18 11 C20 14, 17 19, 13 19 C9 20, 5 17, 6 13 C4 9, 8 4, 12 4 Z"
          fill={fill}
          stroke="#475569"
          strokeWidth="1"
        />
      </svg>
    )
  }
  return (
    <svg viewBox="0 0 24 24" className="w-6 h-6 mx-auto">
      <circle cx="12" cy="12" r="7.5" fill={fill} stroke="#475569" strokeWidth="1" />
      <circle cx="9.5" cy="9.5" r="2" fill="#ffffff" fillOpacity="0.35" />
    </svg>
  )
}

export function GeneticsLab({ onSolve }: { onSolve?: (id: string) => void }) {
  const [p1, setP1] = useState<Genotype>('Aa')
  const [p2, setP2] = useState<Genotype>('Aa')
  const [trait, setTrait] = useState<TraitId>('flower')
  const [simResult, setSimResult] = useState<{ total: number; dom: number; rec: number } | null>(null)
  const [challengeIdx, setChallengeIdx] = useState(0)

  const alleles1 = [p1[0], p1[1]]
  const alleles2 = [p2[0], p2[1]]
  const grid = alleles1.flatMap((a1) =>
    alleles2.map((a2) => (a1 === 'A' || a2 === 'A' ? (a1 === 'A' && a2 === 'A' ? 'AA' : 'Aa') : 'aa'))
  )
  const dominantCount = grid.filter((g) => g.includes('A')).length
  const recessiveCount = 4 - dominantCount
  const traitCfg = TRAITS[trait]

  const currentChallenge = GENETICS_CHALLENGES[challengeIdx]
  const solved = currentChallenge.check(p1, p2)

  useEffect(() => {
    setSimResult(null)
  }, [p1, p2])

  useEffect(() => {
    if (solved) onSolve?.(currentChallenge.id)
  }, [solved, currentChallenge.id, onSolve])

  const runSimulation = (runs: number) => {
    let dom = 0
    for (let i = 0; i < runs; i++) {
      const pick = grid[Math.floor(Math.random() * 4)]
      if (pick.includes('A')) dom++
    }
    setSimResult({ total: runs, dom, rec: runs - dom })
  }

  return (
    <div className="space-y-3">
      <LabPresetBar
        presets={[
          {
            label: 'Melez × Melez',
            onClick: () => {
              setP1('Aa')
              setP2('Aa')
            },
          },
          {
            label: 'Kontrol (%50)',
            onClick: () => {
              setP1('Aa')
              setP2('aa')
            },
          },
          {
            label: 'Saf × Çekinik',
            onClick: () => {
              setP1('AA')
              setP2('aa')
            },
          },
        ]}
        onReset={() => {
          setP1('Aa')
          setP2('Aa')
          setTrait('flower')
          setSimResult(null)
        }}
      />

      {/* Trait selector */}
      <div className="flex gap-1.5">
        {(Object.keys(TRAITS) as TraitId[]).map((tid) => (
          <button
            key={tid}
            type="button"
            onClick={() => setTrait(tid)}
            className={`flex-1 py-1.5 px-2 rounded-xl text-[11px] font-bold border transition-colors ${
              trait === tid
                ? 'bg-purple-600/15 border-purple-500 text-purple-600 dark:text-purple-300'
                : 'bg-[var(--bg-subtle)] border-[var(--border-default)] text-[var(--text-muted)]'
            }`}
          >
            {TRAITS[tid].label}
          </button>
        ))}
      </div>

      {/* Parent Selectors */}
      <div className="grid grid-cols-2 gap-3 text-xs">
        {[
          { label: '1. Ata Genotipi', value: p1, setter: setP1 },
          { label: '2. Ata Genotipi', value: p2, setter: setP2 },
        ].map((parent) => (
          <div key={parent.label}>
            <p className="font-bold text-[var(--text-muted)] mb-1">{parent.label}</p>
            <div className="flex gap-1.5">
              {(['AA', 'Aa', 'aa'] as const).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => parent.setter(g)}
                  className={`flex-1 py-1.5 rounded-lg font-black transition-colors ${
                    parent.value === g
                      ? 'bg-purple-600 text-white'
                      : 'bg-[var(--bg-subtle)] text-[var(--text-primary)]'
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Punnett Square with Allele Headers */}
      <div className="max-w-[260px] mx-auto">
        <div className="grid grid-cols-[24px_1fr_1fr] gap-1.5 items-center text-center">
          <div />
          <div className="text-xs font-black text-purple-500">{alleles2[0]}</div>
          <div className="text-xs font-black text-purple-500">{alleles2[1]}</div>

          {[0, 1].map((rowIdx) => (
            <div key={rowIdx} className="contents">
              <div className="text-xs font-black text-purple-500">{alleles1[rowIdx]}</div>
              {[0, 1].map((colIdx) => {
                const cell = grid[rowIdx * 2 + colIdx]
                const isDom = cell.includes('A')
                return (
                  <div
                    key={`${rowIdx}-${colIdx}`}
                    className={`py-2.5 px-2 rounded-xl border transition-all ${
                      isDom
                        ? 'bg-purple-500/12 border-purple-400/50'
                        : 'bg-slate-100 dark:bg-slate-800/80 border-slate-300 dark:border-slate-700'
                    }`}
                  >
                    <TraitIcon trait={trait} dominant={isDom} />
                    <p className="text-sm font-black text-[var(--text-primary)] mt-1">{cell}</p>
                    <p className="text-[9px] font-semibold text-[var(--text-muted)]">
                      {cell === 'AA' ? 'Saf Baskın' : cell === 'Aa' ? 'Melez' : 'Saf Çekinik'}
                    </p>
                  </div>
                )
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Ratios + Monte Carlo Simulator */}
      <div className="rounded-2xl bg-[var(--bg-subtle)] border border-[var(--border-default)] p-3 text-xs space-y-2">
        <div className="flex flex-wrap justify-between gap-2 font-bold">
          <span>
            {traitCfg.domName}: %{(dominantCount / 4) * 100}
          </span>
          <span>
            {traitCfg.recName}: %{(recessiveCount / 4) * 100}
          </span>
        </div>
        <p className="text-[11px] text-[var(--text-muted)]">
          Genotip: AA %{grid.filter((g) => g === 'AA').length * 25} · Aa %
          {grid.filter((g) => g === 'Aa').length * 25} · aa %{grid.filter((g) => g === 'aa').length * 25}
        </p>

        <div className="pt-2 border-t border-[var(--border-default)] flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-purple-600 dark:text-purple-400">
            <Dna size={13} />
            Deneysel Çaprazlama:
          </span>
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => runSimulation(100)}
              className="px-2.5 py-1 rounded-lg bg-purple-600 text-white text-[11px] font-bold hover:bg-purple-700"
            >
              100 Kez
            </button>
            <button
              type="button"
              onClick={() => runSimulation(1000)}
              className="px-2.5 py-1 rounded-lg bg-indigo-600 text-white text-[11px] font-bold hover:bg-indigo-700"
            >
              1000 Kez
            </button>
          </div>
        </div>

        {simResult && (
          <div className="space-y-1 pt-1">
            <div className="flex justify-between text-[11px] font-semibold">
              <span>
                {traitCfg.domName}: {simResult.dom} (%
                {((simResult.dom / simResult.total) * 100).toFixed(1)})
              </span>
              <span>
                {traitCfg.recName}: {simResult.rec} (%
                {((simResult.rec / simResult.total) * 100).toFixed(1)})
              </span>
            </div>
            <div className="h-2 rounded-full bg-slate-300 dark:bg-slate-700 overflow-hidden flex">
              <div
                className="bg-purple-600 transition-all duration-300"
                style={{ width: `${(simResult.dom / simResult.total) * 100}%` }}
              />
            </div>
          </div>
        )}
      </div>

      <LabChallengeCard
        challenge={{
          id: currentChallenge.id,
          prompt: currentChallenge.prompt,
          solved,
        }}
        onNext={() => setChallengeIdx((i) => (i + 1) % GENETICS_CHALLENGES.length)}
      />

      <LabHintBox text="LGS İpucu: Mendel yasalarına göre çaprazlama sonucu olasılıktır; 4 çocuktan 1'inin çekinik olması her 4 denemede kesin 1 tane çıkacağı anlamına gelmez, ancak deneme sayısı arttıkça (1000 kez) teorik orana yaklaşır." />
    </div>
  )
}
