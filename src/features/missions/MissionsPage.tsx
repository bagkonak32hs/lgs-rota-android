import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { CheckCircle2, Clock, Target, BookOpen, Zap, Star, ChevronRight, Flame, CalendarDays } from 'lucide-react'
import { useStudentStore } from '@app/stores/studentStore'
import { gamificationService } from '@engines/gamification/GamificationService'
import { getDueReviewTopics } from '@engines/question/MasteryService'
import { studentRepository } from '@storage/supabase/SupabaseStudentRepository'
import {
  generateWeeklyStudyPlan,
  fetchStudyPlan,
  saveStudyPlan,
  redistributeMissedDays,
  type StudyPlanDay,
} from '@engines/study/StudyPlanService'
import type { DailyTask, WeeklyTask, TaskItem, TopicMastery } from '@core/types'
import { FullscreenLoader } from '@components/ui/FullscreenLoader'
import { cn } from '@utils/cn'

const TASK_ICONS: Record<string, React.ReactNode> = {
  solve_questions: <Target size={18} />,
  study_minutes: <Clock size={18} />,
  topic_review: <BookOpen size={18} />,
  take_exam: <Zap size={18} />,
}

const TASK_COLORS: Record<string, string> = {
  solve_questions: '#6366f1',
  study_minutes: '#0ea5e9',
  topic_review: '#10b981',
  take_exam: '#f59e0b',
}

export default function MissionsPage() {
  const profile = useStudentStore((s) => s.profile)
  const todayTask = useStudentStore((s) => s.todayTask)
  const weeklyTaskFromStore = useStudentStore((s) => s.weeklyTask)
  const [task, setTask] = useState<DailyTask | null>(todayTask)
  const [weeklyTask, setWeeklyTask] = useState<WeeklyTask | null>(weeklyTaskFromStore)
  const [dueTopics, setDueTopics] = useState<TopicMastery[]>([])
  const [studyPlan, setStudyPlan] = useState<StudyPlanDay[]>([])
  const [loading, setLoading] = useState(!todayTask)

  useEffect(() => {
    if (!profile) return
    const loadTasks = async () => {
      // Always fetch fresh from DB so progress is up to date after quiz sessions
      const [daily, weekly, due, masteries] = await Promise.all([
        gamificationService.getOrCreateDailyTask(profile.id, profile.grade),
        gamificationService.getOrCreateWeeklyTask(profile.id, profile.grade),
        getDueReviewTopics(profile.id).catch(() => []),
        studentRepository.getAllTopicMastery(profile.id).catch(() => []),
      ])
      setTask(daily)
      setWeeklyTask(weekly)
      setDueTopics(due)
      const existingPlan = await fetchStudyPlan(profile.id)
      setStudyPlan(
        existingPlan.length > 0
          ? existingPlan
          : generateWeeklyStudyPlan(profile.id, profile.dailyGoalMinutes, masteries)
      )
      // Keep store in sync
      useStudentStore.getState().setStudentData({ todayTask: daily, weeklyTask: weekly })
      setLoading(false)
    }
    loadTasks()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile?.id])

  if (!profile || loading) return <FullscreenLoader message="Görevler yükleniyor..." />

  const completed = task?.tasks.filter((t) => t.completed).length ?? 0
  const total = task?.tasks.length ?? 0
  const allDone = completed === total && total > 0
  const pct = total > 0 ? Math.round((completed / total) * 100) : 0
  const circumference = 2 * Math.PI * 15

  return (
    <div className="flex flex-col items-center pb-8">
      <div className="w-full max-w-2xl px-4 lg:px-6 pt-2">

        {/* Header */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mb-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl flex items-center justify-center bg-gradient-to-br from-amber-400 to-orange-500 shadow-lg shadow-orange-500/20 shrink-0">
              <Flame size={20} className="text-white" />
            </div>
            <div>
              <h1
                className="text-2xl font-black text-[var(--text-primary)]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Günlük Görevler
              </h1>
              <p className="text-xs text-[var(--text-muted)]">Görevleri tamamla, XP kazan</p>
            </div>
          </div>
        </motion.div>

        {/* Progress card */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="mb-5"
        >
          {allDone ? (
            <div
              className="rounded-3xl p-5 relative overflow-hidden"
              style={{ background: 'linear-gradient(135deg, #f59e0b, #f97316)' }}
            >
              <div className="absolute -top-8 -right-8 w-32 h-32 rounded-full bg-white/10 pointer-events-none" />
              <div className="absolute -bottom-6 -left-6 w-24 h-24 rounded-full bg-white/10 pointer-events-none" />
              <div className="relative flex items-center gap-4">
                <div className="text-4xl select-none">🏆</div>
                <div>
                  <p
                    className="font-black text-white text-lg leading-tight"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    Tüm görevler tamam!
                  </p>
                  <p className="text-white/80 text-sm mt-0.5">
                    +{task?.xpReward ?? 0} XP kazandın — harika iş!
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div
              className="rounded-3xl p-5"
              style={{
                background: 'var(--bg-surface)',
                border: '1px solid var(--border-default)',
                boxShadow: 'var(--shadow-md)',
              }}
            >
              <div className="flex items-center gap-4 mb-4">
                <div
                  className="w-14 h-14 rounded-2xl flex items-center justify-center text-2xl shrink-0 select-none"
                  style={{ background: 'var(--bg-subtle)' }}
                >
                  📋
                </div>
                <div className="flex-1 min-w-0">
                  <p
                    className="font-black text-[var(--text-primary)] text-base"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    Günlük ilerleme
                  </p>
                  <p className="text-sm text-[var(--text-muted)] mt-0.5">
                    {completed}/{total} görev tamamlandı
                  </p>
                </div>
                {/* Circular progress */}
                <div
                  className="shrink-0 w-14 h-14 rounded-full flex items-center justify-center relative"
                  style={{ background: 'var(--bg-subtle)' }}
                >
                  <svg viewBox="0 0 36 36" className="absolute inset-0 w-full h-full -rotate-90">
                    <circle
                      cx="18" cy="18" r="15"
                      fill="none"
                      stroke="var(--border-subtle)"
                      strokeWidth="3"
                    />
                    <motion.circle
                      cx="18" cy="18" r="15"
                      fill="none"
                      stroke="#f59e0b"
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeDasharray={circumference}
                      initial={{ strokeDashoffset: circumference }}
                      animate={{ strokeDashoffset: circumference * (1 - pct / 100) }}
                      transition={{ delay: 0.3, duration: 0.8 }}
                    />
                  </svg>
                  <span className="text-xs font-black text-[var(--text-primary)]">{pct}%</span>
                </div>
              </div>
              <div
                className="flex items-center gap-2 rounded-xl px-3 py-2"
                style={{ background: 'var(--bg-subtle)' }}
              >
                <Star size={13} className="text-amber-500 shrink-0" fill="currentColor" />
                <span className="text-xs text-[var(--text-secondary)]">
                  Tüm görevleri tamamla:{' '}
                  <strong className="text-[var(--text-primary)]">+{task?.xpReward ?? 0} XP</strong>
                </span>
              </div>
            </div>
          )}
        </motion.div>

        {/* Task list */}
        <div className="space-y-2.5">
          {task?.tasks.map((item, i) => (
            <TaskCard key={item.id} item={item} index={i} />
          ))}
        </div>

        {/* Weekly section */}
        <div className="mt-8">
          <div className="flex items-center gap-2 mb-3">
            <CalendarDays size={14} style={{ color: '#10b981' }} />
            <span className="text-sm font-bold text-[var(--text-muted)]">Haftalık Hedefler</span>
            <span
              className="ml-auto text-xs font-bold px-2 py-0.5 rounded-lg"
              style={{ background: 'rgba(16,185,129,0.12)', color: '#10b981' }}
            >
              +{weeklyTask?.xpReward ?? 100} XP
            </span>
          </div>

          {weeklyTask ? (
            <WeeklySection weeklyTask={weeklyTask} />
          ) : null}
        </div>

        {/* SM-2 Bugün Tekrar Et Kuyruğu */}
        {dueTopics.length > 0 && (
          <div className="mt-8">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-xl bg-amber-500/15 flex items-center justify-center">
                  <Clock size={14} className="text-amber-500" />
                </div>
                <div>
                  <h2 className="text-sm font-black text-[var(--text-primary)]">Bugün Tekrar Et (SM-2)</h2>
                  <p className="text-[11px] text-[var(--text-muted)]">{dueTopics.length} konu aralıklı tekrar zamanında</p>
                </div>
              </div>
            </div>
            <div className="space-y-2">
              {dueTopics.slice(0, 4).map((m) => (
                <button
                  key={m.id}
                  onClick={() => (window.location.href = `/topic/${m.topicId}`)}
                  className="w-full flex items-center justify-between p-3.5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-default)] hover:border-amber-400/50 transition-colors text-left"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[var(--text-primary)] uppercase">{m.subjectCode}</p>
                    <p className="text-[11px] text-[var(--text-muted)] leading-snug">Ustalık: %{m.score}</p>
                  </div>
                  <span className="text-xs font-bold text-amber-500 shrink-0">Tekrar Et →</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Kişisel Haftalık Çalışma Planı */}
        {studyPlan.length > 0 && (
          <div className="mt-8">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-xl bg-indigo-500/15 flex items-center justify-center">
                  <CalendarDays size={14} className="text-indigo-400" />
                </div>
                <div>
                  <h2 className="text-sm font-black text-[var(--text-primary)]">Haftalık Çalışma Planı</h2>
                  <p className="text-[11px] text-[var(--text-muted)]">Zayıf derslere öncelik verilerek oluşturuldu</p>
                </div>
              </div>
              {studyPlan.some((d) => d.missed) && (
                <button
                  onClick={() => {
                    if (!profile) return
                    const updated = redistributeMissedDays(studyPlan)
                    setStudyPlan(updated)
                    saveStudyPlan(profile.id, updated)
                  }}
                  className="text-[11px] font-bold px-2.5 py-1.5 rounded-xl bg-indigo-500/12 text-indigo-400 hover:bg-indigo-500/20 transition-colors"
                >
                  Kaçırılanları Dağıt
                </button>
              )}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
              {studyPlan.map((day) => (
                <button
                  key={day.date}
                  onClick={() => {
                    if (!profile) return
                    const updated = studyPlan.map((d) =>
                      d.date === day.date ? { ...d, completed: !d.completed, missed: false } : d
                    )
                    setStudyPlan(updated)
                    saveStudyPlan(profile.id, updated)
                  }}
                  className={cn(
                    'p-2.5 rounded-xl border text-center transition-all',
                    day.completed
                      ? 'bg-emerald-500/12 border-emerald-500/30 text-emerald-500'
                      : day.missed
                        ? 'bg-rose-500/10 border-rose-500/30 text-rose-400'
                        : 'bg-[var(--bg-surface)] border-[var(--border-default)] text-[var(--text-primary)]'
                  )}
                >
                  <p className="text-[10px] font-bold">{day.dayLabel}</p>
                  <p className="text-[11px] font-black mt-1 leading-snug break-words">{day.subjectName}</p>
                  <p className="text-[10px] text-[var(--text-muted)] mt-0.5 tabular-nums">{day.targetQuestions} soru</p>
                </button>
              ))}
            </div>
          </div>
        )}

      </div>
    </div>
  )
}

const WEEKLY_TASK_COLORS: Record<string, string> = {
  solve_questions: '#6366f1',
  study_minutes:   '#0ea5e9',
  topic_review:    '#10b981',
  correct_streak:  '#f59e0b',
  speed_round:     '#ef4444',
  wrong_review:    '#8b5cf6',
  exam:            '#0ea5e9',
}

function WeeklySection({ weeklyTask }: { weeklyTask: WeeklyTask }) {
  const doneCount = weeklyTask.tasks.filter((t) => t.completed).length
  const total = weeklyTask.tasks.length
  const allDone = doneCount === total
  const pct = total > 0 ? Math.round((doneCount / total) * 100) : 0

  return (
    <div
      className="rounded-3xl p-5"
      style={{
        background: allDone
          ? 'linear-gradient(135deg, #10b981, #06b6d4)'
          : 'var(--bg-surface)',
        border: allDone ? 'none' : '1px solid var(--border-default)',
        boxShadow: 'var(--shadow-md)',
      }}
    >
      {allDone ? (
        <div className="flex items-center gap-4">
          <div className="text-4xl select-none">🏆</div>
          <div>
            <p className="font-black text-white text-lg leading-tight" style={{ fontFamily: 'var(--font-display)' }}>
              Haftalık hedefler tamam!
            </p>
            <p className="text-white/80 text-sm mt-0.5">+{weeklyTask.xpReward} XP kazandın!</p>
          </div>
        </div>
      ) : (
        <>
          {/* Progress bar */}
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-bold" style={{ color: 'var(--text-secondary)' }}>
              {doneCount}/{total} tamamlandı
            </span>
            <span className="text-xs font-bold" style={{ color: 'var(--text-faint)' }}>%{pct}</span>
          </div>
          <div className="h-1.5 rounded-full mb-4 overflow-hidden" style={{ background: 'var(--bg-muted)' }}>
            <motion.div
              className="h-full rounded-full"
              style={{ background: 'linear-gradient(90deg, #10b981, #06b6d4)' }}
              initial={{ width: 0 }}
              animate={{ width: `${pct}%` }}
              transition={{ duration: 0.8, ease: 'easeOut' }}
            />
          </div>

          {/* Task list */}
          <div className="space-y-2.5">
            {weeklyTask.tasks.map((item, i) => {
              const color = WEEKLY_TASK_COLORS[item.type] ?? '#6366f1'
              const itemPct = item.target > 0 ? Math.min(100, Math.round((item.progress / item.target) * 100)) : 0
              return (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                  className="rounded-2xl p-4"
                  style={{
                    background: item.completed ? 'var(--bg-subtle)' : 'var(--bg-surface)',
                    border: '1px solid var(--border-default)',
                    opacity: item.completed ? 0.72 : 1,
                  }}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                      style={{
                        background: item.completed ? 'var(--bg-surface)' : `${color}1a`,
                        color: item.completed ? 'var(--text-faint)' : color,
                      }}
                    >
                      {item.completed ? <CheckCircle2 size={18} color="#22c55e" /> : <Target size={16} />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p
                        className={cn('font-bold text-sm', item.completed && 'line-through')}
                        style={{ color: item.completed ? 'var(--text-muted)' : 'var(--text-primary)' }}
                      >
                        {item.title}
                      </p>
                      {!item.completed && item.target > 1 && (
                        <div className="mt-2 flex items-center gap-2">
                          <div className="flex-1 h-1 rounded-full overflow-hidden" style={{ background: 'var(--bg-subtle)' }}>
                            <div className="h-full rounded-full transition-all duration-500" style={{ width: `${itemPct}%`, background: color }} />
                          </div>
                          <span className="text-[11px] font-bold tabular-nums shrink-0" style={{ color: 'var(--text-muted)' }}>
                            {item.progress}/{item.target}
                          </span>
                        </div>
                      )}
                    </div>
                    <div
                      className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold shrink-0"
                      style={
                        item.completed
                          ? { background: 'rgba(34,197,94,0.12)', color: '#16a34a' }
                          : { background: 'rgba(16,185,129,0.12)', color: '#10b981' }
                      }
                    >
                      <Star size={10} fill="currentColor" />
                      +{item.xpReward}
                    </div>
                  </div>
                </motion.div>
              )
            })}
          </div>
        </>
      )}
    </div>
  )
}

const TASK_ROUTES: Record<string, string> = {
  solve_questions: '/quiz/adaptive',
  study_minutes: '/subjects',
  topic_review: '/quiz/adaptive',
  take_exam: '/lgs-arena',
}

function TaskCard({ item, index }: { item: TaskItem; index: number }) {
  const navigate = useNavigate()
  const pct = item.target > 0 ? Math.min(100, Math.round((item.progress / item.target) * 100)) : 0
  const route = TASK_ROUTES[item.type] ?? '/subjects'
  const iconColor = TASK_COLORS[item.type] ?? '#6366f1'

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.06 }}
    >
      <button
        className={cn(
          'w-full text-left rounded-2xl p-4 transition-all duration-200',
          !item.completed && 'hover:-translate-y-0.5 active:scale-[0.98]'
        )}
        style={{
          background: item.completed ? 'var(--bg-subtle)' : 'var(--bg-surface)',
          border: '1px solid var(--border-default)',
          boxShadow: item.completed ? 'none' : 'var(--shadow-sm)',
          opacity: item.completed ? 0.72 : 1,
        }}
        onClick={() => !item.completed && navigate(route)}
        disabled={item.completed}
      >
        <div className="flex items-center gap-3">
          {/* Icon */}
          <div
            className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0"
            style={{
              background: item.completed ? 'var(--bg-surface)' : `${iconColor}1a`,
              color: item.completed ? 'var(--text-faint)' : iconColor,
            }}
          >
            {item.completed ? (
              <CheckCircle2 size={20} color="#22c55e" />
            ) : (
              TASK_ICONS[item.type] ?? <Target size={18} />
            )}
          </div>

          <div className="flex-1 min-w-0">
            <p
              className={cn('font-bold text-sm leading-snug', item.completed && 'line-through')}
              style={{ color: item.completed ? 'var(--text-muted)' : 'var(--text-primary)' }}
            >
              {item.title}
            </p>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
              {item.description}
            </p>

            {!item.completed && (
              <div className="mt-2.5 flex items-center gap-2">
                <div
                  className="flex-1 h-1.5 rounded-full overflow-hidden"
                  style={{ background: 'var(--bg-subtle)' }}
                >
                  <motion.div
                    className="h-full rounded-full"
                    style={{ background: iconColor }}
                    initial={{ width: 0 }}
                    animate={{ width: `${pct}%` }}
                    transition={{ delay: index * 0.06 + 0.2, duration: 0.5 }}
                  />
                </div>
                <span
                  className="text-[11px] font-bold tabular-nums shrink-0"
                  style={{ color: 'var(--text-muted)' }}
                >
                  {item.progress}/{item.target}
                </span>
              </div>
            )}
          </div>

          {/* XP badge + chevron */}
          <div className="flex flex-col items-end gap-1.5 shrink-0">
            <div
              className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold"
              style={
                item.completed
                  ? { background: 'rgba(34,197,94,0.12)', color: '#16a34a' }
                  : { background: 'rgba(245,158,11,0.12)', color: '#d97706' }
              }
            >
              <Star size={10} fill="currentColor" />
              +{item.xpReward}
            </div>
            {!item.completed && (
              <ChevronRight size={16} style={{ color: 'var(--text-faint)' }} />
            )}
          </div>
        </div>
      </button>
    </motion.div>
  )
}
