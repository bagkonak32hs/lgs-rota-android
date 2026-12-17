import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Lock, CheckCircle2, ChevronRight, Star } from 'lucide-react'
import { useStudentStore } from '@app/stores/studentStore'
import { curriculumService } from '@engines/curriculum/CurriculumService'
import { studentRepository } from '@storage/supabase/SupabaseStudentRepository'
import type { Subject, Unit, TopicMastery } from '@core/types'
import { FullscreenLoader } from '@components/ui/FullscreenLoader'
import { cn } from '@utils/cn'

interface MapChapter {
  subject: Subject
  units: Array<{
    unit: Unit
    masteryAvg: number
    topicCount: number
    mastered: number
  }>
  overallMastery: number
}

export default function GameMapPage() {
  const navigate = useNavigate()
  const profile = useStudentStore((s) => s.profile)
  const [chapters, setChapters] = useState<MapChapter[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!profile) return
    loadMap()
  }, [profile])

  async function loadMap() {
    if (!profile) return
    const subjects = await curriculumService.getSubjectsForGrade(profile.grade)
    const lgsSubjects = subjects.filter((s) => s.isLGSSubject)
    const masteries: TopicMastery[] = await studentRepository.getAllTopicMastery(profile.id)
    const masteryMap = new Map(masteries.map((m) => [m.topicId, m]))

    const mapChapters: MapChapter[] = await Promise.all(
      lgsSubjects.map(async (subject) => {
        const units = await curriculumService.getUnitsForSubject(subject.id)
        const unitData = await Promise.all(
          units.map(async (unit) => {
            const topics = await curriculumService.getTopicsForUnit(unit.id)
            const topicMasteries = topics
              .map((t) => masteryMap.get(t.id))
              .filter(Boolean) as TopicMastery[]
            const mastered = topicMasteries.filter((m) => m.score >= 80).length
            const masteryAvg =
              topicMasteries.length > 0
                ? Math.round(topicMasteries.reduce((a, m) => a + m.score, 0) / topicMasteries.length)
                : 0
            return { unit, masteryAvg, topicCount: topics.length, mastered }
          })
        )
        const allMasteries = unitData.map((u) => u.masteryAvg)
        const overallMastery =
          allMasteries.length > 0
            ? Math.round(allMasteries.reduce((a, b) => a + b, 0) / allMasteries.length)
            : 0
        return { subject, units: unitData, overallMastery }
      })
    )

    setChapters(mapChapters)
    setLoading(false)
  }

  if (!profile || loading) return <FullscreenLoader message="Harita yükleniyor..." />

  return (
    <div className="p-4 md:p-6 max-w-xl mx-auto">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-black text-[var(--text-primary)]">Macera Haritası</h1>
        <p className="text-[var(--text-muted)] text-sm mt-1">
          Konuları fethederek ilerle
        </p>
      </motion.div>

      <div className="mt-6 space-y-6">
        {chapters.map((chapter, chapterIdx) => (
          <ChapterSection
            key={chapter.subject.id}
            chapter={chapter}
            chapterIdx={chapterIdx}
            onNavigate={(subjectCode) => navigate(`/curriculum/${subjectCode}`)}
          />
        ))}
      </div>
    </div>
  )
}

function ChapterSection({
  chapter,
  chapterIdx,
  onNavigate,
}: {
  chapter: MapChapter
  chapterIdx: number
  onNavigate: (code: string) => void
}) {
  const { subject, units, overallMastery } = chapter
  const isUnlocked = true

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: chapterIdx * 0.07 }}
    >
      {/* Chapter header */}
      <button
        onClick={() => isUnlocked && onNavigate(subject.code)}
        className={cn(
          'w-full flex items-center gap-3 p-4 rounded-2xl border-2 text-left transition-all mb-3',
          isUnlocked
            ? 'border-[var(--border-default)] hover:border-[var(--color-primary-300)] bg-[var(--bg-surface)]'
            : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)] opacity-60 cursor-not-allowed'
        )}
      >
        <div
          className="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl shrink-0"
          style={{ background: isUnlocked ? `${subject.color}22` : 'var(--bg-subtle)' }}
        >
          {isUnlocked ? subject.icon : <Lock size={20} className="text-[var(--text-faint)]" />}
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-black text-[var(--text-primary)]">{subject.name}</p>
          <div className="flex items-center gap-2 mt-1">
            <div className="flex-1 h-2 rounded-full bg-[var(--bg-subtle)] overflow-hidden max-w-32">
              <motion.div
                className="h-full rounded-full"
                style={{ backgroundColor: subject.color }}
                initial={{ width: 0 }}
                animate={{ width: `${overallMastery}%` }}
                transition={{ delay: chapterIdx * 0.07 + 0.3, duration: 0.6 }}
              />
            </div>
            <span className="text-xs font-semibold text-[var(--text-muted)]">
              %{overallMastery}
            </span>
          </div>
        </div>
        {isUnlocked && overallMastery >= 80 && (
          <Star size={18} className="text-amber-500 shrink-0" fill="currentColor" />
        )}
        {isUnlocked && <ChevronRight size={16} className="text-[var(--text-faint)] shrink-0" />}
      </button>

      {/* Unit nodes */}
      {isUnlocked && (
        <div className="ml-6 space-y-2">
          {units.map((u, i) => {
            const isComplete = u.mastered === u.topicCount && u.topicCount > 0
            const hasProgress = u.masteryAvg > 0
            return (
              <motion.div
                key={u.unit.id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: chapterIdx * 0.07 + i * 0.05 + 0.2 }}
                className="flex items-center gap-3"
              >
                <div className="flex flex-col items-center">
                  <div
                    className={cn(
                      'w-7 h-7 rounded-xl flex items-center justify-center text-xs font-bold',
                      isComplete ? 'bg-green-500 text-white' : hasProgress ? 'text-white' : 'bg-[var(--bg-subtle)] text-[var(--text-faint)]'
                    )}
                    style={hasProgress && !isComplete ? { backgroundColor: subject.color } : undefined}
                  >
                    {isComplete ? <CheckCircle2 size={14} /> : i + 1}
                  </div>
                  {i < units.length - 1 && (
                    <div className="w-0.5 h-4 bg-[var(--border-subtle)] mt-1" />
                  )}
                </div>
                <div className="flex-1 min-w-0 pb-4">
                  <p className={cn(
                    'text-sm font-semibold leading-tight',
                    isComplete ? 'text-green-700' : 'text-[var(--text-primary)]'
                  )}>
                    {u.unit.name}
                  </p>
                  <p className="text-xs text-[var(--text-muted)]">
                    {u.mastered}/{u.topicCount} konu ustalaşıldı
                  </p>
                </div>
              </motion.div>
            )
          })}
        </div>
      )}
    </motion.div>
  )
}
