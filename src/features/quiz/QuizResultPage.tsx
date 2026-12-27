import { useEffect, useState } from 'react'
import { useParams, useNavigate, useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'
import { CheckCircle2, XCircle, Clock, Star, Home, RotateCcw, ChevronRight, Swords } from 'lucide-react'
import { Button } from '@components/ui/Button'
import { Card } from '@components/ui/Card'
import { ProgressRing } from '@components/ui/ProgressRing'
import { supabase as _supabase } from '@storage/supabase/client'
import type { QuizAttempt, QuizAnswer } from '@core/types'
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const sb = _supabase as any
import { FullscreenLoader } from '@components/ui/FullscreenLoader'
import { cn } from '@utils/cn'
import { CoachReview } from './CoachReview'
import type { TestReview } from '@engines/coach/supervisor'

interface ResultData {
  attempt: QuizAttempt
  answers: Array<{ answer: QuizAnswer; question: { id: string; text: string; correctAnswer: string } | undefined }>
}

interface NavState {
  attemptId?: string
  correctCount?: number
  wrongCount?: number
  questionCount?: number
  answeredCount?: number
  totalSeconds?: number
  mode?: string
  topicId?: string | null
  review?: TestReview | null
  answers?: Array<{
    questionId: string
    selectedOption: string | null
    isCorrect: boolean
    timeSpentSeconds: number
    hintLevel: number
  }>
  questions?: Array<{ id: string; text: string; correctAnswer: string }>
}

export default function QuizResultPage() {
  const { attemptId } = useParams<{ attemptId: string }>()
  const navigate = useNavigate()
  const location = useLocation()
  const [data, setData] = useState<ResultData | null>(null)
  const [loading, setLoading] = useState(true)
  const [showAnswers, setShowAnswers] = useState(false)
  const navMode = (location.state as NavState | null)?.mode ?? ''
  const review = (location.state as NavState | null)?.review ?? null
  const navTopicId = (location.state as NavState | null)?.topicId ?? null

  useEffect(() => {
    const navState = location.state as NavState | null

    // Fast path: use navigation state passed directly from QuizPage
    if (navState?.correctCount !== undefined && navState?.answers) {
      const attempt = {
        id: attemptId ?? '',
        correctCount: navState.correctCount,
        wrongCount: navState.wrongCount ?? 0,
        questionCount: navState.questionCount ?? 0,
        answeredCount: navState.answeredCount ?? 0,
        totalSeconds: navState.totalSeconds ?? 0,
        xpEarned: 0,
      } as unknown as QuizAttempt

      const questionMap = new Map((navState.questions ?? []).map((q) => [q.id, q]))
      const rawAnswers = (navState.answers ?? []).map((a) => ({
        id: crypto.randomUUID(),
        quizAttemptId: attemptId ?? '',
        questionId: a.questionId,
        studentAnswer: a.selectedOption ?? '',
        isCorrect: a.isCorrect,
        timeSpentSeconds: a.timeSpentSeconds,
        hintUsed: a.hintLevel > 0,
        hintLevel: a.hintLevel,
        createdAt: Date.now(),
      } as unknown as QuizAnswer))

      setData({
        attempt,
        answers: rawAnswers.map((a) => ({ answer: a, question: questionMap.get(a.questionId) })),
      })
      setLoading(false)
      return
    }

    // Fallback: load from Supabase
    if (attemptId) loadResult()
    else navigate('/home', { replace: true })
  }, [attemptId])

  async function loadResult() {
    if (!attemptId) return
    try {
      const { data: sessionRow, error: sessionError } = await sb
        .from('quiz_sessions').select('*').eq('id', attemptId).single()
      if (sessionError || !sessionRow) {
        navigate('/home', { replace: true })
        return
      }
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const s = sessionRow as any
      const storedAnswers = (s.answers ?? []) as Array<Record<string, unknown>>

      const attempt: QuizAttempt = {
        id: s.id,
        questionCount: (s.question_ids ?? []).length,
        answeredCount: storedAnswers.filter((a) => a.selectedOption !== null).length,
        correctCount: s.score ?? 0,
        wrongCount: storedAnswers.filter((a) => a.isCorrect === false).length,
        totalSeconds: s.completed_at && s.started_at
          ? Math.round((new Date(s.completed_at).getTime() - new Date(s.started_at).getTime()) / 1000)
          : 0,
        xpEarned: 0,
      } as unknown as QuizAttempt

      const rawAnswers = storedAnswers.map((a) => ({
        id: crypto.randomUUID(),
        quizAttemptId: attemptId,
        questionId: a.questionId as string,
        studentAnswer: a.selectedOption as string,
        isCorrect: a.isCorrect as boolean,
        timeSpentSeconds: (a.timeSpentSeconds as number) ?? 0,
        hintUsed: (a.hintLevel as number) > 0,
        hintLevel: (a.hintLevel as number) ?? 0,
        createdAt: Date.now(),
      } as unknown as QuizAnswer))

      setData({ attempt, answers: rawAnswers.map((a) => ({ answer: a, question: undefined })) })
    } catch (err) {
      console.error('loadResult error:', err)
      navigate('/home', { replace: true })
      return
    }
    setLoading(false)
  }

  if (loading) return <FullscreenLoader message="Sonuçlar yükleniyor..." />
  if (!data) return null

  const { attempt, answers } = data
  const accuracy = attempt.answeredCount > 0
    ? Math.round((attempt.correctCount / attempt.answeredCount) * 100)
    : 0
  const minutes = Math.floor(attempt.totalSeconds / 60)
  const seconds = attempt.totalSeconds % 60
  const xpEarned = attempt.xpEarned ?? 0

  const getGrade = (acc: number) => {
    if (acc >= 90) return { label: 'Mükemmel! 🏆', color: 'text-amber-500' }
    if (acc >= 75) return { label: 'Çok İyi! ⭐', color: 'text-green-600' }
    if (acc >= 60) return { label: 'İyi', color: 'text-blue-600' }
    if (acc >= 40) return { label: 'Gelişiyor', color: 'text-orange-500' }
    return { label: 'Daha Fazla Çalış', color: 'text-red-600' }
  }

  const grade = getGrade(accuracy)

  return (
    <div>
      <div className="max-w-xl mx-auto px-4 pt-8 pb-24">
        {/* Hero result */}
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: 'spring', bounce: 0.4 }}
          className="flex flex-col items-center text-center mb-8"
        >
          <ProgressRing
            value={accuracy}
            size={120}
            strokeWidth={10}
            color={accuracy >= 60 ? '#22c55e' : accuracy >= 40 ? '#f59e0b' : '#ef4444'}
            label={`${accuracy}%`}
            sublabel="Doğruluk"
          />
          <motion.h1
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className={cn('text-2xl font-black mt-4', grade.color)}
          >
            {grade.label}
          </motion.h1>
          {xpEarned > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
              className="flex items-center gap-1.5 mt-2 px-3 py-1.5 bg-amber-100 rounded-xl"
            >
              <Star size={14} className="text-amber-500" fill="currentColor" />
              <span className="text-sm font-bold text-amber-700">+{xpEarned} XP kazandın</span>
            </motion.div>
          )}
        </motion.div>

        {navMode === 'level_test' && (
          <button
            onClick={() => navigate('/home')}
            className="w-full mb-6 p-4 rounded-2xl text-left border border-[var(--color-primary-500)]/40 bg-[var(--color-primary-500)]/10"
          >
            <span className="block text-sm font-black text-[var(--text-primary)]">Seni tanıdık, planın hazır</span>
            <span className="block text-xs text-[var(--text-secondary)] mt-0.5">Bu bir not değil, başlangıç noktan. Koçunun bugünkü planını ana sayfada gör.</span>
          </button>
        )}

        {review && <CoachReview review={review} />}

        {/* Stats grid */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="grid grid-cols-3 gap-3 mb-6"
        >
          <StatCard
            icon={<CheckCircle2 size={18} className="text-green-500" />}
            value={attempt.correctCount}
            label="Doğru"
            valueClass="text-green-600"
          />
          <StatCard
            icon={<XCircle size={18} className="text-red-500" />}
            value={attempt.wrongCount}
            label="Yanlış"
            valueClass="text-red-600"
          />
          <StatCard
            icon={<Clock size={18} className="text-[var(--text-muted)]" />}
            value={`${minutes}:${String(seconds).padStart(2, '0')}`}
            label="Süre"
          />
        </motion.div>

        {/* Answer breakdown */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <button
            onClick={() => setShowAnswers((v) => !v)}
            className="w-full flex items-center justify-between px-4 py-3.5 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] mb-3 hover:bg-[var(--bg-subtle)] transition-colors"
          >
            <span className="font-semibold text-[var(--text-primary)]">
              Cevapları Gözden Geçir
            </span>
            <ChevronRight
              size={16}
              className={cn(
                'text-[var(--text-faint)] transition-transform',
                showAnswers && 'rotate-90'
              )}
            />
          </button>

          {showAnswers && (
            <div className="space-y-2 mb-6">
              {answers.map(({ answer, question }, i) => (
                <Card key={answer.id} variant={answer.isCorrect ? 'default' : 'bordered'}>
                  <div className="flex items-start gap-3">
                    <div
                      className={cn(
                        'w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5 text-xs font-bold',
                        answer.isCorrect ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                      )}
                    >
                      {i + 1}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-[var(--text-primary)] leading-relaxed">
                        {question?.text ?? ''}
                      </p>
                      <div className="flex items-center gap-3 mt-1.5">
                        <span className={cn('text-xs font-semibold', answer.isCorrect ? 'text-green-600' : 'text-red-600')}>
                          {answer.isCorrect ? '✓ Doğru' : `✗ ${answer.studentAnswer} (Doğru: ${question?.correctAnswer ?? ''})`}
                        </span>
                        <span className="text-xs text-[var(--text-faint)]">
                          {answer.timeSpentSeconds}s
                        </span>
                      </div>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </motion.div>

        {/* Boss Battle trigger — shown after topic quiz with decent score */}
        {navTopicId && (navMode === 'topic' || navMode === 'topic_end') && accuracy >= 60 && (
          <motion.button
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.55, type: 'spring', bounce: 0.45 }}
            onClick={() => navigate(`/boss/${navTopicId}`)}
            className="w-full mb-4 rounded-2xl py-4 px-5 flex items-center gap-4 text-left relative overflow-hidden"
            style={{
              background: 'linear-gradient(135deg, #1e1b4b 0%, #4c1d95 50%, #7c2d12 100%)',
              boxShadow: '0 8px 32px rgba(124, 45, 18, 0.45), 0 0 0 1px rgba(167,139,250,0.3)',
            }}
          >
            <div className="absolute inset-0" style={{ backgroundImage: 'radial-gradient(circle at 80% 50%, rgba(251,146,60,0.15) 0%, transparent 50%)' }} />
            <div className="relative w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 text-2xl"
              style={{ background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.2)' }}>
              👾
            </div>
            <div className="relative flex-1 min-w-0">
              <p className="font-black text-white text-sm leading-tight">PATRON KARŞINDA!</p>
              <p className="text-xs mt-0.5" style={{ color: 'rgba(255,255,255,0.6)' }}>
                Boss sorusunu doğru yanıtla → 100 XP + özel rozet
              </p>
            </div>
            <div className="relative shrink-0">
              <Swords size={20} className="text-orange-400" />
            </div>
          </motion.button>
        )}

        {/* Action buttons */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="grid grid-cols-2 gap-3"
        >
          <Button
            variant="secondary"
            size="lg"
            leftIcon={<Home size={16} />}
            fullWidth
            onClick={() => navigate('/home', { replace: true })}
          >
            Ana Sayfa
          </Button>
          <Button
            size="lg"
            leftIcon={<RotateCcw size={16} />}
            fullWidth
            onClick={() => navigate(-2)}
          >
            Tekrar
          </Button>
        </motion.div>
      </div>
    </div>
  )
}

function StatCard({
  icon,
  value,
  label,
  valueClass = 'text-[var(--text-primary)]',
}: {
  icon: React.ReactNode
  value: number | string
  label: string
  valueClass?: string
}) {
  return (
    <Card variant="default">
      <div className="flex flex-col items-center text-center gap-1.5">
        {icon}
        <span className={cn('text-xl font-black', valueClass)}>{value}</span>
        <span className="text-xs text-[var(--text-muted)]">{label}</span>
      </div>
    </Card>
  )
}
