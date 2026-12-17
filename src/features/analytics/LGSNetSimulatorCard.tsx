import { useMemo, useState } from 'react'
import { SlidersHorizontal } from 'lucide-react'
import { Card } from '@components/ui/Card'
import { estimateLGSScore } from '@engines/exam/LGSScoreEstimator'
import type { SubjectCode, SubjectResult } from '@core/types'

const SIM_SUBJECTS: { code: SubjectCode; label: string; max: number; defaultNet: number }[] = [
  { code: 'turkce', label: 'Türkçe', max: 20, defaultNet: 15 },
  { code: 'matematik', label: 'Matematik', max: 20, defaultNet: 12 },
  { code: 'fen', label: 'Fen Bilimleri', max: 20, defaultNet: 15 },
  { code: 'tarih', label: 'T.C. İnkılap', max: 10, defaultNet: 8 },
  { code: 'din', label: 'Din Kültürü', max: 10, defaultNet: 8 },
  { code: 'ingilizce', label: 'İngilizce', max: 10, defaultNet: 8 },
]

export function LGSNetSimulatorCard() {
  const [nets, setNets] = useState<Record<string, number>>(() =>
    Object.fromEntries(SIM_SUBJECTS.map((s) => [s.code, s.defaultNet]))
  )

  const estimate = useMemo(() => {
    const results: SubjectResult[] = SIM_SUBJECTS.map((s) => {
      const net = nets[s.code] ?? 0
      const percentage = s.max > 0 ? Math.round((net / s.max) * 100) : 0
      return {
        subjectCode: s.code,
        total: s.max,
        correct: net,
        wrong: 0,
        empty: s.max - net,
        net,
        percentage,
        timeSpentSeconds: 0,
      }
    })
    return estimateLGSScore(results)
  }, [nets])

  return (
    <Card variant="bordered" className="mt-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div>
          <div className="flex items-center gap-2">
            <SlidersHorizontal size={16} className="text-indigo-500" />
            <p className="font-bold text-(--text-primary) text-sm sm:text-base">
              LGS Net Artış Simülatörü
            </p>
          </div>
          <p className="text-xs text-(--text-muted) mt-0.5">
            Netlerini kaydırarak tahmini LGS puanını ve yüzdelik dilimini canlı gör
          </p>
        </div>
        <div className="flex items-center gap-3 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 px-4 py-2">
          <div>
            <div className="text-[10px] font-bold uppercase text-indigo-500">Tahmini Puan</div>
            <div className="text-xl font-black text-(--text-primary) tabular-nums">
              {estimate.estimatedScore.toFixed(1)}
            </div>
          </div>
          <div className="h-7 w-px bg-indigo-500/20" />
          <div>
            <div className="text-[10px] font-bold uppercase text-indigo-500">Dilim / Net</div>
            <div className="text-sm font-extrabold text-(--text-primary) tabular-nums">
              %{estimate.estimatedPercentile.toFixed(1)} · {estimate.totalNet} net
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {SIM_SUBJECTS.map((s) => {
          const val = nets[s.code] ?? 0
          return (
            <div
              key={s.code}
              className="rounded-xl border border-(--border-default) bg-(--bg-subtle) p-3"
            >
              <div className="flex items-center justify-between text-xs font-bold mb-1.5">
                <span className="text-(--text-primary)">{s.label}</span>
                <span className="text-indigo-500 tabular-nums">
                  {val} / {s.max} net
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={s.max}
                step={0.5}
                value={val}
                aria-label={`${s.label} net sayısı`}
                onChange={(e) =>
                  setNets((prev) => ({ ...prev, [s.code]: Number(e.target.value) }))
                }
                className="w-full h-1.5 rounded-lg appearance-none cursor-pointer bg-slate-300 dark:bg-slate-700 accent-indigo-500"
              />
            </div>
          )
        })}
      </div>
    </Card>
  )
}
