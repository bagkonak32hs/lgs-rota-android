import { useMemo, useState } from 'react'
import { Compass, ChevronDown, ChevronUp, Sparkles } from 'lucide-react'
import { estimateLGSScore, TARGET_SCHOOLS_CATALOG } from '@engines/exam/LGSScoreEstimator'
import type { SubjectCode, SubjectResult } from '@core/types'

const COMPASS_SUBJECTS: Array<{ code: SubjectCode; label: string; max: number; color: string }> = [
  { code: 'turkce', label: 'Türkçe', max: 20, color: '#6366f1' },
  { code: 'matematik', label: 'Matematik', max: 20, color: '#ef4444' },
  { code: 'fen', label: 'Fen Bilimleri', max: 20, color: '#8b5cf6' },
  { code: 'tarih', label: 'T.C. İnkılap', max: 10, color: '#f59e0b' },
  { code: 'din', label: 'Din Kültürü', max: 10, color: '#10b981' },
  { code: 'ingilizce', label: 'İngilizce', max: 10, color: '#3b82f6' },
]

export function HighSchoolCompass({ initialResults = [] }: { initialResults?: SubjectResult[] }) {
  const [open, setOpen] = useState(false)
  const [nets, setNets] = useState<Record<string, number>>(() => {
    const map: Record<string, number> = {}
    for (const s of COMPASS_SUBJECTS) {
      const found = initialResults.find((r) => r.subjectCode === s.code)
      map[s.code] = found ? Math.max(0, Math.min(s.max, Math.round(found.net))) : Math.round(s.max * 0.65)
    }
    return map
  })

  const simulated = useMemo(() => {
    const mockResults: SubjectResult[] = COMPASS_SUBJECTS.map((s) => ({
      subjectCode: s.code,
      total: s.max,
      correct: nets[s.code] ?? 0,
      wrong: 0,
      empty: Math.max(0, s.max - (nets[s.code] ?? 0)),
      net: nets[s.code] ?? 0,
      percentage: ((nets[s.code] ?? 0) / s.max) * 100,
      timeSpentSeconds: 0,
    }))
    return estimateLGSScore(mockResults)
  }, [nets])

  const reachableSchools = useMemo(
    () => TARGET_SCHOOLS_CATALOG.filter((s) => simulated.estimatedScore >= s.baseScore),
    [simulated.estimatedScore]
  )
  const nextSchool = useMemo(
    () =>
      [...TARGET_SCHOOLS_CATALOG]
        .sort((a, b) => a.baseScore - b.baseScore)
        .find((s) => s.baseScore > simulated.estimatedScore) ?? null,
    [simulated.estimatedScore]
  )

  return (
    <div className="mb-4 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-default)] shadow-[var(--shadow-card)] overflow-hidden print:hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-[var(--bg-subtle)] transition-colors"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-indigo-500/10 text-indigo-600 flex items-center justify-center shrink-0">
            <Compass size={16} />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-black text-[var(--text-primary)] truncate">
              Lise Pusulası · Ne Olursa Simülatörü
            </p>
            <p className="text-[11px] text-[var(--text-muted)] truncate">
              Netlerini kaydırarak hedeflediğin lisenin puanını anlık test et
            </p>
          </div>
        </div>
        {open ? <ChevronUp size={16} className="text-[var(--text-faint)] shrink-0" /> : <ChevronDown size={16} className="text-[var(--text-faint)] shrink-0" />}
      </button>

      {open && (
        <div className="px-4 pb-4 pt-2 border-t border-[var(--border-subtle)] space-y-3">
          <div className="flex items-center justify-between rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 px-3.5 py-2.5">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-300">
                Simüle LGS Puanı
              </p>
              <p className="text-2xl font-black text-indigo-600 dark:text-indigo-400 tabular-nums">
                {simulated.estimatedScore.toFixed(1)}
              </p>
            </div>
            <div className="text-right">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-faint)]">
                Tahmini Yüzdelik
              </p>
              <p className="text-lg font-black text-[var(--text-primary)] tabular-nums">
                %{simulated.estimatedPercentile}
              </p>
            </div>
          </div>

          <div className="space-y-2.5">
            {COMPASS_SUBJECTS.map((s) => (
              <div key={s.code}>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="font-semibold text-[var(--text-primary)]">{s.label}</span>
                  <span className="font-black tabular-nums" style={{ color: s.color }}>
                    {nets[s.code]} / {s.max} net
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={s.max}
                  step={1}
                  value={nets[s.code]}
                  onChange={(e) => setNets((prev) => ({ ...prev, [s.code]: Number(e.target.value) }))}
                  className="w-full accent-indigo-600 cursor-pointer"
                />
              </div>
            ))}
          </div>

          <div className="pt-2 border-t border-[var(--border-subtle)] text-xs space-y-1.5">
            <p className="font-bold text-[var(--text-primary)] flex items-center gap-1.5">
              <Sparkles size={13} className="text-amber-500" />
              Bu Puanla Ulaşılabilir Referans Liseler ({reachableSchools.length})
            </p>
            {reachableSchools.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {reachableSchools.map((sc) => (
                  <span
                    key={sc.id}
                    className="px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 font-semibold text-[11px]"
                  >
                    {sc.name} ({sc.baseScore})
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-[var(--text-muted)]">
                {nextSchool
                  ? `Bir sonraki eşik: ${nextSchool.name} (${nextSchool.baseScore} puan — ${(nextSchool.baseScore - simulated.estimatedScore).toFixed(1)} puan kaldı)`
                  : 'Netlerini artırarak hedef liseleri görebilirsin.'}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
