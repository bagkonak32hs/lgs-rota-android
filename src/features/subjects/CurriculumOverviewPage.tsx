import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Map as MapIcon } from 'lucide-react'
import { useStudentStore } from '@app/stores/studentStore'
import { curriculumService } from '@engines/curriculum/CurriculumService'
import { studentRepository } from '@storage/supabase/SupabaseStudentRepository'
import { LGS_SUBJECTS, SUBJECTS } from '@core/constants/subjects'
import { MASTERY_THRESHOLDS } from '@core/config'
import type { TopicMastery } from '@core/types'
import { FullscreenLoader } from '@components/ui/FullscreenLoader'

interface SubjectOverview {
  code: string
  name: string
  shortName: string
  icon: string
  color: string
  totalTopics: number
  masteredTopics: number
  inProgressTopics: number
  avgScore: number
  topicDots: { score: number; name: string }[]
}

export default function CurriculumOverviewPage() {
  const navigate = useNavigate()
  const profile = useStudentStore((s) => s.profile)
  const [subjects, setSubjects] = useState<SubjectOverview[]>([])
  const [loading, setLoading] = useState(true)
  const [overallPct, setOverallPct] = useState(0)

  useEffect(() => {
    if (!profile) return
    loadData()
  }, [profile])

  async function loadData() {
    if (!profile) return
    setLoading(true)

    const [allMasteries, allSubjectData] = await Promise.all([
      studentRepository.getAllTopicMastery(profile.id),
      curriculumService.getSubjectsForGrade(profile.grade),
    ])

    const masteryMap = new Map<string, TopicMastery>(allMasteries.map((m) => [m.topicId, m]))

    const codes = LGS_SUBJECTS.filter((c) => {
      if (profile.grade === 7 && c === 'tarih') return false
      return true
    })

    const overviews: SubjectOverview[] = []
    let grandTotal = 0
    let grandMastered = 0

    for (const code of codes) {
      const subjectDef = allSubjectData.find((s) => s.code === code)
      if (!subjectDef) continue

      const allTopics = await curriculumService.getTopicsForSubject(subjectDef.id)
      const topicsWithMastery = allTopics.map((t) => ({
        ...t,
        score: masteryMap.get(t.id)?.score ?? 0,
      }))

      const masteredCount = topicsWithMastery.filter((t) => t.score >= MASTERY_THRESHOLDS.master).length
      const inProgressCount = topicsWithMastery.filter((t) => t.score > 0 && t.score < MASTERY_THRESHOLDS.master).length
      const scored = topicsWithMastery.filter((t) => t.score > 0)
      const avgScore = scored.length > 0
        ? Math.round(scored.reduce((a, t) => a + t.score, 0) / scored.length)
        : 0

      grandTotal += topicsWithMastery.length
      grandMastered += masteredCount

      // Take first 12 topics as dots for the visual
      const topicDots = topicsWithMastery.slice(0, 20).map((t) => ({ score: t.score, name: t.name }))

      const subjectConst = SUBJECTS[code]
      overviews.push({
        code,
        name: subjectConst?.name ?? code,
        shortName: subjectConst?.shortName ?? code,
        icon: subjectConst?.icon ?? '📚',
        color: subjectConst?.color ?? '#6366f1',
        totalTopics: topicsWithMastery.length,
        masteredTopics: masteredCount,
        inProgressTopics: inProgressCount,
        avgScore,
        topicDots,
      })
    }

    setSubjects(overviews)
    setOverallPct(grandTotal > 0 ? Math.round((grandMastered / grandTotal) * 100) : 0)
    setLoading(false)
  }

  if (loading || !profile) return <FullscreenLoader message="Müfredat yükleniyor..." />

  const circ = 2 * Math.PI * 52

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="pb-24 lg:pb-8"
    >
      {/* Header */}
      <div className="px-4 md:px-6 pt-5 pb-4">
        <div className="flex items-center gap-3 mb-6">
          <div
            className="w-10 h-10 rounded-2xl flex items-center justify-center shrink-0"
            style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }}
          >
            <MapIcon size={18} className="text-white" />
          </div>
          <div>
            <h1 className="font-black text-xl" style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-display)' }}>
              Müfredat Haritası
            </h1>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-faint)' }}>
              Tüm dersler · konu bazlı hazırlık durumu
            </p>
          </div>
        </div>

        {/* Overall readiness ring */}
        <div
          className="rounded-3xl p-6 flex items-center gap-6 mb-6 relative overflow-hidden"
          style={{
            background: 'var(--bg-surface)',
            border: '1px solid var(--border-default)',
            boxShadow: 'var(--shadow-md)',
          }}
        >
          <div
            className="absolute inset-0 pointer-events-none"
            style={{ background: 'radial-gradient(ellipse 80% 60% at 0% 50%, rgba(99,102,241,0.08) 0%, transparent 60%)' }}
          />

          {/* Ring */}
          <div className="relative shrink-0 w-[120px] h-[120px]">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 120 120">
              <defs>
                <linearGradient id="ovGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#6366f1" />
                  <stop offset="100%" stopColor="#8b5cf6" />
                </linearGradient>
              </defs>
              <circle cx="60" cy="60" r="52" fill="none" stroke="var(--bg-muted)" strokeWidth="8" />
              <motion.circle
                cx="60" cy="60" r="52" fill="none"
                stroke="url(#ovGrad)" strokeWidth="8"
                strokeDasharray={circ}
                strokeLinecap="round"
                initial={{ strokeDashoffset: circ }}
                animate={{ strokeDashoffset: circ - (circ * overallPct) / 100 }}
                transition={{ duration: 1.5, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
                style={{ filter: 'drop-shadow(0 0 8px rgba(99,102,241,0.6))' }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span
                className="text-3xl font-black leading-none"
                style={{ color: 'var(--color-primary-400)', fontFamily: 'var(--font-display)' }}
              >
                %{overallPct}
              </span>
              <span className="text-[10px] font-semibold mt-1" style={{ color: 'var(--text-faint)' }}>hazırsın</span>
            </div>
          </div>

          <div className="relative flex-1 min-w-0">
            <p
              className="font-black text-2xl leading-tight mb-1"
              style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-display)' }}
            >
              {overallPct >= 80 ? 'Çok İyi!' : overallPct >= 60 ? 'İyi Gidiyorsun' : overallPct >= 40 ? 'Devam Et' : overallPct > 0 ? 'Daha Çok Çalış' : 'Başlayalım!'}
            </p>
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
              {subjects.reduce((a, s) => a + s.masteredTopics, 0)} konu ustalaşıldı
            </p>
            <p className="text-xs mt-1" style={{ color: 'var(--text-faint)' }}>
              toplam {subjects.reduce((a, s) => a + s.totalTopics, 0)} konudan
            </p>

            {/* Legend */}
            <div className="flex items-center gap-3 mt-3">
              <div className="flex items-center gap-1.5">
                <div className="w-2.5 h-2.5 rounded-full" style={{ background: 'var(--color-primary-400)', boxShadow: '0 0 6px var(--color-primary-400)' }} />
                <span className="text-[11px]" style={{ color: 'var(--text-faint)' }}>Uzman</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-2.5 h-2.5 rounded-full" style={{ background: '#f59e0b' }} />
                <span className="text-[11px]" style={{ color: 'var(--text-faint)' }}>Öğreniyor</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-2.5 h-2.5 rounded-full" style={{ background: 'var(--bg-muted)' }} />
                <span className="text-[11px]" style={{ color: 'var(--text-faint)' }}>Başlanmadı</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Subject grid */}
      <div className="px-4 md:px-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {subjects.map((subject, i) => (
          <SubjectCard
            key={subject.code}
            subject={subject}
            index={i}
            onClick={() => navigate(`/curriculum/${subject.code}`)}
          />
        ))}
      </div>
    </motion.div>
  )
}

function SubjectCard({
  subject,
  index,
  onClick,
}: {
  subject: SubjectOverview
  index: number
  onClick: () => void
}) {
  const masteryPct = subject.totalTopics > 0
    ? Math.round((subject.masteredTopics / subject.totalTopics) * 100)
    : 0

  return (
    <motion.button
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.06, duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      onClick={onClick}
      className="group text-left rounded-3xl p-5 relative overflow-hidden transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98]"
      style={{
        background: 'var(--bg-surface)',
        border: `1px solid ${subject.color}30`,
        boxShadow: 'var(--shadow-sm)',
      }}
    >
      {/* Hover glow */}
      <div
        className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"
        style={{ background: `radial-gradient(ellipse 80% 60% at 20% 30%, ${subject.color}14 0%, transparent 60%)` }}
      />

      {/* Subject icon + name */}
      <div className="relative flex items-center gap-3 mb-4">
        <div
          className="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl shrink-0"
          style={{ background: `${subject.color}18`, border: `1px solid ${subject.color}30` }}
        >
          {subject.icon}
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-black text-sm leading-tight" style={{ color: 'var(--text-primary)' }}>
            {subject.shortName}
          </p>
          <p className="text-[11px] mt-0.5" style={{ color: 'var(--text-faint)' }}>
            {subject.masteredTopics}/{subject.totalTopics} konu
          </p>
        </div>
        {/* Mastery % badge */}
        <div
          className="shrink-0 px-2.5 py-1 rounded-full text-xs font-black"
          style={{ background: `${subject.color}18`, color: subject.color }}
        >
          %{masteryPct}
        </div>
      </div>

      {/* Progress bar */}
      <div className="h-2 rounded-full overflow-hidden mb-4" style={{ background: 'var(--bg-muted)' }}>
        <motion.div
          className="h-full rounded-full"
          style={{ background: `linear-gradient(90deg, ${subject.color}cc, ${subject.color})` }}
          initial={{ width: 0 }}
          animate={{ width: `${masteryPct}%` }}
          transition={{ duration: 1, delay: index * 0.06 + 0.3, ease: [0.22, 1, 0.36, 1] }}
        />
      </div>

      {/* Topic dots — visual map */}
      <div className="flex flex-wrap gap-1.5">
        {subject.topicDots.map((dot, di) => {
          const isExpert = dot.score >= MASTERY_THRESHOLDS.master
          const isProgress = dot.score > 0 && !isExpert
          return (
            <div
              key={di}
              title={dot.name}
              className="w-3 h-3 rounded-full transition-all"
              style={{
                background: isExpert
                  ? subject.color
                  : isProgress
                  ? '#f59e0b'
                  : 'var(--bg-muted)',
                boxShadow: isExpert
                  ? `0 0 6px ${subject.color}80`
                  : isProgress
                  ? '0 0 4px rgba(245,158,11,0.5)'
                  : 'none',
                opacity: isExpert ? 1 : isProgress ? 0.8 : 0.4,
              }}
            />
          )
        })}
        {subject.totalTopics > subject.topicDots.length && (
          <div
            className="w-3 h-3 rounded-full flex items-center justify-center"
            style={{ background: 'var(--bg-muted)' }}
          >
            <span className="text-[6px]" style={{ color: 'var(--text-faint)' }}>+{subject.totalTopics - subject.topicDots.length}</span>
          </div>
        )}
      </div>

      {/* Avg score pill (only if has data) */}
      {subject.avgScore > 0 && (
        <div className="mt-3 flex items-center gap-1.5">
          <span className="text-[11px]" style={{ color: 'var(--text-faint)' }}>Ortalama ustalık:</span>
          <span className="text-[11px] font-bold" style={{ color: subject.color }}>
            %{subject.avgScore}
          </span>
        </div>
      )}
    </motion.button>
  )
}
