import { useCallback, useEffect, useState } from 'react'
import { Award, FlaskConical, X } from 'lucide-react'
import { SlopeLab } from './labs/SlopeLab'
import { SqrtLab } from './labs/SqrtLab'
import { GeneticsLab } from './labs/GeneticsLab'
import { LeverLab } from './labs/LeverLab'
import { PressureLab } from './labs/PressureLab'
import { SeasonsLab } from './labs/SeasonsLab'
import { DataLab } from './labs/DataLab'

type LabTab = 'slope' | 'sqrt' | 'data' | 'genetics' | 'lever' | 'pressure' | 'seasons'

const LAB_TABS: { id: LabTab; label: string; group: 'Mat' | 'Fen' }[] = [
  { id: 'slope', label: 'Eğim (y=mx+b)', group: 'Mat' },
  { id: 'sqrt', label: 'Karekök & a√b', group: 'Mat' },
  { id: 'data', label: 'Veri & Daire', group: 'Mat' },
  { id: 'genetics', label: 'Kalıtım', group: 'Fen' },
  { id: 'lever', label: 'Kaldıraç', group: 'Fen' },
  { id: 'pressure', label: 'Sıvı Basıncı', group: 'Fen' },
  { id: 'seasons', label: 'Mevsimler', group: 'Fen' },
]

export function InteractiveMiniLabModal({
  open,
  onClose,
  defaultTab = 'slope',
}: {
  open: boolean
  onClose: () => void
  defaultTab?: LabTab
}) {
  const [tab, setTab] = useState<LabTab>(defaultTab)
  const [solvedIds, setSolvedIds] = useState<string[]>([])

  useEffect(() => {
    if (open) {
      setTab(defaultTab)
    }
  }, [open, defaultTab])

  const handleSolve = useCallback((id: string) => {
    setSolvedIds((prev) => (prev.includes(id) ? prev : [...prev, id]))
  }, [])

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-[1055] bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-default)] p-4 sm:p-5 shadow-2xl max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/15 flex items-center justify-center shrink-0">
              <FlaskConical size={17} className="text-emerald-500" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-black text-[var(--text-primary)] truncate">
                Matematik &amp; Fen İnteraktif Laboratuvarı
              </h3>
              <p className="text-[11px] text-[var(--text-muted)]">
                LGS kavramlarını canlı simülasyon ve görevlerle keşfet
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {solvedIds.length > 0 && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 text-[11px] font-bold">
                <Award size={12} />
                {solvedIds.length} Görev
              </span>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Laboratuvarı kapat"
              className="w-8 h-8 rounded-xl flex items-center justify-center hover:bg-[var(--bg-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1.5 overflow-x-auto pb-1.5 mb-4 border-b border-[var(--border-default)]">
          {LAB_TABS.map((t) => {
            const active = tab === t.id
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`shrink-0 inline-flex items-center gap-1.5 py-1.5 px-2.5 rounded-xl text-[11px] font-bold transition-all ${
                  active
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'bg-[var(--bg-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                <span
                  className={`px-1.5 py-0.2 rounded text-[9px] font-black ${
                    active
                      ? 'bg-white/20 text-white'
                      : t.group === 'Mat'
                        ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                        : 'bg-purple-500/15 text-purple-600 dark:text-purple-400'
                  }`}
                >
                  {t.group}
                </span>
                {t.label}
              </button>
            )
          })}
        </div>

        {tab === 'slope' && <SlopeLab onSolve={handleSolve} />}
        {tab === 'sqrt' && <SqrtLab onSolve={handleSolve} />}
        {tab === 'data' && <DataLab onSolve={handleSolve} />}
        {tab === 'genetics' && <GeneticsLab onSolve={handleSolve} />}
        {tab === 'lever' && <LeverLab onSolve={handleSolve} />}
        {tab === 'pressure' && <PressureLab onSolve={handleSolve} />}
        {tab === 'seasons' && <SeasonsLab onSolve={handleSolve} />}
      </div>
    </div>
  )
}
