import { CheckCircle2, Lightbulb, RotateCcw, Sparkles, Target } from 'lucide-react'

export interface LabChallenge {
  id: string
  prompt: string
  solved: boolean
}

export function LabPresetBar({
  presets,
  onReset,
}: {
  presets: { label: string; onClick: () => void }[]
  onReset: () => void
}) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] mr-0.5">
        Senaryo:
      </span>
      {presets.map((p) => (
        <button
          key={p.label}
          type="button"
          onClick={p.onClick}
          className="px-2 py-1 rounded-lg text-[11px] font-semibold bg-[var(--bg-subtle)] hover:bg-emerald-500/15 hover:text-emerald-600 dark:hover:text-emerald-400 text-[var(--text-primary)] border border-[var(--border-default)] transition-colors"
        >
          {p.label}
        </button>
      ))}
      <button
        type="button"
        onClick={onReset}
        title="Varsayılana sıfırla"
        className="ml-auto inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors"
      >
        <RotateCcw size={12} />
        Sıfırla
      </button>
    </div>
  )
}

export function LabChallengeCard({
  challenge,
  onNext,
}: {
  challenge: LabChallenge
  onNext: () => void
}) {
  return (
    <div
      className={`rounded-2xl p-3 border transition-all flex items-center justify-between gap-2.5 ${
        challenge.solved
          ? 'bg-emerald-500/12 border-emerald-500/40'
          : 'bg-amber-500/8 border-amber-500/25'
      }`}
    >
      <div className="flex items-start gap-2 min-w-0">
        {challenge.solved ? (
          <CheckCircle2 size={16} className="text-emerald-500 shrink-0 mt-0.5" />
        ) : (
          <Target size={16} className="text-amber-500 shrink-0 mt-0.5" />
        )}
        <div className="min-w-0">
          <p className="text-[10px] font-extrabold uppercase tracking-wider text-[var(--text-muted)]">
            {challenge.solved ? 'Görev Tamamlandı!' : 'Hedefi Yakala'}
          </p>
          <p className="text-xs font-bold text-[var(--text-primary)] leading-snug">
            {challenge.prompt}
          </p>
        </div>
      </div>
      <button
        type="button"
        onClick={onNext}
        className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-bold transition-colors ${
          challenge.solved
            ? 'bg-emerald-600 text-white hover:bg-emerald-700'
            : 'bg-[var(--bg-surface)] border border-[var(--border-default)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
        }`}
      >
        <Sparkles size={12} />
        {challenge.solved ? 'Sonraki' : 'Değiştir'}
      </button>
    </div>
  )
}

export function LabHintBox({ text }: { text: string }) {
  return (
    <div className="rounded-xl bg-[var(--bg-subtle)]/80 border border-[var(--border-default)] px-3 py-2 flex items-start gap-2 text-[11px] text-[var(--text-muted)]">
      <Lightbulb size={14} className="text-indigo-500 shrink-0 mt-0.5" />
      <span className="leading-relaxed">{text}</span>
    </div>
  )
}
