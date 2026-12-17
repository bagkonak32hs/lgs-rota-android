import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, X, BookOpen, HelpCircle, ArrowRight } from 'lucide-react'
import { CURRICULUM_DATA } from '@data/curriculum'
import { useStudentStore } from '@app/stores/studentStore'
import { questionRepository } from '@storage/supabase/SupabaseQuestionRepository'
import type { Question, SubjectCode } from '@core/types'
import { SubjectIcon } from '@components/ui/SubjectIcon'

interface GlobalSearchModalProps {
  open: boolean
  onClose: () => void
}

interface TopicHit {
  topicId: string
  topicName: string
  unitName: string
  subjectCode: SubjectCode
  subjectName: string
  outcomeMatch?: string
}

export function GlobalSearchModal({ open, onClose }: GlobalSearchModalProps) {
  const navigate = useNavigate()
  const profile = useStudentStore((s) => s.profile)
  const [query, setQuery] = useState('')
  const [questionHits, setQuestionHits] = useState<Question[]>([])

  const allTopics = useMemo<TopicHit[]>(() => {
    const grade = profile?.grade ?? 8
    const gradeData = CURRICULUM_DATA.find((g) => g.grade === grade)
    if (!gradeData) return []
    const hits: TopicHit[] = []
    for (const sub of gradeData.subjects) {
      sub.units.forEach((u, ui) => {
        u.topics.forEach((t, ti) => {
          const topicId = `${grade}-${sub.code}-u${ui + 1}-t${ti + 1}`
          const outcomeText = [
            ...(t.outcomes ?? []),
            ...(t.outcomeCodes ?? []),
          ].join(' · ')
          hits.push({
            topicId,
            topicName: t.name,
            unitName: u.name,
            subjectCode: sub.code as SubjectCode,
            subjectName: sub.name,
            outcomeMatch: outcomeText,
          })
        })
      })
    }
    return hits
  }, [profile?.grade])

  const topicHits = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return allTopics.slice(0, 6)
    return allTopics
      .filter(
        (t) =>
          t.topicName.toLowerCase().includes(q) ||
          t.unitName.toLowerCase().includes(q) ||
          t.subjectName.toLowerCase().includes(q) ||
          (t.outcomeMatch?.toLowerCase().includes(q) ?? false)
      )
      .slice(0, 8)
  }, [allTopics, query])

  useEffect(() => {
    if (!open) return
    const q = query.trim()
    if (q.length < 3) {
      setQuestionHits([])
      return
    }
    let cancelled = false
    const t = setTimeout(() => {
      questionRepository
        .getFiltered({ search: q, grade: profile?.grade ?? 8, limit: 5 })
        .then((res) => {
          if (!cancelled) setQuestionHits(res)
        })
        .catch(() => {})
    }, 220)
    return () => {
      cancelled = true
      clearTimeout(t)
    }
  }, [open, query, profile?.grade])

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-[1060] flex items-start justify-center pt-16 sm:pt-24 px-4"
      role="dialog"
      aria-modal="true"
      aria-label="Global Arama"
    >
      <div
        className="fixed inset-0 bg-black/55 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="relative w-full max-w-xl rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-default)] shadow-[var(--shadow-xl)] overflow-hidden">
        {/* Input */}
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[var(--border-default)]">
          <Search size={17} className="text-[var(--color-primary-400)] shrink-0" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Konu, kazanım kodu (ör. M.8.1.2) veya soru ara..."
            className="flex-1 bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-faint)] outline-none"
          />
          <button
            onClick={onClose}
            aria-label="Aramayı kapat"
            className="w-7 h-7 rounded-lg flex items-center justify-center text-[var(--text-faint)] hover:bg-[var(--bg-subtle)]"
          >
            <X size={15} />
          </button>
        </div>

        {/* Results */}
        <div className="max-h-[60vh] overflow-y-auto p-3 space-y-4">
          {topicHits.length > 0 && (
            <div>
              <p className="text-[10px] font-black uppercase tracking-wider text-[var(--text-faint)] px-2 mb-1.5">
                Konular & Kazanımlar
              </p>
              <div className="space-y-1">
                {topicHits.map((t) => (
                  <button
                    key={t.topicId}
                    onClick={() => {
                      onClose()
                      navigate(`/topic/${t.topicId}`)
                    }}
                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-[var(--bg-subtle)] transition-colors text-left"
                  >
                    <SubjectIcon code={t.subjectCode} size={18} />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-[var(--text-primary)] leading-snug">{t.topicName}</p>
                      <p className="text-[11px] text-[var(--text-muted)] leading-snug">
                        {t.subjectName} · {t.unitName}
                      </p>
                    </div>
                    <ArrowRight size={13} className="text-[var(--text-faint)] shrink-0" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {questionHits.length > 0 && (
            <div>
              <p className="text-[10px] font-black uppercase tracking-wider text-[var(--text-faint)] px-2 mb-1.5">
                Sorular
              </p>
              <div className="space-y-1">
                {questionHits.map((q) => (
                  <button
                    key={q.id}
                    onClick={() => {
                      onClose()
                      navigate(`/quiz/search?questionIds=${q.id}`)
                    }}
                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-[var(--bg-subtle)] transition-colors text-left"
                  >
                    <HelpCircle size={16} className="text-indigo-400 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-[var(--text-primary)] line-clamp-2 leading-snug">{q.content.text}</p>
                      <p className="text-[10px] text-[var(--text-faint)] uppercase">{q.subjectCode}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {topicHits.length === 0 && questionHits.length === 0 && (
            <div className="py-8 text-center">
              <BookOpen size={24} className="mx-auto text-[var(--text-faint)] mb-2" />
              <p className="text-xs text-[var(--text-muted)]">Sonuç bulunamadı.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
