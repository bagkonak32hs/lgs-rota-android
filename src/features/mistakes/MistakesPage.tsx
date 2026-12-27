import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Filter, Play, CheckCircle2, ChevronDown, Dna, Sparkles, CalendarClock, Printer } from 'lucide-react'
import { Card } from '@components/ui/Card'
import { useStudentStore } from '@app/stores/studentStore'
import { supabase as _supabase } from '@storage/supabase/client'
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const sb = _supabase as any
import { questionRepository } from '@storage/supabase/SupabaseQuestionRepository'
import { FullscreenLoader } from '@components/ui/FullscreenLoader'
import type { MistakeRecord, Question, MistakeType } from '@core/types'
import { cn } from '@utils/cn'

const MISTAKE_LABELS: Record<MistakeType, string> = {
  knowledge_gap: 'Kavram Eksikliği',
  calculation_error: 'İşlem Hatası',
  careless: 'Dikkat Hatası',
  misread: 'Dikkat / Okuma Hatası',
  time_pressure: 'Süre Baskısı',
  concept_confusion: 'Kavram Karışıklığı',
  formula_forgotten: 'Formül Unutma',
  interpretation: 'Yorum Hatası',
  inference: 'Çıkarım Hatası',
  strategy: 'Strateji Hatası',
  unknown: 'Bilmiyordum',
}

const MISTAKE_COLORS: Partial<Record<MistakeType, string>> = {
  knowledge_gap: 'bg-red-500/12 text-red-600 dark:text-red-300 border border-red-500/20',
  calculation_error: 'bg-orange-500/12 text-orange-600 dark:text-orange-300 border border-orange-500/20',
  careless: 'bg-amber-500/12 text-amber-600 dark:text-amber-300 border border-amber-500/20',
  misread: 'bg-amber-500/12 text-amber-600 dark:text-amber-300 border border-amber-500/20',
  time_pressure: 'bg-sky-500/12 text-sky-600 dark:text-sky-300 border border-sky-500/20',
  concept_confusion: 'bg-purple-500/12 text-purple-600 dark:text-purple-300 border border-purple-500/20',
  formula_forgotten: 'bg-pink-500/12 text-pink-600 dark:text-pink-300 border border-pink-500/20',
  unknown: 'bg-slate-500/12 text-slate-600 dark:text-slate-300 border border-slate-500/20',
}

interface MistakeWithQuestion {
  record: MistakeRecord
  question: Question | undefined
}

type FilterMode = 'all' | MistakeType

export default function MistakesPage() {
  const navigate = useNavigate()
  const profile = useStudentStore((s) => s.profile)
  const [items, setItems] = useState<MistakeWithQuestion[]>([])
  const [filter, setFilter] = useState<FilterMode>('all')
  const [dueFilter, setDueFilter] = useState<'all' | 'today' | 'soon' | 'later'>('all')
  const [showFilter, setShowFilter] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!profile) return
    loadMistakes(profile.id).then((data) => {
      setItems(data)
      setLoading(false)
    })
  }, [profile])

  if (!profile || loading) return <FullscreenLoader message="Yanlışlar yükleniyor..." />

  const now = Date.now()
  const threeDaysMs = 3 * 24 * 60 * 60 * 1000
  const dueTodayCount = items.filter((i) => !i.record.isSolved && (i.record.nextReviewAt ?? 0) <= now).length
  const dueSoonCount = items.filter(
    (i) => !i.record.isSolved && (i.record.nextReviewAt ?? 0) > now && (i.record.nextReviewAt ?? 0) <= now + threeDaysMs
  ).length
  const dueLaterCount = items.filter(
    (i) => !i.record.isSolved && (i.record.nextReviewAt ?? 0) > now + threeDaysMs
  ).length

  const typeFiltered = filter === 'all' ? items : items.filter((i) => i.record.type === filter)
  const filtered = typeFiltered.filter((i) => {
    if (dueFilter === 'all') return true
    const nextAt = i.record.nextReviewAt ?? 0
    if (dueFilter === 'today') return !i.record.isSolved && nextAt <= now
    if (dueFilter === 'soon') return !i.record.isSolved && nextAt > now && nextAt <= now + threeDaysMs
    return !i.record.isSolved && nextAt > now + threeDaysMs
  })
  const unsolved = items.filter((i) => !i.record.isSolved)
  const mistakeTypes = [...new Set(items.map((i) => i.record.type))] as MistakeType[]

  async function handlePrintWorksheet() {
    const printable = filtered.filter((i) => i.question).slice(0, 25)
    if (printable.length === 0) return
    const escapeHtml = (s: string) =>
      s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    const rows = printable
      .map((item, idx) => {
        const q = item.question!
        const opts = (q.options ?? [])
          .map((o) => `<li><strong>${escapeHtml(o.id)})</strong> ${escapeHtml(o.text)}</li>`)
          .join('')
        return `<div class="q-block"><p class="q-title">${idx + 1}. ${escapeHtml(q.content.text)}</p><ul class="opts">${opts}</ul></div>`
      })
      .join('')
    const answers = printable
      .map((item, idx) => {
        const ans = Array.isArray(item.question!.correctAnswer)
          ? item.question!.correctAnswer[0]
          : item.question!.correctAnswer
        return `<span><strong>${idx + 1}:</strong> ${escapeHtml(String(ans))}</span>`
      })
      .join(' · ')
    const html = `<!doctype html><html lang="tr"><head><meta charset="utf-8"/><title>LGS Rota - Yanlış Defteri Çalışma Kağıdı</title><style>body{font-family:system-ui,-apple-system,sans-serif;padding:28px;color:#0f172a;line-height:1.5}h1{font-size:20px;margin:0 0 4px}p.sub{color:#475569;font-size:12px;margin:0 0 20px}.q-block{margin-bottom:18px;page-break-inside:avoid;border-bottom:1px solid #e2e8f0;padding-bottom:12px}.q-title{font-weight:600;margin:0 0 8px}.opts{list-style:none;padding:0;margin:0;display:grid;grid-template-columns:1fr 1fr;gap:4px 16px;font-size:14px}.key{margin-top:24px;padding:12px;background:#f8fafc;border:1px solid #cbd5e1;border-radius:8px;font-size:13px}</style></head><body><h1>LGS Rota — Yanlış Defteri Çalışma Kağıdı</h1><p class="sub">${printable.length} Soru · ${new Date().toLocaleDateString('tr-TR')}</p>${rows}<div class="key"><strong>Cevap Anahtarı:</strong> ${answers}</div><script>window.onload=()=>window.print();</script></body></html>`
    const { printOrShareHtml } = await import('@platform/index')
    await printOrShareHtml({
      title: 'LGS Rota - Yanlış Defteri Çalışma Kağıdı',
      html,
      fileName: 'lgs-rota-yanlis-defteri.html',
    })
  }

  function startPractice() {
    const ids = filtered
      .filter((i) => !i.record.isSolved && i.question)
      .map((i) => i.record.questionId)
      .slice(0, 20)
    if (ids.length === 0) return
    navigate(`/quiz/wrong_review?questionIds=${ids.join(',')}`)
  }

  return (
    <div className="p-4 md:p-6 max-w-2xl mx-auto pb-24 lg:pb-8">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <h1
          className="text-3xl font-black text-(--text-primary) tracking-tight"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          Yanlışlarım
        </h1>
        <p className="text-(--text-muted) text-sm mt-1 tabular-nums">
          {unsolved.length} çözülmemiş yanlış
        </p>
        <p className="text-(--text-muted) text-xs mt-1">Bir soruyu iki farklı günde doğru çözünce kapanır.</p>
      </motion.div>

      {/* Action row */}
      <div className="flex gap-2.5 mt-5">
        <button
          onClick={startPractice}
          disabled={unsolved.length === 0}
          className="flex-1 flex items-center justify-center gap-2 py-3 rounded-2xl bg-gradient-to-r from-[var(--color-primary-500)] to-[var(--color-primary-600)] text-white font-bold text-sm disabled:opacity-40 disabled:cursor-not-allowed hover:brightness-105 active:scale-[0.985] transition-all shadow-[0_4px_16px_rgba(99,102,241,0.3)]"
        >
          <Play size={16} fill="white" />
          Yanlışları Tekrar Et
        </button>
        <button
          onClick={() => setShowFilter(!showFilter)}
          className={cn(
            'flex items-center gap-1.5 px-4 py-3 rounded-2xl font-semibold text-sm border transition-all active:scale-[0.985]',
            showFilter
              ? 'border-[var(--color-primary-400)]/60 bg-[var(--color-primary-500)]/12 text-[var(--color-primary-400)]'
              : 'border-(--border-default) text-(--text-muted) bg-(--bg-surface) hover:border-[var(--color-primary-400)]/40'
          )}
        >
          <Filter size={14} />
          Filtre
          <ChevronDown size={12} className={cn('transition-transform', showFilter && 'rotate-180')} />
        </button>
        <button
          type="button"
          onClick={handlePrintWorksheet}
          disabled={filtered.filter((i) => i.question).length === 0}
          title="Çalışma Kağıdı Yazdır / PDF"
          className="flex items-center gap-1.5 px-3.5 py-3 rounded-2xl font-semibold text-sm border border-(--border-default) text-(--text-muted) bg-(--bg-surface) hover:border-indigo-400/50 hover:text-(--text-primary) disabled:opacity-40 transition-all"
        >
          <Printer size={14} />
          <span className="hidden sm:inline">Yazdır</span>
        </button>
      </div>

      {/* Akıllı Tekrar Takvimi (Unutma Eğrisi) */}
      {unsolved.length > 0 && (
        <div className="mt-4 rounded-2xl border border-(--border-default) bg-(--bg-surface) p-3.5">
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-(--text-primary)">
              <CalendarClock size={14} className="text-indigo-500" />
              Akıllı Tekrar Takvimi
            </div>
            {dueFilter !== 'all' && (
              <button
                type="button"
                onClick={() => setDueFilter('all')}
                className="text-[11px] font-semibold text-indigo-500 hover:underline"
              >
                Tümünü Göster
              </button>
            )}
          </div>
          <div className="grid grid-cols-3 gap-2">
            {[
              { id: 'today' as const, label: 'Bugün Tekrar Et', count: dueTodayCount, cls: 'border-rose-500/25 bg-rose-500/8 text-rose-600 dark:text-rose-300' },
              { id: 'soon' as const, label: '3 Gün İçinde', count: dueSoonCount, cls: 'border-amber-500/25 bg-amber-500/8 text-amber-600 dark:text-amber-300' },
              { id: 'later' as const, label: '7+ Gün Sonra', count: dueLaterCount, cls: 'border-emerald-500/25 bg-emerald-500/8 text-emerald-600 dark:text-emerald-300' },
            ].map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => setDueFilter((prev) => (prev === b.id ? 'all' : b.id))}
                className={cn(
                  'rounded-xl border p-2 text-left transition-all',
                  b.cls,
                  dueFilter === b.id && 'ring-2 ring-indigo-500'
                )}
              >
                <div className="text-base font-black leading-none">{b.count}</div>
                <div className="mt-1 text-[10px] font-semibold opacity-90">{b.label}</div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 2. Hata DNA'sı & Altın Isınma Testi */}
      {items.length > 0 && (() => {
        const counts = new Map<MistakeType, number>()
        for (const it of items) {
          counts.set(it.record.type, (counts.get(it.record.type) ?? 0) + 1)
        }
        const topTraps = [...counts.entries()]
          .sort((a, b) => b[1] - a[1])
          .slice(0, 3)
        const topTrapType = topTraps[0]?.[0]
        const goldenIds = [
          ...unsolved.filter((i) => i.record.type === topTrapType && i.question).map((i) => i.record.questionId),
          ...unsolved.filter((i) => i.record.type !== topTrapType && i.question).map((i) => i.record.questionId),
        ].slice(0, 15)

        return (
          <Card variant="bordered" className="mt-4">
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <div className="flex items-center gap-2">
                <Dna size={16} className="text-amber-500" />
                <span className="text-sm font-black text-(--text-primary)">
                  Hata DNA'sı · En Çok Düştüğün Tuzaklar
                </span>
              </div>
              {goldenIds.length > 0 && (
                <button
                  onClick={() => navigate(`/quiz/wrong_review?questionIds=${goldenIds.join(',')}`)}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-500 text-white text-xs font-bold hover:bg-amber-400 transition-colors shrink-0"
                >
                  <Sparkles size={12} />
                  Altın Isınma ({goldenIds.length})
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {topTraps.map(([type, count], idx) => {
                const pct = Math.round((count / items.length) * 100)
                return (
                  <div key={type} className="rounded-xl bg-(--bg-subtle) px-3 py-2">
                    <p className="text-[10px] font-bold text-(--text-faint)">#{idx + 1} Tuzak</p>
                    <p className="text-xs font-bold text-(--text-primary) truncate">
                      {MISTAKE_LABELS[type] ?? type}
                    </p>
                    <p className="text-[11px] font-black text-amber-600 dark:text-amber-400 tabular-nums">
                      %{pct} ({count} soru)
                    </p>
                  </div>
                )
              })}
            </div>
          </Card>
        )
      })()}

      {/* Filter options */}
      <AnimatePresence>
        {showFilter && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="flex flex-wrap gap-2 mt-3">
              <FilterChip label="Tümü" active={filter === 'all'} onClick={() => setFilter('all')} />
              {mistakeTypes.map((t) => (
                <FilterChip
                  key={t}
                  label={MISTAKE_LABELS[t]}
                  active={filter === t}
                  onClick={() => setFilter(t)}
                />
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* List */}
      <div className="mt-5 space-y-3">
        {filtered.length === 0 && (
          <div className="text-center py-12">
            <p className="text-4xl mb-3">🎉</p>
            <p className="font-bold text-(--text-primary)">Harika! Yanlış yok</p>
            <p className="text-sm text-(--text-muted) mt-1">Bu filtrede hiç yanlışın bulunmuyor</p>
          </div>
        )}
        {filtered.map((item, i) => (
          <MistakeCard
            key={item.record.id}
            item={item}
            index={i}
            onPractice={() => navigate(item.record.topicId ? `/quiz/topic?topicId=${item.record.topicId}` : `/quiz/wrong_review?questionIds=${item.record.questionId}`)}
          />
        ))}
      </div>
    </div>
  )
}

function FilterChip({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'px-3 py-1.5 rounded-xl text-xs font-semibold border-2 transition-all',
        active
          ? 'border-(--color-primary-400) bg-(--color-primary-100) text-(--color-primary-800)'
          : 'border-(--border-subtle) text-(--text-muted) bg-(--bg-surface)'
      )}
    >
      {label}
    </button>
  )
}

function MistakeCard({
  item,
  index,
  onPractice,
}: {
  item: MistakeWithQuestion
  index: number
  onPractice: () => void
}) {
  const { record, question } = item
  const colorClass = MISTAKE_COLORS[record.type] ?? 'bg-gray-100 text-gray-700'
  const dueDate = new Date(record.nextReviewAt)
  const isDue = record.nextReviewAt <= Date.now()

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.04 }}
    >
      <Card variant={record.isSolved ? 'bordered' : 'default'} className={record.isSolved ? 'opacity-60' : ''}>
        <div className="flex gap-3">
          {/* Status dot */}
          <div className="pt-0.5 shrink-0">
            {record.isSolved ? (
              <CheckCircle2 size={18} className="text-green-500" />
            ) : (
              <div className={cn(
                'w-4.5 h-4.5 rounded-full border-2',
                isDue ? 'border-red-400 bg-red-100' : 'border-(--border-default) bg-(--bg-subtle)'
              )} />
            )}
          </div>

          <div className="flex-1 min-w-0">
            {/* Question text */}
            <p className="text-sm font-semibold text-(--text-primary) leading-relaxed">
              {question?.content.text ?? 'Soru bulunamadı'}
            </p>

            <div className="flex flex-wrap items-center gap-2 mt-2">
              {/* Mistake type badge */}
              <span className={cn('text-[10px] font-bold px-2 py-0.5 rounded-lg', colorClass)}>
                {MISTAKE_LABELS[record.type]}
              </span>
              {/* Review count */}
              <span className="text-[10px] text-(--text-faint)">
                {record.reviewCount}× çalışıldı
              </span>
              {/* Due date */}
              {!record.isSolved && (
                <span className={cn('text-[10px] font-semibold', isDue ? 'text-red-500' : 'text-(--text-faint)')}>
                  {isDue ? 'Tekrar zamanı!' : `${dueDate.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' })}'de tekrar`}
                </span>
              )}
            </div>
          </div>

          {!record.isSolved && (
            <button
              onClick={onPractice}
              className="shrink-0 w-9 h-9 rounded-2xl bg-(--color-primary-100) text-(--color-primary-700) flex items-center justify-center hover:bg-(--color-primary-200) transition-colors"
            >
              <Play size={14} fill="currentColor" />
            </button>
          )}
        </div>
      </Card>
    </motion.div>
  )
}

async function loadMistakes(studentId: string): Promise<MistakeWithQuestion[]> {
  const { data: rows } = await sb
    .from('mistake_records')
    .select('*')
    .eq('student_id', studentId)
    .order('next_review_at', { ascending: true })

  if (!rows?.length) return []

  const records: MistakeRecord[] = (rows as Record<string, unknown>[]).map((r) => ({
    id:                  r.id as string,
    studentId:           r.student_id as string,
    questionId:          r.question_id as string,
    subjectCode:         r.subject_code as MistakeRecord['subjectCode'],
    topicId:             r.topic_id as string,
    type:                r.type as MistakeRecord['type'],
    notes:               r.notes as string | undefined,
    lastEncounteredAt:   new Date(r.last_encountered_at as string).getTime(),
    nextReviewAt:        new Date(r.next_review_at as string).getTime(),
    reviewCount:         (r.review_count as number) ?? 0,
    consecutiveCorrect:  (r.consecutive_correct as number) ?? 0,
    isSolved:            (r.is_solved as boolean) ?? false,
  }))

  const questionIds = [...new Set(records.map((r) => r.questionId))]
  const questions = await questionRepository.getByIds(questionIds)
  const qMap = new Map(questions.map((q) => [q.id, q]))

  return records.map((record) => ({ record, question: qMap.get(record.questionId) }))
}
