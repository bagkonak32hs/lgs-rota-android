import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { ArrowLeft, ChevronDown, ChevronRight, Lock, Play, RotateCcw, PlayCircle } from 'lucide-react'
import { getTopicVideoId } from '@data/topicVideos'
import { ProgressRing } from '@components/ui/ProgressRing'
import { useStudentStore } from '@app/stores/studentStore'
import { curriculumService } from '@engines/curriculum/CurriculumService'
import { studentRepository } from '@storage/supabase/SupabaseStudentRepository'
import type { Subject, Unit, Topic, TopicMastery } from '@core/types'
import { FullscreenLoader } from '@components/ui/FullscreenLoader'
import { cn } from '@utils/cn'
import { MASTERY_THRESHOLDS } from '@core/config'


interface TopicWithMastery extends Topic {
  mastery: TopicMastery | null
}

interface UnitWithTopics extends Unit {
  topics: TopicWithMastery[]
  avgMastery: number
}

export default function CurriculumMapPage() {
  const { subjectCode } = useParams<{ subjectCode: string }>()
  const navigate = useNavigate()
  const profile = useStudentStore((s) => s.profile)

  const [subject, setSubject] = useState<Subject | null>(null)
  const [units, setUnits] = useState<UnitWithTopics[]>([])
  const [openUnits, setOpenUnits] = useState<Set<string>>(new Set())
  const [loading, setLoading] = useState(true)
  const [selectedTopicName, setSelectedTopicName] = useState<string | null>(null)

  useEffect(() => {
    if (!profile || !subjectCode) return
    loadData()
  }, [profile, subjectCode])

  async function loadData() {
    if (!profile || !subjectCode) return
    const subjectId = `${profile.grade}-${subjectCode}`
    const [subjectData, rawUnits, masteries] = await Promise.all([
      curriculumService.getSubjectsForGrade(profile.grade).then((ss) =>
        ss.find((s) => s.code === subjectCode)
      ),
      curriculumService.getUnitsForSubject(subjectId),
      studentRepository.getAllTopicMastery(profile.id),
    ])

    if (!subjectData) {
      navigate('/subjects', { replace: true })
      return
    }

    const masteryMap = new Map(masteries.map((m) => [m.topicId, m]))

    const unitsWithTopics: UnitWithTopics[] = await Promise.all(
      rawUnits.map(async (unit) => {
        const topics = await curriculumService.getTopicsForUnit(unit.id)
        const topicsWithMastery: TopicWithMastery[] = topics.map((t) => ({
          ...t,
          mastery: masteryMap.get(t.id) ?? null,
        }))
        const scored = topicsWithMastery.filter((t) => t.mastery && t.mastery.score > 0)
        const avgMastery =
          scored.length > 0
            ? Math.round(scored.reduce((a, t) => a + (t.mastery?.score ?? 0), 0) / scored.length)
            : 0
        return { ...unit, topics: topicsWithMastery, avgMastery }
      })
    )

    setSubject(subjectData)
    setUnits(unitsWithTopics)
    if (unitsWithTopics.length > 0) {
      setOpenUnits(new Set([unitsWithTopics[0].id]))
      // İlk konuyu varsayılan olarak seç
      const firstTopic = unitsWithTopics[0].topics[0]
      if (firstTopic) setSelectedTopicName(firstTopic.name)
    }
    setLoading(false)
  }

  function toggleUnit(unitId: string) {
    setOpenUnits((prev) => {
      const next = new Set(prev)
      if (next.has(unitId)) next.delete(unitId)
      else next.add(unitId)
      return next
    })
  }

  if (!profile || loading) return <FullscreenLoader message="Müfredat yükleniyor..." />
  if (!subject) return null

  const totalTopics = units.reduce((a, u) => a + u.topics.length, 0)
  const masteredTopics = units.reduce(
    (a, u) => a + u.topics.filter((t) => (t.mastery?.score ?? 0) >= MASTERY_THRESHOLDS.master).length,
    0
  )
  const overallProgress =
    totalTopics > 0 ? Math.round((masteredTopics / totalTopics) * 100) : 0

  const selectedTopicId = units.flatMap((u) => u.topics).find((t) => t.name === selectedTopicName)?.id
  const selectedVideoId = selectedTopicName
    ? getTopicVideoId(selectedTopicName, selectedTopicId)
    : null

  return (
    <div>
      {/* Sticky header */}
      <div
        className="sticky top-0 z-10 px-4 py-3 border-b border-[var(--border-default)] backdrop-blur-md"
        style={{ background: `${subject.color}18` }}
      >
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/subjects')}
            className="w-9 h-9 rounded-xl flex items-center justify-center hover:bg-[var(--bg-subtle)] transition-colors shrink-0"
          >
            <ArrowLeft size={18} className="text-[var(--text-primary)]" />
          </button>
          <div
            className="w-9 h-9 rounded-xl flex items-center justify-center text-xl shrink-0"
            style={{ background: `${subject.color}22` }}
          >
            {subject.icon}
          </div>
          <div className="flex-1 min-w-0">
            <h1 className="font-black text-[var(--text-primary)] leading-tight">{subject.name}</h1>
            <p className="text-xs text-[var(--text-muted)]">
              {totalTopics} konu · {masteredTopics} ustalaşıldı
            </p>
          </div>
          <ProgressRing
            value={overallProgress}
            size={42}
            strokeWidth={4}
            color={subject.color}
            label={`${overallProgress}%`}
          />
        </div>
      </div>

      {/* Two-column layout on desktop */}
      <div className="lg:grid lg:grid-cols-[1fr_360px] xl:grid-cols-[1fr_420px] lg:gap-5 lg:px-5 xl:px-6 lg:py-4 lg:items-start">

        {/* Left: Topic list */}
        <div className="px-4 lg:px-0 py-4 space-y-3">
          {units.map((unit, unitIndex) => {
            const isOpen = openUnits.has(unit.id)
            return (
              <motion.div
                key={unit.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: unitIndex * 0.05 }}
                className="rounded-2xl border border-[var(--border-default)] overflow-hidden bg-[var(--bg-surface)]"
              >
                {/* Unit header */}
                <button
                  onClick={() => toggleUnit(unit.id)}
                  className="w-full flex items-center gap-3 px-4 py-3.5 hover:bg-[var(--bg-subtle)] transition-colors"
                >
                  <div
                    className="w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold text-white shrink-0"
                    style={{ backgroundColor: subject.color }}
                  >
                    {unitIndex + 1}
                  </div>
                  <div className="flex-1 text-left min-w-0">
                    <p className="font-bold text-[var(--text-primary)] text-sm leading-tight">
                      {unit.name}
                    </p>
                    <p className="text-xs text-[var(--text-muted)] mt-0.5">
                      {unit.topics.length} konu
                      {unit.avgMastery > 0 && ` · %${unit.avgMastery} ustalık`}
                    </p>
                  </div>
                  {unit.avgMastery > 0 && (
                    <div className="h-1.5 w-16 rounded-full overflow-hidden bg-[var(--bg-subtle)] mr-1">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{ width: `${unit.avgMastery}%`, backgroundColor: subject.color }}
                      />
                    </div>
                  )}
                  <motion.div animate={{ rotate: isOpen ? 180 : 0 }} transition={{ duration: 0.2 }}>
                    <ChevronDown size={16} className="text-[var(--text-faint)]" />
                  </motion.div>
                </button>

                {/* Topics list */}
                <AnimatePresence>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2 }}
                    >
                      <div className="border-t border-[var(--border-default)]">
                        {unit.topics.map((topic, topicIndex) => (
                          <TopicRow
                            key={topic.id}
                            topic={topic}
                            subjectCode={subject.code}
                            subjectColor={subject.color}
                            index={topicIndex}
                            isLast={topicIndex === unit.topics.length - 1}
                            isSelected={selectedTopicName === topic.name}
                            hasVideo={!!getTopicVideoId(topic.name, topic.id)}
                            onHover={() => setSelectedTopicName(topic.name)}
                            onStartQuiz={() => navigate(`/quiz/topic?topicId=${topic.id}`)}
                            onViewTopic={() => navigate(`/topic/${topic.id}`)}
                          />
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            )
          })}
        </div>

        {/* Right: Video panel */}
        <div className="px-4 lg:px-0 pb-8 lg:pb-0 lg:sticky lg:top-[57px] lg:py-4">
          <VideoPanel
            topicName={selectedTopicName}
            videoId={selectedVideoId}
            subjectColor={subject.color}
          />
        </div>
      </div>
    </div>
  )
}

function VideoPanel({
  topicName,
  videoId,
  subjectColor,
}: {
  topicName: string | null
  videoId: string | null
  subjectColor: string
}) {
  return (
    <div
      className="rounded-2xl overflow-hidden"
      style={{ border: '1px solid var(--border-default)', background: 'var(--bg-surface)' }}
    >
      {/* Video header */}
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
          <p className="text-xs font-bold text-[var(--text-primary)] leading-snug">
            {topicName ?? 'Konu Videosu'}
          </p>
          <p className="text-[10px] text-[var(--text-muted)]">
            {videoId ? 'Üzerine gel veya seç' : 'Bu konu için video bulunamadı'}
          </p>
        </div>
      </div>

      {/* Video area */}
      {videoId ? (
        <div className="relative w-full" style={{ paddingTop: '56.25%' }}>
          <iframe
            key={videoId}
            className="absolute inset-0 w-full h-full"
            src={`https://www.youtube.com/embed/${videoId}`}
            title={topicName ?? 'Konu Videosu'}
            frameBorder="0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
        </div>
      ) : (
        <div
          className="flex flex-col items-center justify-center gap-3 py-12 px-6 text-center"
          style={{ minHeight: 200 }}
        >
          <div
            className="w-12 h-12 rounded-2xl flex items-center justify-center"
            style={{ background: `${subjectColor}18` }}
          >
            <PlayCircle size={22} style={{ color: subjectColor }} />
          </div>
          <div>
            <p className="text-sm font-semibold text-[var(--text-secondary)]">
              {topicName ? `"${topicName}"` : 'Bu konu'}
            </p>
            <p className="text-xs text-[var(--text-muted)] mt-1">için video henüz eklenmedi.</p>
          </div>
        </div>
      )}
    </div>
  )
}

function TopicRow({
  topic,
  subjectColor,
  isLast,
  isSelected,
  hasVideo,
  onHover,
  onStartQuiz,
  onViewTopic,
}: {
  topic: TopicWithMastery
  subjectCode: string
  subjectColor: string
  index: number
  isLast: boolean
  isSelected: boolean
  hasVideo: boolean
  onHover: () => void
  onStartQuiz: () => void
  onViewTopic: () => void
}) {
  const mastery = topic.mastery
  const score = mastery?.score ?? 0
  const level = getMasteryLevelInfo(score)

  return (
    <div
      className={cn(
        'flex items-center gap-3 px-4 py-3 transition-colors cursor-pointer',
        !isLast && 'border-b border-[var(--border-subtle)]',
        isSelected ? 'bg-[var(--bg-subtle)]' : 'hover:bg-[var(--bg-subtle)]'
      )}
      style={isSelected ? { borderLeft: `3px solid ${subjectColor}` } : { borderLeft: '3px solid transparent' }}
      onMouseEnter={onHover}
      onClick={onViewTopic}
    >
      {/* Status indicator */}
      <div
        className={cn(
          'w-8 h-8 rounded-xl flex items-center justify-center shrink-0 text-sm',
          score === 0 && 'bg-[var(--bg-subtle)]',
          score > 0 && score < 80 && 'bg-amber-100',
          score >= 80 && 'bg-green-100',
        )}
      >
        {score === 0 ? (
          <Lock size={13} className="text-[var(--text-faint)]" />
        ) : (
          <span className="text-xs font-bold" style={{ color: subjectColor }}>
            {score}
          </span>
        )}
      </div>

      {/* Topic info */}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-[var(--text-primary)] leading-tight">
          {topic.name}
        </p>
        <div className="flex items-center gap-2 mt-0.5">
          <span className={cn('text-[11px] font-medium', level.color)}>{level.label}</span>
          {mastery && mastery.nextReviewAt && mastery.nextReviewAt <= Date.now() && (
            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-amber-100 text-amber-700">
              Tekrar zamanı!
            </span>
          )}
          {hasVideo && (
            <span className="hidden lg:inline-flex items-center gap-0.5 text-[10px] font-semibold text-red-500 opacity-60">
              <PlayCircle size={9} />
              Video
            </span>
          )}
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-1 shrink-0">
        <button
          onClick={(e) => {
            e.stopPropagation()
            onStartQuiz()
          }}
          className="w-8 h-8 rounded-xl flex items-center justify-center hover:bg-[var(--bg-subtle)] transition-colors"
          title="Quiz başlat"
        >
          {score > 0 ? (
            <RotateCcw size={13} className="text-[var(--text-muted)]" />
          ) : (
            <Play size={13} className="text-[var(--color-primary-500)]" />
          )}
        </button>
        <ChevronRight size={14} className="text-[var(--text-faint)]" />
      </div>
    </div>
  )
}

function getMasteryLevelInfo(score: number): { label: string; color: string } {
  if (score === 0) return { label: 'Başlanmadı', color: 'text-[var(--text-faint)]' }
  if (score < MASTERY_THRESHOLDS.developing) return { label: 'Başlangıç', color: 'text-red-500' }
  if (score < MASTERY_THRESHOLDS.intermediate) return { label: 'Gelişiyor', color: 'text-orange-500' }
  if (score < MASTERY_THRESHOLDS.good) return { label: 'Orta Seviye', color: 'text-amber-500' }
  if (score < MASTERY_THRESHOLDS.master) return { label: 'İyi', color: 'text-green-600' }
  return { label: 'Uzman ⭐', color: 'text-[var(--color-primary-600)]' }
}
