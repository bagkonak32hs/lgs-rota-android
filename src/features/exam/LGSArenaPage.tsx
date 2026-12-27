import { useState, useEffect, useCallback, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  X,
  Clock,
  ChevronRight,
  ChevronLeft,
  Flag,
  LayoutGrid,
  ArrowLeft,
  Info,
  Swords,
  BookOpen,
  AlertTriangle,
  FileText,
  PlayCircle,
  Archive,
  PenTool,
  Gauge,
  HeartHandshake,
  Users,
} from 'lucide-react'
import { Button } from '@components/ui/Button'
import { ScratchpadOverlay } from '@components/ui/ScratchpadOverlay'
import { LiveRehearsalCard } from '@components/ui/LiveRehearsalCard'
import { RehearsalWaitingRoomModal } from '@components/ui/RehearsalWaitingRoomModal'
import { SpeedReadingModal } from '@components/ui/SpeedReadingModal'
import { LastWeekShieldModal } from '@components/ui/LastWeekShieldModal'
import { StudentRoomsTab } from './StudentRoomsTab'
import { rehearsalExamId, selectWeeklyRehearsalQuestions, getRehearsalWindowState } from '@engines/exam/WeeklyRehearsalService'
import { selectRoomQuestions, hasStudentCompletedRoom, publishRoomResult, type StudentRoom } from '@engines/exam/StudentRoomService'
import { useStudentStore } from '@app/stores/studentStore'
import { questionRepository } from '@storage/supabase/SupabaseQuestionRepository'
import { supabase } from '@storage/supabase/client'
import { scoreExam } from '@engines/exam/ScoringService'
import { recordExamAnswers } from '@engines/question/MasteryService'
import { reviewTest } from '@engines/coach/supervisor'
import { gamificationService } from '@engines/gamification/GamificationService'
import type { Question, ExamAttempt, ExamDefinition, ExamAnswer, SubjectCode } from '@core/types'
import { FullscreenLoader } from '@components/ui/FullscreenLoader'
import { LicenseGate } from '@components/ui/LicenseGate'
import { MathText } from '@components/ui/MathText'
import { QuestionFigure } from '@components/ui/QuestionFigure'
import { getQuestionCrop, shownOptions } from '@utils/lgsPageMap'
import { cn } from '@utils/cn'
import { XP_REWARDS } from '@core/config'
import { LGS_RULES } from '@core/config/examRules'
import { LGS_REAL_QUESTIONS } from '@data/lgsRealQuestions'

// Resmi LGS formatı: Sözel 50 soru (75 dk) + Sayısal 40 soru (80 dk) = 155 dk
const SUBJECT_COUNTS: Record<string, number> = LGS_RULES.QUESTION_COUNTS

const LGS_DEFINITION: ExamDefinition = {
  id: 'c0000000-0000-4000-8000-000000002026', // veritabanında UUID olmalı
  type: 'lgs_full',
  title: 'LGS Deneme Sınavı',
  description: 'Resmi LGS formatında tam deneme sınavı (2 oturum · 155 dk)',
  subjects: ['turkce', 'tarih', 'din', 'ingilizce', 'matematik', 'fen'],
  questionCount: LGS_RULES.TOTAL_QUESTIONS,
  timeLimitSeconds: LGS_RULES.TOTAL_TIME_SECONDS,
  sessions: [
    {
      name: LGS_RULES.SESSIONS.sozel.name,
      subjects: [...LGS_RULES.SESSIONS.sozel.subjects],
      questionCount: LGS_RULES.SESSIONS.sozel.totalQuestions,
      timeLimitSeconds: LGS_RULES.SESSIONS.sozel.timeLimitSeconds,
    },
    {
      name: LGS_RULES.SESSIONS.sayisal.name,
      subjects: [...LGS_RULES.SESSIONS.sayisal.subjects],
      questionCount: LGS_RULES.SESSIONS.sayisal.totalQuestions,
      timeLimitSeconds: LGS_RULES.SESSIONS.sayisal.timeLimitSeconds,
    },
  ],
  metadata: { official: false },
  isActive: true,
  createdAt: Date.now(),
}

const SESSION_DETAILS = [
  {
    name: LGS_RULES.SESSIONS.sozel.name,
    time: `${LGS_RULES.SESSIONS.sozel.timeLimitMinutes} dk`,
    color: '#6366f1',
    subjects: [
      { icon: '📖', name: 'Türkçe', count: LGS_RULES.QUESTION_COUNTS.turkce },
      { icon: '🏛️', name: 'T.C. İnkılap Tarihi', count: LGS_RULES.QUESTION_COUNTS.tarih },
      { icon: '🕌', name: 'Din Kültürü', count: LGS_RULES.QUESTION_COUNTS.din },
      { icon: '🌍', name: 'İngilizce', count: LGS_RULES.QUESTION_COUNTS.ingilizce },
    ],
  },
  {
    name: LGS_RULES.SESSIONS.sayisal.name,
    time: `${LGS_RULES.SESSIONS.sayisal.timeLimitMinutes} dk`,
    color: '#ef4444',
    subjects: [
      { icon: '📐', name: 'Matematik', count: LGS_RULES.QUESTION_COUNTS.matematik },
      { icon: '🔬', name: 'Fen Bilimleri', count: LGS_RULES.QUESTION_COUNTS.fen },
    ],
  },
]

type Stage = 'intro' | 'exam' | 'between' | 'done'

function getPageImageUrl(questionId: string, pageMap: Record<string, string>): string | null {
  const match = questionId.match(/^lgs(\d{4})-(say|soz)-(\w+)-q(\d+)$/)
  if (!match) return null
  const [, year, bolum, subject, num] = match
  const bolumFull = bolum === 'say' ? 'sayisal' : 'sozel'
  const key = `${year}-${bolumFull}-${subject}-q${parseInt(num)}`
  const url = pageMap[key] ?? null
  if (url && /-page-1\.jpg$/i.test(url)) return null
  return url
}

async function topicNames(ids: string[]): Promise<Record<string, string>> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data } = await (supabase as any).from('topics').select('id, name').in('id', [...new Set(ids)])
  return Object.fromEntries(((data ?? []) as Array<{ id: string; name: string }>).map((t) => [t.id, t.name]))
}

export default function LGSArenaPage() {
  const navigate = useNavigate()
  const profile = useStudentStore((s) => s.profile)

  const [stage, setStage] = useState<Stage>('intro')
  const [sessionIdx, setSessionIdx] = useState(0)
  const [questions, setQuestions] = useState<Question[][]>([[], []])
  const [answers, setAnswers] = useState<ExamAnswer[]>([])
  const [currentIdx, setCurrentIdx] = useState(0)
  const [timeLeft, setTimeLeft] = useState(LGS_DEFINITION.sessions[0].timeLimitSeconds)
  const [showAnswerSheet, setShowAnswerSheet] = useState(false)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [saving, setSaving] = useState(false)
  const [pageMap, setPageMap] = useState<Record<string, string>>({})
  const [imgExpanded, setImgExpanded] = useState(false)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const [arenaTab, setArenaTab] = useState<'sim' | 'rooms' | 'archive'>('sim')
  const [archiveExams, setArchiveExams] = useState<ExamDefinition[]>([])
  const [archiveLoading, setArchiveLoading] = useState(true)
  const [breakTimeLeft, setBreakTimeLeft] = useState(15 * 60)
  const [scratchpadOpen, setScratchpadOpen] = useState(false)
  const [speedReadOpen, setSpeedReadOpen] = useState(false)
  const [shieldOpen, setShieldOpen] = useState(false)
  const [waitingRoomOpen, setWaitingRoomOpen] = useState(false)
  const [rehearsalWeekKey, setRehearsalWeekKey] = useState<string | null>(null)
  const [activeStudentRoom, setActiveStudentRoom] = useState<StudentRoom | null>(null)
  // Okulum sayfasından gelen okul denemesi; sonucu herkese açık oda listesinde yayınlanmaz
  const location = useLocation()
  const [schoolExam] = useState(() => (location.state as { schoolExam?: StudentRoom } | null)?.schoolExam ?? null)
  const schoolExamStarted = useRef(false)
  const [remedyLoading, setRemedyLoading] = useState(false)
  const [remedyNotice, setRemedyNotice] = useState<string | null>(null)

  async function startMistakesRemedyExam() {
    if (!profile?.id || remedyLoading) return
    setRemedyLoading(true)
    setRemedyNotice(null)
    try {
      const sb = supabase as any
      const { data, error } = await sb
        .from('mistake_records')
        .select('question_id')
        .eq('student_id', profile.id)
        .eq('is_solved', false)
        .limit(20)
      if (error) throw error
      const ids = (data ?? [])
        .map((r: { question_id?: string }) => r.question_id)
        .filter(Boolean) as string[]
      if (ids.length === 0) {
        setRemedyNotice('Harika! Şu an çözülmemiş yanlış sorun bulunmuyor.')
        return
      }
      navigate(`/quiz/wrong_review?questionIds=${ids.join(',')}`)
    } catch {
      setRemedyNotice('Yanlış soruları yüklenemedi. Lütfen tekrar dene.')
    } finally {
      setRemedyLoading(false)
    }
  }

  useEffect(() => {
    const sb = supabase as any
    sb.from('exam_definitions')
      .select('*')
      .eq('type', 'lgs_archive')
      .then(({ data }: { data: Record<string, unknown>[] | null }) => {
        if (data) {
          setArchiveExams(data.map((d) => {
            const meta = (d.metadata as Record<string, unknown>) ?? {}
            return {
              ...d,
              questionCount: (d.question_count as number) ?? 0,
              timeLimitSeconds: (d.time_limit_seconds as number) ?? 0,
              isActive: (d.is_active as boolean) ?? true,
              createdAt: Date.now(),
              metadata: {
                ...meta,
                lgsYear: (meta.lgsYear ?? meta.lgs_year) as number | undefined,
              },
            } as unknown as ExamDefinition
          }))
        }
        setArchiveLoading(false)
      })
  }, [])

  useEffect(() => {
    fetch('/lgs-pages/question_page_map.json')
      .then((r) => (r.ok ? r.json() : {}))
      .then((data) => setPageMap(data))
      .catch(() => {})
  }, [])

  useEffect(() => {
    if (!profile) return
    loadQuestions().catch(() => { setLoadError(true); setLoading(false) })
  }, [profile])

  useEffect(() => {
    if (stage !== 'exam') {
      if (timerRef.current) clearInterval(timerRef.current)
      return
    }
    timerRef.current = setInterval(() => {
      setTimeLeft((t) => Math.max(0, t - 1))
    }, 1000)
    return () => { if (timerRef.current) clearInterval(timerRef.current) }
  }, [stage, sessionIdx])

  // Süre bitince oturum, son cevaplarla kapanır (sayaç eski cevap listesini tutardı)
  useEffect(() => {
    if (stage === 'exam' && timeLeft === 0) handleSessionEnd()
  }, [stage, timeLeft])

  // Her soruda geçen süre; aynı soruya dönülürse eklenir
  const questionSeconds = useRef(new Map<string, number>())
  const lateAnswers = useRef(new Set<string>())
  const opened = useRef<{ id: string; at: number } | null>(null)
  function closeQuestion() {
    if (!opened.current) return
    const { id, at } = opened.current
    questionSeconds.current.set(id, (questionSeconds.current.get(id) ?? 0) + (Date.now() - at) / 1000)
    opened.current = null
  }
  const openId = stage === 'exam' ? questions[sessionIdx]?.[currentIdx]?.id : undefined
  useEffect(() => {
    if (!openId) return
    opened.current = { id: openId, at: Date.now() }
    return closeQuestion
  }, [openId])

  async function loadQuestions() {
    if (!profile) return
    const sessionQs: Question[][] = []
    for (const session of LGS_DEFINITION.sessions) {
      const qs: Question[] = []
      for (const sc of session.subjects) {
        const count = SUBJECT_COUNTS[sc] ?? 10
        const fetched = await questionRepository.getForAdaptive(profile.id, sc as SubjectCode, count)
        qs.push(...fetched)
      }
      sessionQs.push(qs)
    }
    const allQs = sessionQs.flat()
    const initAnswers: ExamAnswer[] = allQs.map((q) => ({
      questionId: q.id,
      selectedOption: undefined,
      isMarked: false,
      isSkipped: false,
      timeSpentSeconds: 0,
    }))
    setQuestions(sessionQs)
    setAnswers(initAnswers)
    setLoading(false)
  }

  async function startWeeklyRehearsal(lateSeconds: number, weekKey: string) {
    if (!profile) return
    setLoading(true)
    try {
      const sb = supabase as any
      const { data: idRows } = await sb
        .from('questions')
        .select('id')
        .eq('grade', 8)
        .order('id', { ascending: true })
        .limit(1500)
      const ids = ((idRows ?? []) as Array<{ id: string }>).map((r) => r.id)
      const dbPool = await questionRepository.getByIds(ids)
      const byId = new Map<string, Question>()
      for (const q of dbPool) byId.set(q.id, q)
      for (const q of LGS_REAL_QUESTIONS) {
        if (!byId.has(q.id)) byId.set(q.id, q)
      }
      const pool = Array.from(byId.values())
      pool.sort((a, b) => a.id.localeCompare(b.id))
      const weeklyQs = selectWeeklyRehearsalQuestions(pool, weekKey)
      const finalQs = weeklyQs.flat().length >= 20 ? weeklyQs : questions
      const initAnswers: ExamAnswer[] = finalQs.flat().map((q) => ({
        questionId: q.id,
        selectedOption: undefined,
        isMarked: false,
        isSkipped: false,
        timeSpentSeconds: 0,
      }))
      setRehearsalWeekKey(weekKey)
      setActiveStudentRoom(null)
      setQuestions(finalQs)
      setAnswers(initAnswers)
      setSessionIdx(0)
      setCurrentIdx(0)
      setTimeLeft(Math.max(60, LGS_DEFINITION.sessions[0].timeLimitSeconds - Math.max(0, lateSeconds)))
      setLoading(false)
      setStage('exam')
    } catch {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (!schoolExam || loading || schoolExamStarted.current) return
    schoolExamStarted.current = true
    navigate('.', { replace: true, state: null })
    void startStudentRoom(schoolExam)
  }, [loading])

  async function startStudentRoom(room: StudentRoom) {
    if (profile?.id && (room.alreadyCompleted || (await hasStudentCompletedRoom(room.id, profile.id)))) {
      return
    }
    setLoading(true)
    try {
      const sb = supabase as any
      const { data: idRows } = await sb
        .from('questions')
        .select('id')
        .eq('grade', 8)
        .order('id', { ascending: true })
        .limit(1500)
      const ids = ((idRows ?? []) as Array<{ id: string }>).map((r) => r.id)
      const dbPool = await questionRepository.getByIds(ids)
      const byId = new Map<string, Question>()
      for (const q of dbPool) byId.set(q.id, q)
      for (const q of LGS_REAL_QUESTIONS) {
        if (!byId.has(q.id)) byId.set(q.id, q)
      }
      const pool = Array.from(byId.values())
      pool.sort((a, b) => a.id.localeCompare(b.id))
      const roomQs = selectRoomQuestions(pool, room.id, room.format)
      const initAnswers: ExamAnswer[] = roomQs.flat().map((q) => ({
        questionId: q.id,
        selectedOption: undefined,
        isMarked: false,
        isSkipped: false,
        timeSpentSeconds: 0,
      }))
      setRehearsalWeekKey(null)
      setActiveStudentRoom(room)
      setQuestions(roomQs)
      setAnswers(initAnswers)
      setSessionIdx(0)
      setCurrentIdx(0)
      setTimeLeft(room.durationMinutes * 60)
      setLoading(false)
      setStage('exam')
    } catch {
      setLoading(false)
    }
  }

  async function startArchiveExam(exam: ExamDefinition) {
    const meta = exam.metadata as Record<string, unknown>
    const lgsYear = meta?.lgsYear ?? meta?.lgs_year
    if (!lgsYear) return
    const year = String(lgsYear)
    setLoading(true)
    setLoadError(false)
    try {
      const sb = supabase as any
      const [{ data: sozelIds }, { data: sayisalIds }] = await Promise.all([
        sb.from('questions').select('id').ilike('id', `lgs${year}-soz-%`),
        sb.from('questions').select('id').ilike('id', `lgs${year}-say-%`),
      ])
      const [sozelRes, sayisalRes] = await Promise.all([
        questionRepository.getByIds((sozelIds ?? []).map((r: { id: string }) => r.id)),
        questionRepository.getByIds((sayisalIds ?? []).map((r: { id: string }) => r.id)),
      ])
      const sozelQs =
        sozelRes.length > 0
          ? sozelRes
          : LGS_REAL_QUESTIONS.filter((q) => q.id.startsWith(`lgs${year}-soz-`))
      const sayisalQs =
        sayisalRes.length > 0
          ? sayisalRes
          : LGS_REAL_QUESTIONS.filter((q) => q.id.startsWith(`lgs${year}-say-`))
      const sort = (a: Question, b: Question) => a.id.localeCompare(b.id)
      sozelQs.sort(sort)
      sayisalQs.sort(sort)
      const sessionQs = [sozelQs, sayisalQs]
      const initAnswers: ExamAnswer[] = sessionQs.flat().map((q) => ({
        questionId: q.id, selectedOption: undefined, isMarked: false, isSkipped: false, timeSpentSeconds: 0,
      }))
      setQuestions(sessionQs)
      setAnswers(initAnswers)
      setSessionIdx(0)
      setCurrentIdx(0)
      setTimeLeft(exam.sessions[0]?.timeLimitSeconds ?? LGS_DEFINITION.sessions[0].timeLimitSeconds)
      setLoading(false)
      setStage('exam')
    } catch {
      setLoadError(true)
      setLoading(false)
    }
  }

  const currentSessionQs = questions[sessionIdx] ?? []
  const currentQuestion = currentSessionQs[currentIdx]
  const crop = currentQuestion ? getQuestionCrop(currentQuestion.id) : null
  const imageOnly = crop !== null && !crop.textOk

  const getAnswer = useCallback(
    (questionId: string) => answers.find((a) => a.questionId === questionId),
    [answers]
  )

  useEffect(() => {
    setImgExpanded(false)
  }, [currentIdx, sessionIdx])

  useEffect(() => {
    if (stage !== 'between') return
    const id = setInterval(() => {
      setBreakTimeLeft((prev) => (prev > 0 ? prev - 1 : 0))
    }, 1000)
    return () => clearInterval(id)
  }, [stage])

  function selectOption(questionId: string, opt: string) {
    if (timeLeft < 300) lateAnswers.current.add(questionId)
    else lateAnswers.current.delete(questionId)
    setAnswers((prev) =>
      prev.map((a) => (a.questionId === questionId ? { ...a, selectedOption: opt, isSkipped: false } : a))
    )
  }

  function toggleMark(questionId: string) {
    setAnswers((prev) =>
      prev.map((a) => (a.questionId === questionId ? { ...a, isMarked: !a.isMarked } : a))
    )
  }

  function handleSessionEnd() {
    if (timerRef.current) clearInterval(timerRef.current)
    if (sessionIdx < questions.length - 1) {
      setBreakTimeLeft(15 * 60)
      setStage('between')
      setCurrentIdx(0)
    } else {
      finishExam()
    }
  }

  function startNextSession() {
    const nextIdx = sessionIdx + 1
    setSessionIdx(nextIdx)
    setTimeLeft(LGS_DEFINITION.sessions[nextIdx].timeLimitSeconds)
    setCurrentIdx(0)
    setStage('exam')
  }

  async function finishExam() {
    if (!profile || saving) return
    setSaving(true)
    setStage('done')
    closeQuestion()
    const timedAnswers = answers.map((a) => ({ ...a, timeSpentSeconds: Math.round(questionSeconds.current.get(a.questionId) ?? 0) }))
    const attemptId = crypto.randomUUID()
    const effectiveExamId = activeStudentRoom
      ? activeStudentRoom.id
      : rehearsalWeekKey
        ? rehearsalExamId(rehearsalWeekKey)
        : LGS_DEFINITION.id
    const attempt: ExamAttempt = {
      id: attemptId,
      examDefinitionId: effectiveExamId,
      studentId: profile.id,
      state: 'completed',
      startedAt: Date.now() - LGS_DEFINITION.timeLimitSeconds * 1000,
      completedAt: Date.now(),
      answers: timedAnswers,
      currentQuestionIndex: 0,
      currentSessionIndex: Math.max(0, questions.length - 1),
      timeRemainingSeconds: 0,
      isTimerPaused: false,
    }
    const allQs = questions.flat()
    const result = scoreExam(attempt, LGS_DEFINITION, allQs)
    const examResult = {
      id: crypto.randomUUID(),
      attemptId,
      studentId: profile.id,
      examDefinitionId: effectiveExamId,
      ...result,
    }
    // Supabase'e kaydet
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const sb = supabase as any
    const accuracyPct = result.totalQuestions > 0
      ? Math.round((result.correct / result.totalQuestions) * 100) : 0
    const timeSpent = result.timeAnalysis?.totalSeconds ?? 0
    if (!activeStudentRoom && rehearsalWeekKey) {
      await sb.rpc('ensure_rehearsal_exam', { p_week: rehearsalWeekKey })
    }
    await sb.from('exam_attempts').upsert({
      id: attempt.id, exam_definition_id: attempt.examDefinitionId,
      student_id: attempt.studentId, state: attempt.state,
      started_at:    new Date(attempt.startedAt).toISOString(),
      completed_at:  new Date(attempt.completedAt!).toISOString(),
      answers:       attempt.answers,
      current_question_index: attempt.currentQuestionIndex,
      current_session_index:  attempt.currentSessionIndex,
      time_remaining_seconds: attempt.timeRemainingSeconds,
      is_timer_paused:        attempt.isTimerPaused,
    })
    await sb.from('exam_results').upsert({
      id: examResult.id, attempt_id: examResult.attemptId,
      student_id: examResult.studentId, exam_definition_id: examResult.examDefinitionId,
      correct: result.correct, wrong: result.wrong, empty: result.empty,
      total_questions: result.totalQuestions, net_score: result.netScore,
      accuracy_percent: accuracyPct,
      time_spent_seconds: timeSpent,
      subject_results: result.subjectResults,
    })
    if (activeStudentRoom && activeStudentRoom.id !== schoolExam?.id) {
      await publishRoomResult({
        attemptId,
        roomId: activeStudentRoom.id,
        studentId: profile.id,
        displayName: profile.name,
        netScore: result.netScore,
        correct: result.correct,
        wrong: result.wrong,
        empty: result.empty,
        accuracyPercent: accuracyPct,
      })
    }
    const xp = XP_REWARDS.exam_complete + Math.round(result.netScore * 2)
    const byId = new Map(allQs.map((q) => [q.id, q]))
    const examAnswers = timedAnswers.flatMap((a) => {
      const question = byId.get(a.questionId)
      if (!question || !a.selectedOption || a.isSkipped) return []
      const key = Array.isArray(question.correctAnswer) ? question.correctAnswer[0] : question.correctAnswer
      return [{ question, isCorrect: a.selectedOption === key, timeSpentSeconds: a.timeSpentSeconds, late: lateAnswers.current.has(a.questionId) }]
    })
    const [, items] = await Promise.all([
      gamificationService.awardXP(profile.id, xp, 'exam_complete', 'LGS Arena tamamlandı'),
      recordExamAnswers(profile.id, examAnswers).catch(() => []), // sonuç ekranını engellemesin
    ])
    navigate(`/exam/result/${attemptId}`, { replace: true, state: { review: reviewTest(items, await topicNames(items.flatMap((i) => (i.topicId ? [i.topicId] : [])))) } })
  }

  if (!profile || loading) return <FullscreenLoader message="Sınav hazırlanıyor..." />

  if (loadError) return (
    <div className="flex flex-col items-center justify-center gap-4 p-8 text-center min-h-[60vh]">
      <div className="w-16 h-16 rounded-2xl bg-rose-500/10 flex items-center justify-center">
        <AlertTriangle size={28} className="text-rose-500" />
      </div>
      <h2 className="text-xl font-bold text-[var(--text-primary)]">Sorular yüklenemedi</h2>
      <p className="text-[var(--text-muted)] text-sm max-w-xs">Soru veritabanı henüz hazır değil. Lütfen uygulamayı yenileyin.</p>
      <Button variant="secondary" onClick={() => window.location.reload()}>Yenile</Button>
    </div>
  )

  const minutes = Math.floor(timeLeft / 60)
  const secs = timeLeft % 60
  const isLowTime = timeLeft < 300

  // ─── INTRO ───────────────────────────────────────────────────────────────────
  if (stage === 'intro') {
    const totalQs = questions.flat().length
    const hasQuestions = totalQs > 0

    return (
      <div className="flex flex-col items-center pb-8">
        {/* Centered card wrapper */}
        <div className="w-full max-w-2xl">

        {/* Hero Banner */}
        <div className="relative overflow-hidden bg-gradient-to-br from-red-700 via-rose-600 to-orange-500 px-6 pt-14 pb-14 lg:rounded-3xl lg:mt-6 lg:mx-4">
          {/* Decorative circles */}
          <div className="absolute -top-16 -right-16 w-64 h-64 rounded-full bg-white/5 pointer-events-none" />
          <div className="absolute -bottom-12 -left-12 w-48 h-48 rounded-full bg-white/5 pointer-events-none" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 rounded-full bg-white/3 pointer-events-none" />

          <button
            onClick={() => navigate(-1)}
            className="absolute top-4 left-4 w-9 h-9 rounded-xl flex items-center justify-center
                       bg-white/20 hover:bg-white/30 transition-colors active:scale-95"
          >
            <ArrowLeft size={18} className="text-white" />
          </button>

          <div className="relative text-center">
            {/* Large icon with glow */}
            <div className="relative inline-flex mb-5">
              <div className="w-20 h-20 rounded-3xl bg-white/15 backdrop-blur-sm flex items-center justify-center shadow-2xl border border-white/20">
                <Swords size={36} className="text-white" />
              </div>
              <div className="absolute inset-0 rounded-3xl bg-white/10 blur-xl scale-125 -z-10" />
            </div>

            <h1
              className="text-4xl font-black text-white tracking-tight mb-1"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              LGS Arena
            </h1>
            <p className="text-white/80 text-sm font-medium mb-6">
              Gerçek LGS koşullarında tam deneme sınavı
            </p>

            {/* Stat badges */}
            <div className="flex items-center justify-center gap-2.5 flex-wrap">
              {[
                { label: '90', sub: 'Soru' },
                { label: '85', sub: 'Dakika' },
                { label: '2', sub: 'Oturum' },
              ].map((b) => (
                <div
                  key={b.label}
                  className="bg-white/15 backdrop-blur-sm rounded-2xl px-5 py-2.5 text-center border border-white/10"
                >
                  <p
                    className="text-white font-black text-2xl leading-none mb-0.5"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    {b.label}
                  </p>
                  <p className="text-white/70 text-[11px] font-medium">{b.sub}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Tab Switcher */}
        <div className="flex gap-2 px-4 pt-4 pb-1">
          <button
            onClick={() => setArenaTab('sim')}
            className={cn(
              'flex-1 flex items-center justify-center gap-2 py-3 rounded-2xl text-sm font-bold transition-all',
              arenaTab === 'sim'
                ? 'bg-[var(--color-primary-600)] text-white shadow-md'
                : 'bg-[var(--bg-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            )}
          >
            <Swords size={15} />
            Deneme Sınavı
          </button>
          <button
            onClick={() => setArenaTab('rooms')}
            className={cn(
              'flex-1 flex items-center justify-center gap-1.5 py-3 rounded-2xl text-xs sm:text-sm font-bold transition-all',
              arenaTab === 'rooms'
                ? 'bg-[var(--color-primary-600)] text-white shadow-md'
                : 'bg-[var(--bg-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            )}
          >
            <Users size={15} />
            Deneme Odaları
          </button>
          <button
            onClick={() => setArenaTab('archive')}
            className={cn(
              'flex-1 flex items-center justify-center gap-2 py-3 rounded-2xl text-sm font-bold transition-all',
              arenaTab === 'archive'
                ? 'bg-[var(--color-primary-600)] text-white shadow-md'
                : 'bg-[var(--bg-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            )}
          >
            <Archive size={15} />
            LGS Arşivi
          </button>
        </div>

        {arenaTab === 'sim' && (
        <div className="flex-1 px-4 lg:px-8 py-5 w-full space-y-4">

          {/* LGS Bilgilendirme Kartı — dark-mode compatible */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 overflow-hidden relative"
          >
            {/* Blue accent strip */}
            <div className="absolute left-0 top-0 bottom-0 w-1 bg-blue-500 rounded-l-2xl" />
            <div className="pl-3">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-7 h-7 rounded-lg bg-blue-500/15 flex items-center justify-center shrink-0">
                  <Info size={14} className="text-blue-500" />
                </div>
                <p className="font-bold text-[var(--text-primary)] text-sm">LGS Hakkında Bilgi</p>
              </div>
              <div className="space-y-1.5 text-xs text-[var(--text-secondary)] leading-relaxed">
                <p>• <strong className="text-[var(--text-primary)]">LGS (Liselere Geçiş Sınavı)</strong> her yıl 8. sınıf öğrencileri için yapılır.</p>
                <p>• Sınav <strong className="text-[var(--text-primary)]">Sözel</strong> ve <strong className="text-[var(--text-primary)]">Sayısal</strong> olmak üzere 2 oturumda gerçekleşir.</p>
                <p>• Her <strong className="text-[var(--text-primary)]">{LGS_RULES.NET_PENALTY_LABEL}</strong> ({LGS_RULES.NET_FORMULA_LABEL}).</p>
                <p>• Sistemde <strong className="text-[var(--text-primary)]">2018–2026 yılları</strong> arasındaki gerçek LGS sorularından derleme mevcuttur.</p>
              </div>
            </div>
          </motion.div>

          {/* Oturum Dağılımı */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.18 }}
          >
            <div className="flex items-center gap-1.5 mb-3">
              <BookOpen size={12} className="text-[var(--text-faint)]" />
              <span className="text-xs font-semibold text-[var(--text-faint)]">Sınav Yapısı</span>
            </div>
            <div className="space-y-3">
              {SESSION_DETAILS.map((session, si) => (
                <div
                  key={si}
                  className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] overflow-hidden"
                >
                  {/* Session Header */}
                  <div
                    className="flex items-center justify-between px-4 py-3"
                    style={{ background: `${session.color}12` }}
                  >
                    <div className="flex items-center gap-2.5">
                      <div
                        className="w-7 h-7 rounded-xl flex items-center justify-center text-white text-xs font-black shadow-sm"
                        style={{ backgroundColor: session.color }}
                      >
                        {si + 1}
                      </div>
                      <span
                        className="font-black text-sm text-[var(--text-primary)]"
                        style={{ fontFamily: 'var(--font-display)' }}
                      >
                        {session.name}
                      </span>
                    </div>
                    <div
                      className="flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-lg"
                      style={{ color: session.color, background: `${session.color}15` }}
                    >
                      <Clock size={11} />
                      {session.time}
                    </div>
                  </div>
                  {/* Subjects */}
                  <div className="divide-y divide-[var(--border-subtle)]">
                    {session.subjects.map((s) => (
                      <div key={s.name} className="flex items-center justify-between px-4 py-2.5">
                        <div className="flex items-center gap-2.5">
                          <span className="text-base">{s.icon}</span>
                          <span className="text-sm text-[var(--text-primary)] font-medium">{s.name}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <span
                            className="text-base font-black"
                            style={{ color: session.color, fontFamily: 'var(--font-display)' }}
                          >
                            {s.count}
                          </span>
                          <span className="text-xs text-[var(--text-muted)]">soru</span>
                        </div>
                      </div>
                    ))}
                    <div className="flex items-center justify-between px-4 py-2.5 bg-[var(--bg-subtle)]">
                      <span className="text-xs font-semibold text-[var(--text-faint)]">Toplam</span>
                      <span
                        className="text-sm font-black text-[var(--text-primary)]"
                        style={{ fontFamily: 'var(--font-display)' }}
                      >
                        {session.subjects.reduce((a, s) => a + s.count, 0)} soru
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>

          {/* Uyarı — dark-mode compatible */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.26 }}
            className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] px-4 py-3.5 flex items-start gap-3 relative overflow-hidden"
          >
            <div className="absolute left-0 top-0 bottom-0 w-1 bg-amber-500 rounded-l-2xl" />
            <div className="pl-1 flex items-start gap-3">
              <div className="w-7 h-7 rounded-lg bg-amber-500/15 flex items-center justify-center shrink-0 mt-0.5">
                <AlertTriangle size={14} className="text-amber-500" />
              </div>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                Sınav başladıktan sonra <strong className="text-[var(--text-primary)]">süre durmaz</strong>.
                Oturumlar arasında kısa bir mola verilir.
                Sınavı sakin bir ortamda çözmanı öneririz.
              </p>
            </div>
          </motion.div>

          {/* 1. 09:30 Canlı LGS Prova & 2. Hız Okuma & 6. Son 7 Gün Kalkanı */}
          <LiveRehearsalCard
            disabled={!hasQuestions}
            onEnterWaitingRoom={() => setWaitingRoomOpen(true)}
            onStartLiveRehearsal={(lateSec, wk) => startWeeklyRehearsal(lateSec, wk)}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setSpeedReadOpen(true)}
              className="group relative overflow-hidden flex items-center gap-3 py-3.5 px-4 rounded-2xl border border-indigo-500/35 bg-[var(--bg-surface)] hover:border-indigo-400 text-left transition-all active:scale-[0.99] shadow-sm"
            >
              {/* Soldan sağa renkli ışık geçişi */}
              <motion.span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 w-1/2 -left-1/2"
                style={{
                  background: 'linear-gradient(90deg, transparent, rgba(99,102,241,0.22), rgba(6,182,212,0.18), transparent)',
                }}
                animate={{ x: ['0%', '400%'] }}
                transition={{ duration: 4.2, repeat: Infinity, repeatDelay: 1.2, ease: 'easeInOut' }}
              />
              <div className="relative z-10 w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500/20 to-cyan-500/20 border border-indigo-400/30 flex items-center justify-center shrink-0">
                <Gauge size={17} className="text-indigo-500" />
              </div>
              <div className="relative z-10 min-w-0">
                <p className="text-xs sm:text-sm font-black text-[var(--text-primary)] leading-tight">
                  Paragraf Hız Okuma
                </p>
                <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
                  Okuma hızını ve dikkati artır
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setShieldOpen(true)}
              className="group relative overflow-hidden flex items-center gap-3 py-3.5 px-4 rounded-2xl border border-sky-500/35 bg-[var(--bg-surface)] hover:border-emerald-400 text-left transition-all active:scale-[0.99] shadow-sm"
            >
              {/* Soldan sağa renkli ışık geçişi */}
              <motion.span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 w-1/2 -left-1/2"
                style={{
                  background: 'linear-gradient(90deg, transparent, rgba(14,165,233,0.22), rgba(16,185,129,0.18), transparent)',
                }}
                animate={{ x: ['0%', '400%'] }}
                transition={{ duration: 4.2, delay: 1.8, repeat: Infinity, repeatDelay: 1.2, ease: 'easeInOut' }}
              />
              <div className="relative z-10 w-9 h-9 rounded-xl bg-gradient-to-br from-sky-500/20 to-emerald-500/20 border border-sky-400/30 flex items-center justify-center shrink-0">
                <HeartHandshake size={17} className="text-sky-500" />
              </div>
              <div className="relative z-10 min-w-0">
                <p className="text-xs sm:text-sm font-black text-[var(--text-primary)] leading-tight">
                  Son 7 Gün &amp; Nefes
                </p>
                <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
                  Sınav öncesi sakinleş &amp; odaklan
                </p>
              </div>
            </button>
          </div>

          {/* Başla butonu */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.32 }}
            className="pt-1 pb-28"
          >
            {!hasQuestions && (
              <div className="text-center mb-4 text-sm text-[var(--text-muted)] bg-[var(--bg-subtle)] rounded-xl p-3">
                Sınav için soru bulunamadı. Lütfen uygulamayı yenileyin.
              </div>
            )}
            <button
              disabled={!hasQuestions}
              onClick={() => {
                setTimeLeft(LGS_DEFINITION.sessions[0].timeLimitSeconds)
                setStage('exam')
              }}
              className={cn(
                'relative w-full py-5 rounded-2xl font-black text-lg text-white transition-all overflow-hidden',
                hasQuestions
                  ? 'bg-gradient-to-r from-red-600 via-rose-500 to-orange-500 shadow-xl shadow-orange-500/30 active:scale-95 hover:shadow-2xl hover:shadow-orange-500/40'
                  : 'bg-[var(--bg-subtle)] text-[var(--text-faint)] cursor-not-allowed'
              )}
              style={hasQuestions ? { fontFamily: 'var(--font-display)' } : {}}
            >
              {hasQuestions && (
                <span className="absolute inset-0 bg-white/10 opacity-0 hover:opacity-100 transition-opacity" />
              )}
              {hasQuestions ? '⚔️  Sınava Başla' : 'Sorular Yükleniyor...'}
            </button>

            <button
              type="button"
              disabled={remedyLoading}
              onClick={startMistakesRemedyExam}
              className="mt-3 w-full py-3.5 px-4 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] hover:border-indigo-400/50 text-sm font-bold text-[var(--text-primary)] transition-all flex items-center justify-center gap-2"
            >
              <AlertTriangle size={16} className="text-amber-500" />
              {remedyLoading ? 'Telafi Denemesi Hazırlanıyor...' : 'Yanlışlarımdan Telafi Denemesi Üret (En Fazla 20 Soru)'}
            </button>
            {remedyNotice && (
              <p className="mt-2 text-center text-xs font-medium text-amber-500">{remedyNotice}</p>
            )}
          </motion.div>
        </div>
        )}
        <SpeedReadingModal open={speedReadOpen} onClose={() => setSpeedReadOpen(false)} />
        <LastWeekShieldModal open={shieldOpen} onClose={() => setShieldOpen(false)} />
        <RehearsalWaitingRoomModal
          open={waitingRoomOpen}
          onClose={() => setWaitingRoomOpen(false)}
          onAutoStart={(lateSec) => {
            setWaitingRoomOpen(false)
            startWeeklyRehearsal(lateSec, getRehearsalWindowState().weekKey)
          }}
        />

        {arenaTab === 'rooms' && profile && (
          <StudentRoomsTab
            studentId={profile.id}
            studentName={profile.name}
            onJoinRoom={(room) => void startStudentRoom(room)}
          />
        )}

        {arenaTab === 'archive' && (
          <div className="px-4 lg:px-8 py-5 pb-28 w-full space-y-4">
            {archiveLoading ? (
              <div className="flex items-center justify-center py-16">
                <div className="w-8 h-8 rounded-full border-2 border-[var(--color-primary-500)] border-t-transparent animate-spin" />
              </div>
            ) : (
              <>
                {[2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026].map((year, i) => {
                  const dbExam = archiveExams.find(
                    (e) => {
                      const meta = e.metadata as Record<string, unknown>
                      const lgsYear = meta?.lgsYear ?? meta?.lgs_year
                      return lgsYear === year || e.title?.includes(String(year))
                    }
                  )
                  const localYearQs = LGS_REAL_QUESTIONS.filter((q) => q.id.startsWith(`lgs${year}-`))
                  const exam: ExamDefinition | undefined =
                    dbExam ??
                    (localYearQs.length > 0
                      ? {
                          id: `lgs-archive-${year}`,
                          type: 'lgs_archive',
                          title: `${year} LGS Çıkmış Sorular`,
                          description: `${year} LGS Sözel + Sayısal derleme`,
                          subjects: ['turkce', 'tarih', 'din', 'ingilizce', 'matematik', 'fen'],
                          questionCount: localYearQs.length,
                          timeLimitSeconds: Math.max(600, localYearQs.length * 100),
                          sessions: [
                            { name: 'Sözel Bölüm', subjects: ['turkce', 'tarih', 'din', 'ingilizce'], questionCount: localYearQs.filter((q) => q.id.includes('-soz-')).length, timeLimitSeconds: 4500 },
                            { name: 'Sayısal Bölüm', subjects: ['matematik', 'fen'], questionCount: localYearQs.filter((q) => q.id.includes('-say-')).length, timeLimitSeconds: 4800 },
                          ],
                          metadata: { lgsYear: year },
                          isActive: true,
                          createdAt: Date.now(),
                        }
                      : undefined)
                  const hasContent = !!exam
                  return (
                    <motion.div
                      key={year}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.07 }}
                      className={cn(
                        'rounded-2xl border p-4 transition-all',
                        hasContent
                          ? 'border-[var(--border-default)] bg-[var(--bg-surface)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)]'
                      )}
                    >
                      <div className="flex items-center gap-4">
                        <div className={cn(
                          'w-14 h-14 rounded-2xl flex flex-col items-center justify-center shrink-0',
                          hasContent ? 'bg-indigo-500/15' : 'bg-[var(--bg-subtle)]'
                        )}>
                          {hasContent ? (
                            <>
                              <FileText size={20} className="text-indigo-500" />
                              <span className="text-[10px] font-black text-indigo-600 mt-0.5">LGS</span>
                            </>
                          ) : (
                            <Archive size={20} className="text-[var(--text-faint)]" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-black text-[var(--text-primary)]">{year} LGS</p>
                          {hasContent ? (
                            <>
                              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                                {exam!.sessions?.map((s) => s.name).join(' + ')}
                              </p>
                              <p className="text-xs text-indigo-500 font-semibold mt-0.5">
                                {exam!.questionCount} soru · {Math.round(exam!.timeLimitSeconds / 60)} dk
                              </p>
                            </>
                          ) : (
                            <p className="text-xs text-[var(--text-muted)] mt-0.5">İçerik henüz yüklenmedi</p>
                          )}
                        </div>
                        <button
                          onClick={() => exam && startArchiveExam(exam)}
                          disabled={!hasContent}
                          className={cn(
                            'shrink-0 flex items-center gap-1.5 px-3 py-2 rounded-xl font-bold text-sm transition-all',
                            hasContent
                              ? 'bg-indigo-600 text-white hover:bg-indigo-700 active:scale-95'
                              : 'bg-[var(--bg-subtle)] text-[var(--text-faint)] cursor-not-allowed'
                          )}
                        >
                          <PlayCircle size={15} />
                          {hasContent ? 'Başla' : 'Yok'}
                        </button>
                      </div>
                    </motion.div>
                  )
                })}
                <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4 mt-2">
                  <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                    <span className="font-bold text-[var(--text-secondary)]">Not:</span>{' '}
                    LGS arşiv soruları gerçek sınavlardan derlenmiştir. İçerik yüklemek için{' '}
                    <button
                      onClick={() => navigate('/admin')}
                      className="text-indigo-500 font-semibold underline underline-offset-2"
                    >
                      Admin Paneli
                    </button>
                    {' '}→ İçerik Yönetimi bölümünü kullanın.
                  </p>
                </div>
              </>
            )}
          </div>
        )}

        </div>
      </div>
    )
  }

  // ─── BETWEEN SESSIONS ────────────────────────────────────────────────────────
  if (stage === 'between') {
    const finishedSession = LGS_DEFINITION.sessions[sessionIdx]
    const nextSession = LGS_DEFINITION.sessions[sessionIdx + 1]
    const nextDetail = SESSION_DETAILS[sessionIdx + 1]

    const answeredCount = questions[sessionIdx].filter(
      (q) => answers.find((a) => a.questionId === q.id)?.selectedOption
    ).length
    const totalInSession = questions[sessionIdx].length

    return (
      <div className="flex flex-col items-center justify-center py-12 px-4 min-h-screen">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: 'spring', bounce: 0.3 }}
          className="w-full max-w-sm"
        >
          {/* Success badge */}
          <div className="text-center mb-8">
            <div className="relative inline-flex mb-5">
              <div className="w-24 h-24 rounded-3xl bg-gradient-to-br from-emerald-400 to-green-500
                              flex items-center justify-center shadow-2xl shadow-emerald-500/30">
                <span className="text-5xl">✓</span>
              </div>
              <div className="absolute inset-0 rounded-3xl bg-emerald-400/20 blur-xl scale-125 -z-10" />
            </div>
            <h2
              className="text-2xl font-black text-[var(--text-primary)]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {finishedSession.name} Bitti!
            </h2>
            <p className="text-[var(--text-muted)] text-sm mt-1.5">
              {answeredCount}/{totalInSession} soruyu cevapladın
            </p>
          </div>

          {/* Resmi 15 dk mola sayacı */}
          <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] px-4 py-3.5 mb-4 flex items-center justify-between gap-3 shadow-[var(--shadow-sm)]">
            <div className="min-w-0">
              <p className="text-xs font-bold text-[var(--text-primary)]">Resmi LGS Oturum Arası</p>
              <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
                {breakTimeLeft > 0
                  ? 'Kısa bir mola verebilir veya hemen sıradaki oturuma geçebilirsin.'
                  : 'Mola süresi doldu! Sıradaki oturuma geçebilirsin.'}
              </p>
            </div>
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 font-mono font-black text-sm tabular-nums shrink-0">
              <Clock size={14} />
              {String(Math.floor(breakTimeLeft / 60)).padStart(2, '0')}:
              {String(breakTimeLeft % 60).padStart(2, '0')}
            </div>
          </div>

          {/* Next session preview */}
          {nextDetail && (
            <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] overflow-hidden mb-5 shadow-[var(--shadow-sm)]">
              <div
                className="px-4 py-3.5 flex items-center justify-between"
                style={{ background: `${nextDetail.color}12` }}
              >
                <div>
                  <p className="text-xs font-semibold text-[var(--text-faint)] mb-0.5">Sıradaki Oturum</p>
                  <p
                    className="font-black text-[var(--text-primary)] text-base"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    {nextDetail.name}
                  </p>
                </div>
                <div
                  className="flex items-center gap-1.5 text-sm font-bold px-3 py-1.5 rounded-xl"
                  style={{ color: nextDetail.color, background: `${nextDetail.color}18` }}
                >
                  <Clock size={13} />
                  {nextDetail.time}
                </div>
              </div>
              <div className="px-4 py-3 flex flex-wrap gap-2">
                {nextDetail.subjects.map((s) => (
                  <span
                    key={s.name}
                    className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)] bg-[var(--bg-subtle)] px-2.5 py-1.5 rounded-xl font-medium"
                  >
                    <span>{s.icon}</span>
                    {s.name}
                    <span
                      className="font-black text-[var(--text-primary)]"
                      style={{ fontFamily: 'var(--font-display)' }}
                    >
                      {s.count}
                    </span>
                  </span>
                ))}
              </div>
            </div>
          )}

          <button
            onClick={startNextSession}
            className="w-full py-4 rounded-2xl font-black text-base text-white
                       bg-gradient-to-r from-red-600 to-orange-500 shadow-lg shadow-orange-500/30
                       active:scale-95 transition-all hover:shadow-xl hover:shadow-orange-500/40"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {nextSession?.name}'e Geç →
          </button>
        </motion.div>
      </div>
    )
  }

  // ─── EXAM ────────────────────────────────────────────────────────────────────
  if (!currentQuestion) return null

  const currentAnswer = getAnswer(currentQuestion.id)
  const sessionName =
    activeStudentRoom && questions.length === 1
      ? activeStudentRoom.title
      : (LGS_DEFINITION.sessions[sessionIdx]?.name ?? 'Oturum')
  const sessionColor = SESSION_DETAILS[sessionIdx]?.color ?? '#6366f1'
  const answeredInSession = currentSessionQs.filter(
    (q) => answers.find((a) => a.questionId === q.id)?.selectedOption
  ).length

  return (
    <LicenseGate feature="mockExam" featureName="LGS Simülasyonu">
    <div className="fixed inset-0 bg-(--bg-base) flex flex-col" style={{ zIndex: 1030 }}>
      {/* Header */}
      <div className="flex justify-center border-b border-[var(--border-default)] shrink-0 bg-[var(--bg-surface)]">
      <div className="w-full max-w-2xl lg:max-w-3xl flex items-center gap-2 px-4 pt-safe py-2.5">
        <button
          onClick={() => {
            if (answers.some((a) => !a.isSkipped && a.selectedOption)) {
              if (!window.confirm('Deneme sınavından çıkmak istediğine emin misin? İlerleme yerel olarak saklanacak.')) return
              try {
                sessionStorage.setItem('lgs_arena_draft', JSON.stringify({ sessionIdx, currentIdx, answers, timeLeft }))
              } catch { /* ignore */ }
            }
            if (timerRef.current) clearInterval(timerRef.current)
            navigate(-1)
          }}
          aria-label="Sınavdan çık"
          className="w-8 h-8 rounded-xl flex items-center justify-center hover:bg-[var(--bg-subtle)] transition-colors shrink-0"
        >
          <X size={16} className="text-[var(--text-muted)]" />
        </button>

        <div className="flex-1 text-center">
          <p
            className="text-xs font-black"
            style={{ color: sessionColor, fontFamily: 'var(--font-display)' }}
          >
            {sessionName}
          </p>
          <p className="text-[10px] text-[var(--text-faint)] font-medium">
            {answeredInSession}/{currentSessionQs.length} cevaplandı
          </p>
        </div>

        {/* Timer */}
        <div
          className={cn(
            'flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-mono font-black text-sm shrink-0',
            isLowTime
              ? 'bg-red-100 text-red-700 animate-pulse'
              : 'bg-[var(--bg-subtle)] text-[var(--text-primary)]'
          )}
        >
          <Clock size={12} />
          {String(minutes).padStart(2, '0')}:{String(secs).padStart(2, '0')}
        </div>

        <button
          onClick={() => setScratchpadOpen(true)}
          title="Karalama Tahtası"
          className="w-8 h-8 rounded-xl flex items-center justify-center hover:bg-[var(--bg-subtle)] transition-colors shrink-0"
        >
          <PenTool size={15} className="text-[var(--text-muted)]" />
        </button>

        <button
          onClick={() => setShowAnswerSheet(true)}
          className="w-8 h-8 rounded-xl flex items-center justify-center hover:bg-[var(--bg-subtle)] transition-colors shrink-0"
        >
          <LayoutGrid size={16} className="text-[var(--text-muted)]" />
        </button>
      </div>
      </div>

      {/* Progress bar */}
      <div className="h-0.5 bg-[var(--bg-subtle)] shrink-0">
        <motion.div
          className="h-full"
          style={{ backgroundColor: sessionColor }}
          animate={{ width: `${((currentIdx + 1) / currentSessionQs.length) * 100}%` }}
          transition={{ duration: 0.3 }}
        />
      </div>

      {/* Question body */}
      <div className="flex-1 overflow-y-auto flex flex-col items-center">
        <div className="w-full max-w-2xl lg:max-w-3xl px-4 lg:px-8 pt-4 pb-28 lg:pb-20">
          {/* Question number & mark */}
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <span
                className="text-xs font-black px-3 py-1 rounded-lg text-white"
                style={{ backgroundColor: sessionColor, fontFamily: 'var(--font-display)' }}
              >
                {currentIdx + 1}
              </span>
              <span className="text-xs text-[var(--text-faint)] font-medium">/ {currentSessionQs.length}</span>
            </div>
            <button
              onClick={() => toggleMark(currentQuestion.id)}
              className={cn(
                'flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-xl transition-all active:scale-95',
                currentAnswer?.isMarked
                  ? 'bg-amber-100 text-amber-700 border border-amber-300'
                  : 'text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] border border-transparent'
              )}
            >
              <Flag size={11} />
              {currentAnswer?.isMarked ? 'İşaretlendi' : 'İşaretle'}
            </button>
          </div>

          {/* PDF page image (real LGS questions) */}
          {(() => {
            if (crop) return <QuestionFigure key={crop.url} crop={crop} alt={`Soru ${currentIdx + 1} görseli`} className="mb-4" />
            const imgUrl = getPageImageUrl(currentQuestion.id, pageMap)
            if (!imgUrl) return null
            return (
              <div className="mb-4">
                <button
                  onClick={() => setImgExpanded((v) => !v)}
                  className="w-full text-left"
                  aria-label="Sayfa görselini büyüt / küçült"
                >
                  <div
                    className={cn(
                      'rounded-2xl border-2 border-[var(--border-default)] transition-all duration-300',
                      imgExpanded ? 'overflow-visible' : 'overflow-hidden max-h-[40vh]'
                    )}
                  >
                    <img
                      src={imgUrl}
                      alt={`Soru ${currentIdx + 1} — PDF sayfası`}
                      className="w-full object-contain block"
                    />
                  </div>
                  <p className="text-[10px] text-[var(--text-faint)] text-center mt-1.5 flex items-center justify-center gap-1">
                    {imgExpanded ? '▲ Küçült' : '▼ Tam Göster'}
                    <span className="opacity-50">·</span>
                    Orijinal PDF sayfası
                  </p>
                </button>
              </div>
            )
          })()}

          {/* Question text */}
          {!imageOnly && (
            <p className="text-[var(--text-primary)] text-[15px] font-medium leading-relaxed mb-4 whitespace-pre-line">
              <MathText text={currentQuestion.content.text} />
            </p>
          )}

          {/* Options */}
          <div className={imageOnly ? 'grid grid-cols-2 gap-2' : 'space-y-2'}>
            {shownOptions(currentQuestion.options ?? [], crop).map((opt) => {
              const isSelected = currentAnswer?.selectedOption === opt.id
              return (
                <button
                  key={opt.id}
                  onClick={() => selectOption(currentQuestion.id, opt.id)}
                  className={cn(
                    'w-full flex items-center gap-3 px-4 py-3 rounded-2xl border-2 text-left transition-all active:scale-[0.99]',
                    isSelected
                      ? 'border-[var(--color-primary-500)] bg-[var(--color-primary-50)]'
                      : 'border-[var(--border-default)] hover:border-[var(--color-primary-200)] bg-[var(--bg-surface)]'
                  )}
                >
                  <div
                    className={cn(
                      'w-8 h-8 rounded-xl flex items-center justify-center text-sm font-black shrink-0 transition-colors',
                      isSelected
                        ? 'bg-[var(--color-primary-500)] text-white'
                        : 'bg-[var(--bg-subtle)] text-[var(--text-muted)]'
                    )}
                  >
                    {opt.label}
                  </div>
                  <span className="text-sm font-medium text-[var(--text-primary)] leading-snug"><MathText text={opt.text} /></span>
                </button>
              )
            })}
          </div>
        </div>
      </div>

      {/* Bottom nav */}
      <div className="fixed bottom-0 left-0 right-0 bg-[var(--bg-surface)] border-t border-[var(--border-default)] py-3 pb-safe shadow-lg flex justify-center">
        <div className="w-full max-w-2xl lg:max-w-3xl px-4 flex items-center gap-3">
          <button
            onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
            disabled={currentIdx === 0}
            className="w-10 h-10 rounded-xl border border-[var(--border-default)] flex items-center justify-center disabled:opacity-25 hover:bg-[var(--bg-subtle)] transition-colors"
          >
            <ChevronLeft size={18} className="text-[var(--text-primary)]" />
          </button>

          {/* Mini progress dots */}
          <div className="flex-1 flex items-center justify-center gap-1 overflow-hidden px-2">
            {currentSessionQs.slice(
              Math.max(0, currentIdx - 3),
              Math.min(currentSessionQs.length, currentIdx + 4)
            ).map((q, i) => {
              const absIdx = Math.max(0, currentIdx - 3) + i
              const ans = answers.find((a) => a.questionId === q.id)
              const isAns = !!ans?.selectedOption
              const isCur = absIdx === currentIdx
              return (
                <button
                  key={q.id}
                  onClick={() => setCurrentIdx(absIdx)}
                  className={cn(
                    'rounded-full transition-all',
                    isCur ? 'w-6 h-2.5' : 'w-2 h-2',
                    isCur
                      ? 'bg-[var(--color-primary-500)]'
                      : isAns
                      ? 'bg-green-400'
                      : 'bg-[var(--border-default)]'
                  )}
                />
              )
            })}
          </div>

          {currentIdx < currentSessionQs.length - 1 ? (
            <button
              onClick={() => setCurrentIdx((i) => i + 1)}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl font-bold text-sm bg-[var(--color-primary-500)] text-white hover:bg-[var(--color-primary-600)] transition-colors"
            >
              Sonraki <ChevronRight size={15} />
            </button>
          ) : (
            <button
              onClick={handleSessionEnd}
              disabled={saving}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl font-bold text-sm text-white
                         bg-gradient-to-r from-orange-500 to-red-500 shadow-md transition-all active:scale-95"
            >
              {sessionIdx < questions.length - 1 ? 'Oturumu Bitir' : 'Sınavı Bitir'}
            </button>
          )}
        </div>
      </div>

      {/* Answer sheet */}
      <AnimatePresence>
        {showAnswerSheet && (
          <AnswerSheet
            questions={currentSessionQs}
            answers={answers}
            currentIdx={currentIdx}
            sessionColor={sessionColor}
            onSelect={(idx) => { setCurrentIdx(idx); setShowAnswerSheet(false) }}
            onClose={() => setShowAnswerSheet(false)}
          />
        )}
      </AnimatePresence>
      <ScratchpadOverlay open={scratchpadOpen} onClose={() => setScratchpadOpen(false)} />
    </div>
    </LicenseGate>
  )
}

function AnswerSheet({
  questions,
  answers,
  currentIdx,
  sessionColor,
  onSelect,
  onClose,
}: {
  questions: Question[]
  answers: ExamAnswer[]
  currentIdx: number
  sessionColor: string
  onSelect: (idx: number) => void
  onClose: () => void
}) {
  const answered = questions.filter((q) => answers.find((a) => a.questionId === q.id)?.selectedOption).length
  const marked = questions.filter((q) => answers.find((a) => a.questionId === q.id)?.isMarked).length

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/60 z-50 flex items-end"
      onClick={onClose}
    >
      <motion.div
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', damping: 28, stiffness: 280 }}
        className="w-full max-h-[75vh] bg-[var(--bg-base)] rounded-t-3xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Sheet header */}
        <div className="px-4 pt-3 pb-3 border-b border-[var(--border-default)]">
          <div className="w-10 h-1 rounded-full bg-[var(--border-default)] mx-auto mb-3" />
          <div className="flex items-center justify-between">
            <div>
              <h3
                className="font-black text-[var(--text-primary)]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Cevap Kâğıdı
              </h3>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                {answered}/{questions.length} cevaplandı · {marked} işaretli
              </p>
            </div>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-xl hover:bg-[var(--bg-subtle)] flex items-center justify-center active:scale-95"
            >
              <X size={16} className="text-[var(--text-muted)]" />
            </button>
          </div>
        </div>

        <div className="p-4 overflow-y-auto grid grid-cols-5 gap-2">
          {questions.map((q, i) => {
            const ans = answers.find((a) => a.questionId === q.id)
            const isAnswered = !!ans?.selectedOption
            const isCurrent = i === currentIdx
            const isMarked = ans?.isMarked
            return (
              <button
                key={q.id}
                onClick={() => onSelect(i)}
                className={cn(
                  'h-11 rounded-xl text-sm font-black border-2 transition-all flex flex-col items-center justify-center leading-none active:scale-95',
                  isCurrent && 'text-white border-transparent scale-105 shadow-md',
                  !isCurrent && isAnswered && 'border-green-400 bg-green-50 text-green-700',
                  !isCurrent && isMarked && !isAnswered && 'border-amber-400 bg-amber-50 text-amber-700',
                  !isCurrent && !isAnswered && !isMarked && 'border-[var(--border-default)] text-[var(--text-muted)] bg-[var(--bg-surface)]'
                )}
                style={isCurrent ? { backgroundColor: sessionColor, borderColor: sessionColor } : {}}
              >
                <span>{i + 1}</span>
                {isMarked && !isCurrent && <span className="text-[8px] leading-none mt-0.5">⚑</span>}
              </button>
            )
          })}
        </div>

        {/* Legend */}
        <div className="px-4 pb-5 flex items-center gap-4 text-xs text-[var(--text-muted)]">
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded-full bg-green-400" />Cevaplandı
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded-full bg-amber-400" />İşaretli
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded-full border border-[var(--border-default)]" />Boş
          </div>
        </div>
      </motion.div>
    </motion.div>
  )
}
