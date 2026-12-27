import { useNavigate } from 'react-router-dom'
import { ArrowRight, Compass } from 'lucide-react'
import type { TestReview } from '@engines/coach/supervisor'

/** Test ve deneme sonunda koçun kısa değerlendirmesi */
export function CoachReview({ review }: { review: TestReview }) {
  const navigate = useNavigate()
  return (
    <section aria-label="Koçunun değerlendirmesi" className="mb-6 p-4 rounded-2xl border border-[var(--color-primary-500)]/30 bg-[var(--color-primary-500)]/8">
      <p className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--color-primary-500)] mb-1"><Compass size={13} /> Koçunun değerlendirmesi</p>
      {review.lines.map((line) => <p key={line} className="text-sm text-[var(--text-primary)] leading-relaxed mt-1">{line}</p>)}
      {review.action && (
        <button
          onClick={() => navigate(review.action!.route)}
          className="mt-3 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--color-primary-600)] text-white text-sm font-bold hover:brightness-105 active:scale-[0.98] transition-all"
        >
          {review.action.label} <ArrowRight size={15} />
        </button>
      )}
    </section>
  )
}
