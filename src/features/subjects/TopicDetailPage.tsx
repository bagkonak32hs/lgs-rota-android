import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  ArrowLeft,
  Play,
  BookOpen,
  Target,
  Star,
  Clock,
  CheckCircle2,
  XCircle,
  PlayCircle,
  AlertCircle,
  Zap,
  Layers,
  X,
  FlaskConical,
} from 'lucide-react'
import { Button } from '@components/ui/Button'
import { InteractiveMiniLabModal } from '@components/ui/InteractiveMiniLabModal'
import { Card } from '@components/ui/Card'
import { ProgressRing } from '@components/ui/ProgressRing'
import { useStudentStore } from '@app/stores/studentStore'
import { curriculumService } from '@engines/curriculum/CurriculumService'
import { studentRepository } from '@storage/supabase/SupabaseStudentRepository'
import { questionRepository } from '@storage/supabase/SupabaseQuestionRepository'
import { supabase as _supabase } from '@storage/supabase/client'
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const sb = _supabase as any
import type { Topic, Subject, Unit, TopicMastery } from '@core/types'
import { FullscreenLoader } from '@components/ui/FullscreenLoader'
import { MASTERY_THRESHOLDS } from '@core/config'
import { getTopicVideoId } from '@data/topicVideos'
import { getTopicSummary } from '@data/topicSummaries'
import type { TopicSummary } from '@data/topicSummaries'

export default function TopicDetailPage() {
  const { topicId } = useParams<{ topicId: string }>()
  const navigate = useNavigate()
  const profile = useStudentStore((s) => s.profile)

  const [topic, setTopic] = useState<Topic | null>(null)
  const [subject, setSubject] = useState<Subject | null>(null)
  const [unit, setUnit] = useState<Unit | null>(null)
  const [mastery, setMastery] = useState<TopicMastery | null>(null)
  const [questionCount, setQuestionCount] = useState(0)
  const [recentSessions, setRecentSessions] = useState<Array<{ id: string; score: number; total: number; date: string }>>([])
  const [mistakeStats, setMistakeStats] = useState<Array<{ type: string; count: number }>>([])
  const [loading, setLoading] = useState(true)
  const [flashcardsOpen, setFlashcardsOpen] = useState(false)
  const [miniLabOpen, setMiniLabOpen] = useState(false)

  useEffect(() => {
    if (!topicId || !profile) return
    loadData()
  }, [topicId, profile])

  async function loadData() {
    if (!topicId || !profile) return
    const topicData = await curriculumService.getTopicById(topicId)
    if (!topicData) {
      navigate(-1)
      return
    }

    const unitData = await curriculumService
      .getUnitsForSubject(topicData.unitId.replace(/-u\d+$/, ''))
      .then((units) => units.find((u) => u.id === topicData.unitId))
      .catch(() => undefined)

    const subjectId = topicData.unitId.replace(/-u\d+$/, '')
    const subjectData = await curriculumService
      .getSubjectsForGrade(profile.grade)
      .then((ss) => ss.find((s) => s.id === subjectId))

    const [masteryData, count, sessRes, misRes] = await Promise.all([
      studentRepository.getTopicMastery(profile.id, topicId),
      questionRepository.count({ topicId }),
      sb.from('quiz_sessions')
        .select('id, score, question_ids, started_at')
        .eq('student_id', profile.id)
        .eq('topic_id', topicId)
        .order('started_at', { ascending: false })
        .limit(3),
      sb.from('mistake_records')
        .select('type')
        .eq('student_id', profile.id)
        .eq('topic_id', topicId)
        .eq('is_solved', false),
    ])

    const sessionsList = ((sessRes?.data ?? []) as Array<Record<string, unknown>>).map((r) => ({
      id: r.id as string,
      score: (r.score as number) ?? 0,
      total: ((r.question_ids as string[]) ?? []).length,
      date: new Date(r.started_at as string).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' }),
    }))
    const countsByType: Record<string, number> = {}
    for (const m of ((misRes?.data ?? []) as Array<Record<string, string>>)) {
      const t = m.type ?? 'knowledge_gap'
      countsByType[t] = (countsByType[t] ?? 0) + 1
    }

    setTopic(topicData)
    setSubject(subjectData ?? null)
    setUnit(unitData ?? null)
    setMastery(masteryData ?? null)
    setQuestionCount(count)
    setRecentSessions(sessionsList)
    setMistakeStats(Object.entries(countsByType).map(([type, c]) => ({ type, count: c })))
    setLoading(false)
  }

  if (!profile || loading) return <FullscreenLoader message="Konu yükleniyor..." />
  if (!topic) return null

  const score = mastery?.score ?? 0
  const level = getMasteryLevel(score)
  const nextReviewDue = mastery?.nextReviewAt && mastery.nextReviewAt <= Date.now()
  const videoId = getTopicVideoId(topic.name, topic.id)
  const summary = getTopicSummary(topic.name, topic.id)
  const subjectColor = subject?.color ?? 'var(--color-primary-500)'

  return (
    <div className="pb-24 lg:pb-10">
      {/* Header */}
      <div
        className="sticky top-0 z-10 px-4 py-3 border-b border-[var(--border-default)] backdrop-blur-md"
        style={{ background: subject ? `${subject.color}12` : 'var(--bg-base)' }}
      >
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate(-1)}
            aria-label="Geri dön"
            className="w-9 h-9 rounded-xl flex items-center justify-center hover:bg-[var(--bg-subtle)] transition-colors shrink-0"
          >
            <ArrowLeft size={18} className="text-[var(--text-primary)]" />
          </button>
          <div className="flex-1 min-w-0">
            <p className="text-xs text-[var(--text-muted)] leading-snug">
              {subject?.name} › {unit?.name}
            </p>
            <h1 className="font-black text-[var(--text-primary)] leading-snug">
              {topic.name}
            </h1>
          </div>
        </div>
      </div>

      {/* Two-column layout on desktop */}
      <div className="max-w-[1200px] mx-auto lg:grid lg:grid-cols-[1fr_380px] xl:grid-cols-[1fr_440px] lg:gap-6 lg:px-6 lg:py-5 lg:items-start">

        {/* Left: mastery card + buttons + outcomes */}
        <div className="px-4 lg:px-0 py-5 space-y-4">
          {/* Mastery card */}
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <Card variant={score > 0 ? 'raised' : 'default'}>
              <div className="flex items-center gap-5">
                <ProgressRing
                  value={score}
                  size={72}
                  strokeWidth={6}
                  color={subjectColor}
                  label={`${score}%`}
                  sublabel="Ustalık"
                />
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <Star
                      size={14}
                      fill={score >= MASTERY_THRESHOLDS.master ? 'currentColor' : 'none'}
                      className={score >= MASTERY_THRESHOLDS.master ? 'text-amber-500' : 'text-[var(--text-faint)]'}
                    />
                    <span className={`text-sm font-bold ${level.color}`}>{level.label}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-[var(--text-muted)]">
                    {mastery && (
                      <>
                        <div className="flex items-center gap-1.5">
                          <CheckCircle2 size={11} className="text-green-500" />
                          <span>{mastery.correctAttempts} doğru</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <XCircle size={11} className="text-red-500" />
                          <span>{mastery.totalAttempts - mastery.correctAttempts} yanlış</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Clock size={11} />
                          <span>{mastery.totalAttempts} deneme</span>
                        </div>
                      </>
                    )}
                    <div className="flex items-center gap-1.5">
                      <BookOpen size={11} />
                      <span>{questionCount} soru var</span>
                    </div>
                  </div>
                  {nextReviewDue && (
                    <div className="mt-2 text-[11px] font-semibold text-amber-600 bg-amber-50 rounded-lg px-2 py-1 inline-block">
                      Tekrar zamanı geldi!
                    </div>
                  )}
                </div>
              </div>
            </Card>
          </motion.div>

          {/* Konu özeti kartı */}
          {summary && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.08 }}
            >
              <TopicSummaryCard summary={summary} color={subjectColor} />
            </motion.div>
          )}

          {/* Action buttons */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="grid grid-cols-2 gap-3"
          >
            <Button
              size="lg"
              leftIcon={<Play size={16} />}
              onClick={() => navigate(`/quiz/topic?topicId=${topic.id}`)}
              disabled={questionCount === 0}
            >
              {score === 0 ? 'Başla' : 'Tekrar Et'}
            </Button>
            <Button
              size="lg"
              variant="secondary"
              leftIcon={<Target size={16} />}
              onClick={() => navigate(`/quiz/topic?topicId=${topic.id}&mode=practice`)}
              disabled={questionCount === 0}
            >
              Alıştırma
            </Button>
          </motion.div>

          {/* Hız Maratonu & Tekrar Kartları */}
          <div className="grid grid-cols-2 gap-3">
            <Button
              size="md"
              variant="secondary"
              leftIcon={<Zap size={15} className="text-amber-500" />}
              onClick={() => navigate(`/quiz/topic?topicId=${topic.id}&mode=sprint`)}
              disabled={questionCount === 0}
            >
              10 Dk Hız Maratonu
            </Button>
            <Button
              size="md"
              variant="secondary"
              leftIcon={<Layers size={15} className="text-indigo-500" />}
              onClick={() => setFlashcardsOpen(true)}
              disabled={!summary && topic.outcomes.length === 0}
            >
              Tekrar Kartları
            </Button>
          </div>

          {flashcardsOpen && (
            <FlashcardsModal
              topicName={topic.name}
              summary={summary}
              outcomes={topic.outcomes}
              color={subjectColor}
              onClose={() => setFlashcardsOpen(false)}
            />
          )}

          {/* 3. Matematik & Fen Mini Laboratuvarı */}
          <Button
            size="md"
            variant="secondary"
            fullWidth
            leftIcon={<FlaskConical size={15} className="text-emerald-500" />}
            onClick={() => setMiniLabOpen(true)}
          >
            İnteraktif Mini Laboratuvar (Mat &amp; Fen)
          </Button>
          <InteractiveMiniLabModal
            open={miniLabOpen}
            onClose={() => setMiniLabOpen(false)}
            defaultTab={subject?.code === 'fen' ? 'genetics' : 'slope'}
          />

          {questionCount === 0 && (
            <p className="text-center text-sm text-[var(--text-muted)] py-2">
              Bu konuya ait soru henüz yüklenmemiş.
            </p>
          )}

          {/* Video — mobile only (below buttons) */}
          {videoId && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 }}
              className="lg:hidden"
            >
              <TopicVideoPanel topicName={topic.name} videoId={videoId} subjectColor={subjectColor} />
            </motion.div>
          )}

          {/* Learning outcomes */}
          {topic.outcomes.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
            >
              <div className="flex items-center gap-2 mb-3">
                <BookOpen size={13} className="text-[var(--text-faint)]" />
                <span className="text-sm font-bold text-[var(--text-muted)]">Kazanımlar</span>
              </div>
              <div className="space-y-2">
                {topic.outcomes.map((outcome) => (
                  <Card key={outcome.id} variant="default">
                    <div className="flex items-start gap-3">
                      <span
                        className="px-2 py-1 rounded-lg text-[10px] font-bold text-white shrink-0 mt-0.5 tabular-nums"
                        style={{ backgroundColor: subjectColor }}
                      >
                        {outcome.code}
                      </span>
                      <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                        {outcome.description}
                      </p>
                    </div>
                  </Card>
                ))}
              </div>
            </motion.div>
          )}

          {/* Recent sessions & common mistakes */}
          {(recentSessions.length > 0 || mistakeStats.length > 0) && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              {recentSessions.length > 0 && (
                <Card variant="bordered">
                  <div className="flex items-center gap-1.5 mb-2.5">
                    <Clock size={13} className="text-[var(--color-primary-400)]" />
                    <span className="text-xs font-bold text-[var(--text-primary)]">Son Denemeler</span>
                  </div>
                  <div className="space-y-1.5">
                    {recentSessions.map((s) => (
                      <div key={s.id} className="flex items-center justify-between gap-2 text-xs">
                        <span className="text-[var(--text-muted)]">{s.date}</span>
                        <span className="font-bold text-[var(--text-primary)] tabular-nums shrink-0">
                          {s.score}/{s.total} doğru
                        </span>
                      </div>
                    ))}
                  </div>
                </Card>
              )}

              {mistakeStats.length > 0 && (
                <Card variant="bordered">
                  <div className="flex items-center gap-1.5 mb-2.5">
                    <AlertCircle size={13} className="text-rose-500" />
                    <span className="text-xs font-bold text-[var(--text-primary)]">Sık Yapılan Hatalar</span>
                  </div>
                  <div className="space-y-1.5">
                    {mistakeStats.map((m) => (
                      <div key={m.type} className="flex items-center justify-between gap-2 text-xs">
                        <span className="text-[var(--text-muted)] leading-snug">{formatMistakeLabel(m.type)}</span>
                        <span className="font-bold text-rose-500 tabular-nums shrink-0">{m.count}</span>
                      </div>
                    ))}
                  </div>
                </Card>
              )}
            </div>
          )}
        </div>

        {/* Right: Video panel — desktop only */}
        <motion.div
          initial={{ opacity: 0, x: 10 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.1 }}
          className="hidden lg:block lg:sticky lg:top-[57px] lg:py-5"
        >
          <TopicVideoPanel topicName={topic.name} videoId={videoId} subjectColor={subjectColor} />
        </motion.div>
      </div>
    </div>
  )
}

function TopicVideoPanel({
  topicName,
  videoId,
  subjectColor,
}: {
  topicName: string
  videoId: string | null
  subjectColor: string
}) {
  return (
    <div
      className="rounded-2xl overflow-hidden"
      style={{ border: '1px solid var(--border-default)', background: 'var(--bg-surface)' }}
    >
      {/* Panel header */}
      <div
        className="flex items-center gap-2.5 px-4 py-3 border-b border-[var(--border-subtle)]"
        style={{ background: `${subjectColor}0d` }}
      >
        <div
          className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
          style={{ background: `${subjectColor}22` }}
        >
          <PlayCircle size={14} style={{ color: subjectColor }} />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-xs font-bold text-[var(--text-primary)] leading-snug">{topicName}</p>
          <p className="text-[10px] text-[var(--text-muted)]">Konu Videosu</p>
        </div>
      </div>

      {/* Video or placeholder */}
      {videoId ? (
        <div className="relative w-full" style={{ paddingTop: '56.25%' }}>
          <iframe
            className="absolute inset-0 w-full h-full"
            src={`https://www.youtube.com/embed/${videoId}`}
            title={topicName}
            frameBorder="0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
        </div>
      ) : (
        <div
          className="flex flex-col items-center justify-center gap-3 py-10 px-6 text-center"
          style={{ minHeight: 180 }}
        >
          <div
            className="w-12 h-12 rounded-2xl flex items-center justify-center"
            style={{ background: `${subjectColor}18` }}
          >
            <PlayCircle size={22} style={{ color: subjectColor }} />
          </div>
          <p className="text-sm text-[var(--text-muted)]">Bu konu için video yakında eklenecek.</p>
        </div>
      )}
    </div>
  )
}

function TopicSummaryCard({ summary, color }: { summary: TopicSummary; color: string }) {
  const [open, setOpen] = useState(false)

  return (
    <div
      className="rounded-2xl overflow-hidden"
      style={{ border: '1px solid var(--border-default)', background: 'var(--bg-surface)' }}
    >
      <button
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center gap-3 px-4 py-3 text-left"
        style={{ background: open ? `${color}10` : undefined }}
      >
        <div
          className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 text-base"
          style={{ background: `${color}20` }}
        >
          📋
        </div>
        <span className="flex-1 text-sm font-bold text-(--text-primary)">Konu Özeti</span>
        <span
          className="text-xs font-semibold px-2 py-0.5 rounded-lg"
          style={{ background: `${color}18`, color }}
        >
          {open ? 'Kapat' : 'Göster'}
        </span>
      </button>

      {open && (
        <div className="px-4 pb-4 space-y-3 border-t border-(--border-subtle)">
          {summary.formula && (
            <div
              className="mt-3 px-3 py-2 rounded-xl font-mono text-sm font-bold text-center"
              style={{ background: `${color}12`, color }}
            >
              {summary.formula}
            </div>
          )}
          <ul className="space-y-2 mt-2">
            {summary.points.map((pt, i) => (
              <li key={i} className="flex gap-2.5 text-sm text-(--text-secondary) leading-snug">
                <span
                  className="w-5 h-5 rounded-md flex items-center justify-center text-[10px] font-black shrink-0 mt-0.5"
                  style={{ background: `${color}20`, color }}
                >
                  {i + 1}
                </span>
                {pt}
              </li>
            ))}
          </ul>
          {summary.tip && (
            <div className="flex gap-2 mt-3 p-3 rounded-xl bg-amber-50 border border-amber-200">
              <span className="text-base shrink-0">💡</span>
              <p className="text-xs text-amber-800 leading-snug">{summary.tip}</p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function formatMistakeLabel(type: string): string {
  const map: Record<string, string> = {
    calculation_error: 'İşlem Hatası',
    misread: 'Dikkat / Okuma',
    careless: 'Dikkat Hatası',
    knowledge_gap: 'Kavram Eksikliği',
    concept_confusion: 'Kavram Karışıklığı',
    time_pressure: 'Süre Baskısı',
    unknown: 'Bilmiyordum',
    formula_forgotten: 'Formül Unutma',
  }
  return map[type] ?? type
}

function getMasteryLevel(score: number): { label: string; color: string } {
  if (score === 0) return { label: 'Başlanmadı', color: 'text-[var(--text-faint)]' }
  if (score < MASTERY_THRESHOLDS.developing) return { label: 'Başlangıç', color: 'text-red-500' }
  if (score < MASTERY_THRESHOLDS.intermediate) return { label: 'Gelişiyor', color: 'text-orange-500' }
  if (score < MASTERY_THRESHOLDS.good) return { label: 'Orta Seviye', color: 'text-amber-500' }
  if (score < MASTERY_THRESHOLDS.master) return { label: 'İyi', color: 'text-green-600' }
  return { label: 'Uzman ⭐', color: 'text-amber-500' }
}

function FlashcardsModal({
  topicName,
  summary,
  outcomes,
  color,
  onClose,
}: {
  topicName: string
  summary: TopicSummary | null
  outcomes: Array<{ id: string; code: string; description: string }>
  color: string
  onClose: () => void
}) {
  const cards: Array<{ front: string; back: string }> = []
  if (summary?.formula) {
    cards.push({ front: `${topicName} — Temel Formül / Kural`, back: summary.formula })
  }
  if (summary?.tip) {
    cards.push({ front: `${topicName} — Sınav İpucu`, back: summary.tip })
  }
  if (summary?.points) {
    summary.points.forEach((pt, idx) => {
      cards.push({ front: `Kilit Bilgi #${idx + 1}`, back: pt })
    })
  }
  outcomes.forEach((o) => {
    cards.push({ front: `Kazanım ${o.code}`, back: o.description })
  })

  const [idx, setIdx] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const current = cards[idx]

  if (!current) return null

  return (
    <div className="fixed inset-0 z-[1050] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4" onClick={onClose}>
      <div
        className="w-full max-w-md rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-default)] p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <div>
            <p className="text-xs font-bold text-[var(--text-faint)] uppercase tracking-wider">Hızlı Tekrar Kartları</p>
            <p className="text-sm font-black text-[var(--text-primary)] truncate max-w-[260px]">{topicName}</p>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-xl flex items-center justify-center hover:bg-[var(--bg-subtle)]">
            <X size={16} />
          </button>
        </div>

        <button
          type="button"
          onClick={() => setFlipped((f) => !f)}
          className="w-full min-h-[180px] rounded-2xl p-6 text-center flex flex-col items-center justify-center transition-all border-2"
          style={{
            borderColor: flipped ? color : 'var(--border-default)',
            backgroundColor: flipped ? `${color}12` : 'var(--bg-subtle)',
          }}
        >
          <span className="text-[10px] font-bold uppercase tracking-widest text-[var(--text-faint)] mb-2">
            {flipped ? 'Cevap / Bilgi' : 'Kartı Çevirmek İçin Tıkla'}
          </span>
          <p className="text-sm sm:text-base font-bold text-[var(--text-primary)] leading-relaxed">
            {flipped ? current.back : current.front}
          </p>
        </button>

        <div className="flex items-center justify-between mt-4 gap-2">
          <Button
            variant="secondary"
            size="sm"
            disabled={idx === 0}
            onClick={() => { setIdx((i) => i - 1); setFlipped(false) }}
          >
            ← Önceki
          </Button>
          <span className="text-xs font-bold text-[var(--text-muted)] tabular-nums">
            {idx + 1} / {cards.length}
          </span>
          <Button
            variant="secondary"
            size="sm"
            disabled={idx >= cards.length - 1}
            onClick={() => { setIdx((i) => i + 1); setFlipped(false) }}
          >
            Sonraki →
          </Button>
        </div>
      </div>
    </div>
  )
}
