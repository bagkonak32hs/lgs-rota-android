import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { BookOpen, ChevronRight, Sparkles, TrendingUp } from 'lucide-react'
import { FlashCardsModal } from './FlashCardsModal'
import { ProgressRing } from '@components/ui/ProgressRing'
import { SubjectIcon } from '@components/ui/SubjectIcon'
import { LicenseGate } from '@components/ui/LicenseGate'
import { useStudentStore } from '@app/stores/studentStore'
import { curriculumService } from '@engines/curriculum/CurriculumService'
import { studentRepository } from '@storage/supabase/SupabaseStudentRepository'
import type { Subject, TopicMastery } from '@core/types'
import { FullscreenLoader } from '@components/ui/FullscreenLoader'
import { cn } from '@utils/cn'

interface SubjectWithMastery extends Subject {
  topicCount: number
  masteryAverage: number
  questionsAnswered: number
}

export default function SubjectsPage() {
  const navigate = useNavigate()
  const profile = useStudentStore((s) => s.profile)
  const [subjects, setSubjects] = useState<SubjectWithMastery[]>([])
  const [loading, setLoading] = useState(true)
  const [flashOpen, setFlashOpen] = useState(false)

  useEffect(() => {
    if (!profile) return
    loadSubjects()
  }, [profile])

  async function loadSubjects() {
    if (!profile) return
    const rawSubjects = await curriculumService.getSubjectsForGrade(profile.grade)
    const masteries: TopicMastery[] = await studentRepository.getAllTopicMastery(profile.id)

    const masteryByTopic = new Map(masteries.map((m) => [m.topicId, m]))

    const withMastery: SubjectWithMastery[] = await Promise.all(
      rawSubjects.map(async (s) => {
        const topics = await curriculumService.getTopicsForSubject(s.id)
        const topicMasteries = topics
          .map((t) => masteryByTopic.get(t.id))
          .filter(Boolean) as TopicMastery[]

        const masteryAverage =
          topicMasteries.length > 0
            ? Math.round(
                topicMasteries.reduce((a, m) => a + m.score, 0) / topicMasteries.length
              )
            : 0

        const stats = useStudentStore.getState().stats
        const subjectStat = stats?.subjectStats.find((ss) => ss.subjectCode === s.code)

        return {
          ...s,
          topicCount: topics.length,
          masteryAverage,
          questionsAnswered: subjectStat?.totalQuestions ?? 0,
        }
      })
    )

    setSubjects(withMastery)
    setLoading(false)
  }

  if (!profile || loading) return <FullscreenLoader message="Dersler yükleniyor..." />

  const lgsSubjects = subjects.filter((s) => s.isLGSSubject)
  const otherSubjects = subjects.filter((s) => !s.isLGSSubject)

  return (
    <LicenseGate feature="curriculumAccess" featureName="Dersler">
    <div className="px-4 md:px-6 pt-5 pb-24 lg:pb-8 max-w-2xl lg:max-w-none mx-auto">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1
            className="text-3xl font-black text-[var(--text-primary)] leading-tight"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Dersler
          </h1>
          <p className="text-[var(--text-muted)] text-sm mt-1.5">
            {profile.grade}. sınıf müfredatı · {subjects.length} ders
          </p>
        </div>
        <button
          type="button"
          onClick={() => setFlashOpen(true)}
          className="inline-flex items-center gap-2 self-start sm:self-auto px-4 py-2.5 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 text-white text-xs font-extrabold shadow-md shadow-amber-500/20 hover:brightness-105 transition"
        >
          <Sparkles size={14} />
          Sınav Öncesi 1 Dakika · Hap Bilgi
        </button>
      </motion.div>
      <FlashCardsModal open={flashOpen} onClose={() => setFlashOpen(false)} />

      {/* LGS Subjects */}
      <section className="mb-10">
        <div className="flex items-center gap-1.5 mb-4">
          <TrendingUp size={12} className="text-[var(--color-primary-400)]" />
          <span className="text-xs font-semibold text-[var(--text-faint)]">LGS Dersleri</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {lgsSubjects.map((subject, i) => (
            <SubjectCard
              key={subject.id}
              subject={subject}
              index={i}
              onClick={() => navigate(`/curriculum/${subject.code}`)}
            />
          ))}
        </div>
      </section>

      {/* Other Subjects */}
      {otherSubjects.length > 0 && (
        <section>
          <div className="flex items-center gap-1.5 mb-4">
            <BookOpen size={12} className="text-[var(--text-faint)]" />
            <span className="text-xs font-semibold text-[var(--text-faint)]">Diğer Dersler</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {otherSubjects.map((subject, i) => (
              <SubjectCard
                key={subject.id}
                subject={subject}
                index={i + lgsSubjects.length}
                onClick={() => navigate(`/curriculum/${subject.code}`)}
              />
            ))}
          </div>
        </section>
      )}
    </div>
    </LicenseGate>
  )
}

function SubjectCard({
  subject,
  index,
  onClick,
}: {
  subject: SubjectWithMastery
  index: number
  onClick: () => void
}) {
  const masteryLevel = getMasteryLabel(subject.masteryAverage)

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.06 }}
    >
      <button
        onClick={onClick}
        className="w-full text-left group active:scale-95 transition-transform duration-150"
      >
        <div
          className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)]
                     shadow-[var(--shadow-card)] hover:shadow-[var(--shadow-card-hover)] hover:-translate-y-0.5 transition-all duration-200 overflow-hidden"
          style={{ borderLeftColor: subject.color, borderLeftWidth: '3px' }}
        >
          <div className="flex items-center gap-4 p-4">
            {/* Subject SVG icon */}
            <div
              className="w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 border"
              style={{ background: `${subject.color}16`, borderColor: `${subject.color}28` }}
            >
              <SubjectIcon code={subject.code} size={26} />
            </div>

            {/* Info */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <p
                  className="font-black text-[var(--text-primary)] text-base leading-snug"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {subject.name}
                </p>
                {subject.isLGSSubject && (
                  <span
                    className="text-[9px] font-black px-1.5 py-0.5 rounded-md shrink-0 tracking-wide"
                    style={{ background: `${subject.color}22`, color: subject.color }}
                  >
                    LGS
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2 text-xs text-[var(--text-muted)] mb-2.5">
                <span>{subject.topicCount} konu</span>
                {subject.questionsAnswered > 0 && (
                  <>
                    <span className="w-0.5 h-0.5 rounded-full bg-[var(--border-default)] shrink-0" />
                    <span>{subject.questionsAnswered} soru çözüldü</span>
                  </>
                )}
              </div>

              {/* Mastery bar */}
              <div className="flex items-center gap-2">
                <div className="flex-1 h-1.5 rounded-full bg-[var(--bg-subtle)] overflow-hidden">
                  <motion.div
                    className="h-full rounded-full"
                    style={{ backgroundColor: subject.color }}
                    initial={{ width: 0 }}
                    animate={{ width: `${subject.masteryAverage}%` }}
                    transition={{ delay: index * 0.06 + 0.3, duration: 0.6, ease: 'easeOut' }}
                  />
                </div>
                <span className={cn('text-[10px] font-semibold shrink-0 text-right', masteryLevel.color)}>
                  Ustalık: {masteryLevel.label}
                </span>
              </div>
            </div>

            {/* Mastery ring + arrow */}
            <div className="shrink-0 flex flex-col items-center gap-1.5">
              {subject.masteryAverage > 0 ? (
                <ProgressRing
                  value={subject.masteryAverage}
                  size={44}
                  strokeWidth={4}
                  color={subject.color}
                  label={`${subject.masteryAverage}%`}
                />
              ) : (
                <div className="w-11 h-11 rounded-full border-2 border-dashed border-[var(--border-default)] flex items-center justify-center">
                  <span className="text-[10px] text-[var(--text-faint)] font-bold">—</span>
                </div>
              )}
              <ChevronRight
                size={14}
                className="text-[var(--text-faint)] group-hover:text-[var(--text-muted)] transition-colors"
              />
            </div>
          </div>
        </div>
      </button>
    </motion.div>
  )
}

function getMasteryLabel(score: number): { label: string; color: string } {
  if (score === 0) return { label: 'Başlanmadı', color: 'text-[var(--text-faint)]' }
  if (score < 21) return { label: 'Başlangıç', color: 'text-[var(--color-danger-500)]' }
  if (score < 41) return { label: 'Gelişiyor', color: 'text-orange-500' }
  if (score < 61) return { label: 'Orta', color: 'text-amber-500' }
  if (score < 81) return { label: 'İyi', color: 'text-[var(--color-success-500)]' }
  return { label: 'Uzman', color: 'text-[var(--color-primary-500)]' }
}
