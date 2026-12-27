import { useEffect, useRef, useState, useCallback } from 'react'
import { useSearchParams, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  X,
  ChevronRight,
  ChevronLeft,
  Lightbulb,
  CheckCircle2,
  XCircle,
  BookOpen,
  Heart,
  PenLine,
  Flag,
  Bookmark,
  EyeOff,
  PlayCircle,
  Sparkles,
  Volume2,
  VolumeX,
  AlignJustify,
  Headphones,
  Compass,
} from 'lucide-react'
import { Button } from '@components/ui/Button'
import { MathToolsPanel } from '@components/ui/MathToolsPanel'
import { ScratchpadOverlay } from '@components/ui/ScratchpadOverlay'
import { ReadingRulerOverlay } from '@components/ui/ReadingRulerOverlay'
import { startAmbientFocusSound, stopAmbientFocusSound } from '@utils/ambientFocusAudio'
import { speakTurkishText, stopSpeaking } from '@engines/audio/FocusAudioService'
import { MathText } from '@components/ui/MathText'
import { loadQuestionPageMap, getQuestionImageUrl, getQuestionCrop, shownOptions } from '@utils/lgsPageMap'
import { QuestionFigure } from '@components/ui/QuestionFigure'
import { submitQuestionReport, REPORT_REASON_LABELS, type QuestionReportReason } from '@engines/question/QuestionReportService'
import { useStudentStore } from '@app/stores/studentStore'
import { useQuizStore } from '@app/stores/quizStore'
import { selectTopicQuestions, selectAdaptiveQuestions } from '@engines/question/AdaptiveSelector'
import { gamificationService } from '@engines/gamification/GamificationService'
import { updateTopicMastery, recordMistake, recordCorrectReviews } from '@engines/question/MasteryService'
import { MISTAKE_CATEGORIES } from '@engines/question/MistakeClassifier'
import { diagnoseMistake, noticeAfterAnswer, noticeWhileSolving, reviewTest, rushLimit, type AnswerSignal, type Notice, type ReviewItem, type ShownNotice, type TopicStat } from '@engines/coach/supervisor'
import { studentRepository } from '@storage/supabase/SupabaseStudentRepository'
import { getSocraticHint, explainDifferently } from '@engines/ai/AICoachService'
import type { Question, MistakeType } from '@core/types'
import { checkAndAwardBadges, checkSubjectCompletionBadges } from '@engines/gamification/BadgeEngine'
import { useNotificationStore } from '@app/stores/notificationStore'
import { addFavorite, removeFavorite, isFavorite } from '@features/mistakes/FavoritesPage'
import { questionRepository } from '@storage/supabase/SupabaseQuestionRepository'
import { supabase as _supabase } from '@storage/supabase/client'
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const sb = _supabase as any
import { FullscreenLoader } from '@components/ui/FullscreenLoader'
import { cn } from '@utils/cn'
import { XP_REWARDS } from '@core/config'

export default function QuizPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const profile = useStudentStore((s) => s.profile)

  const {
    sessionId,
    questions,
    currentIndex,
    isComplete,
    startQuiz,
    answerQuestion,
    revealSolution,
    nextQuestion,
    previousQuestion,
    useHint: countHint,
    addAway,
    resetQuiz,
  } = useQuizStore()

  const answers = useQuizStore((s) => s.answers)
  const showSolution = useQuizStore((s) => s.showSolution)
  const isAnswered = useQuizStore((s) => s.isAnswered)

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [timer, setTimer] = useState(0)
  const [quizAttemptId] = useState(() => crypto.randomUUID())
  const [favoriteIds, setFavoriteIds] = useState<Set<string>>(new Set())
  const [mathPanelOpen, setMathPanelOpen] = useState(false)
  const [scratchpadOpen, setScratchpadOpen] = useState(false)
  const [readingRulerOpen, setReadingRulerOpen] = useState(false)
  const [ambientSoundOn, setAmbientSoundOn] = useState(false)
  const [speaking, setSpeaking] = useState(false)
  const [pageMap, setPageMap] = useState<Record<string, string>>({})
  const [imgExpanded, setImgExpanded] = useState(false)
  const [reportOpen, setReportOpen] = useState(false)
  const [reportedIds, setReportedIds] = useState<Set<string>>(new Set())
  const [mistakeReasons, setMistakeReasons] = useState<Record<string, MistakeType>>({})
  const [eliminatedByQ, setEliminatedByQ] = useState<Record<string, string[]>>({})
  const [flaggedIds, setFlaggedIds] = useState<Set<string>>(new Set())
  const [questionTimer, setQuestionTimer] = useState(0)
  const [aiCoachText, setAiCoachText] = useState<string | null>(null)
  const [socraticStep, setSocraticStep] = useState<1 | 2 | 3>(1)
  // Gözetmen: test başındaki konu geçmişi, daha önce yanlış yapılan sorular ve verilen uyarılar
  const [background, setBackground] = useState<Background>({ topics: {}, wrongIds: [], topicNames: {} })
  const [notice, setNotice] = useState<(Notice & { index: number }) | null>(null)
  const shownNotices = useRef<ShownNotice[]>([])
  const awayCount = useRef(0)

  const topicId = searchParams.get('topicId') ?? undefined
  const subjectCode = searchParams.get('subject') ?? undefined
  const mode = searchParams.get('mode') ?? 'adaptive'
  const questionIdsParam = searchParams.get('questionIds') ?? undefined

  const currentQuestion = questions[currentIndex]
  const questionCrop = currentQuestion ? getQuestionCrop(currentQuestion.id) : null
  const imageOnly = questionCrop !== null && !questionCrop.textOk
  const currentAnswer = answers.find((a) => a.questionId === currentQuestion?.id)

  useEffect(() => {
    loadQuestionPageMap().then(setPageMap)
  }, [])

  useEffect(() => {
    setQuestionTimer(0)
    setAiCoachText(null)
    setSocraticStep(1)
    setSpeaking(false)
    setImgExpanded(false)
    stopSpeaking()
    if (!currentQuestion) return
    const id = setInterval(() => setQuestionTimer((t) => t + 1), 1000)
    return () => {
      clearInterval(id)
      stopSpeaking()
    }
  }, [currentQuestion?.id])

  useEffect(() => {
    return () => {
      stopAmbientFocusSound()
    }
  }, [])

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (!currentQuestion) return
      const tag = (e.target as HTMLElement)?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA') return

      const key = e.key.toUpperCase()
      const optMap: Record<string, number> = { A: 0, B: 1, C: 2, D: 3, '1': 0, '2': 1, '3': 2, '4': 3 }
      if (key in optMap && !isAnswered) {
        const opt = currentQuestion.options?.[optMap[key]]
        if (opt) {
          e.preventDefault()
          handleAnswer(opt.id)
        }
        return
      }
      if (e.key === 'ArrowLeft' && currentIndex > 0) {
        e.preventDefault()
        previousQuestion()
      } else if (e.key === 'ArrowRight' && currentIndex < questions.length - 1) {
        e.preventDefault()
        nextQuestion()
      } else if (e.key === 'Enter' && isAnswered) {
        e.preventDefault()
        if (currentIndex < questions.length - 1) nextQuestion()
        else saveAndNavigate()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [currentQuestion, isAnswered, currentIndex, questions.length])

  function showNotice(found: Notice | null, answered: number) {
    if (!found) return
    shownNotices.current.push({ kind: found.kind, at: answered })
    setNotice({ ...found, index: currentIndex })
  }

  // Cevaptan sonra gidişata bakılır
  const answeredCount = answers.filter((a) => a.selectedOption !== null).length
  useEffect(() => {
    if (answeredCount) showNotice(noticeAfterAnswer(answerSignals(questions, answers), mode, shownNotices.current), answeredCount)
  }, [answeredCount])

  // Soruda uzun süre kalındı mı
  useEffect(() => {
    if (!currentQuestion || isAnswered || !questionTimer) return
    showNotice(noticeWhileSolving({ seconds: questionTimer, subjectCode: currentQuestion.subjectCode, awayCount: awayCount.current, answered: answeredCount }, mode, shownNotices.current), answeredCount)
  }, [questionTimer])

  // Ekrandan ayrılma: birkaç saniyelik geçişler sayılmaz
  const openQuestionId = isAnswered ? undefined : currentQuestion?.id
  useEffect(() => {
    if (!openQuestionId) return
    let hiddenAt = 0
    const onChange = () => {
      if (document.hidden) { hiddenAt = Date.now(); return }
      const seconds = hiddenAt ? Math.round((Date.now() - hiddenAt) / 1000) : 0
      hiddenAt = 0
      if (seconds < 5) return
      awayCount.current++
      addAway(openQuestionId, seconds)
    }
    document.addEventListener('visibilitychange', onChange)
    return () => document.removeEventListener('visibilitychange', onChange)
  }, [openQuestionId, addAway])

  /** Yanlışın tahmini nedeni: test öncesi geçmiş ve bu testte daha önce verilen cevaplarla */
  function diagnose(questionId: string) {
    const signals = answerSignals(questions, answers)
    const index = signals.findIndex((s) => s.questionId === questionId)
    const signal = signals[index]
    if (!signal) return null
    const earlier = signals.slice(0, index).filter((s) => signal.topicId && s.topicId === signal.topicId)
    const past = background.topics[signal.topicId ?? ''] ?? { total: 0, correct: 0 }
    const topic = { total: past.total + earlier.length, correct: past.correct + earlier.filter((s) => s.isCorrect).length }
    return diagnoseMistake(signal, { topic, wrongBefore: background.wrongIds.includes(questionId) })
  }

  // Load questions
  useEffect(() => {
    if (!profile) return
    loadQuestions()
    return () => resetQuiz()
  }, [profile])

  // Timer
  useEffect(() => {
    if (!sessionId || isComplete) return
    const interval = setInterval(() => setTimer((t) => t + 1), 1000)
    return () => clearInterval(interval)
  }, [sessionId, isComplete])

  // Navigate to result when complete
  useEffect(() => {
    if (isComplete && !saving) {
      saveAndNavigate()
    }
  }, [isComplete])

  async function loadQuestions() {
    if (!profile) return
    setLoading(true)
    let qs: Question[] = []

    if (questionIdsParam) {
      const ids = questionIdsParam.split(',').filter(Boolean)
      if (ids.length > 0) {
        qs = await questionRepository.getByIds(ids)
        const idOrder = new Map(ids.map((id, i) => [id, i]))
        qs.sort((a, b) => (idOrder.get(a.id) ?? 0) - (idOrder.get(b.id) ?? 0))
      }
    } else if (topicId) {
      qs = await selectTopicQuestions(profile.id, topicId, 10)
    } else if (subjectCode) {
      qs = await selectAdaptiveQuestions({
        studentId: profile.id,
        grade: profile.grade,
        subjectCode: subjectCode as Question['subjectCode'],
        count: 10,
      })
    } else {
      qs = await selectAdaptiveQuestions({
        studentId: profile.id,
        grade: profile.grade,
        count: 10,
      })
    }

    if (qs.length === 0) {
      navigate(-1)
      return
    }

    // Hangi sorular önceden favoriye eklenmiş?
    if (profile) {
      const checks = await Promise.all(qs.map((q) => isFavorite(profile.id, q.id)))
      setFavoriteIds(new Set(qs.filter((_, i) => checks[i]).map((q) => q.id)))
    }

    shownNotices.current = []
    awayCount.current = 0
    setNotice(null)
    setBackground(await loadBackground(profile.id, qs))

    const sid = crypto.randomUUID()
    startQuiz(sid, qs)
    setLoading(false)
  }

  async function handleToggleFavorite() {
    if (!profile || !currentQuestion) return
    const qId = currentQuestion.id
    if (favoriteIds.has(qId)) {
      await removeFavorite(profile.id, qId)
      setFavoriteIds((prev) => { const s = new Set(prev); s.delete(qId); return s })
    } else {
      await addFavorite(profile.id, qId)
      setFavoriteIds((prev) => new Set(prev).add(qId))
    }
  }

  const handleAnswer = useCallback(
    (option: string) => {
      if (!currentQuestion || isAnswered) return
      answerQuestion(currentQuestion.id, option)
    },
    [currentQuestion, isAnswered, answerQuestion]
  )

  async function saveAndNavigate() {
    if (!profile || !sessionId || saving) return
    setSaving(true)

    const answeredAnswers = answers.filter((a) => a.selectedOption !== null)
    const correctCount = answeredAnswers.filter((a) => a.isCorrect === true).length

    // Persist quiz session to Supabase
    const sessionAnswers = answers.map((ans) => ({
      questionId: ans.questionId,
      selectedOption: ans.selectedOption,
      isCorrect: ans.isCorrect ?? false,
      timeSpentSeconds: ans.selectedOption === null ? 0 : ans.timeSpentSeconds,
      hintLevel: ans.hintLevel,
    }))
    const mistakeType = (questionId: string) => mistakeReasons[questionId] ?? diagnose(questionId)?.type ?? 'knowledge_gap'
    try {
      await sb.from('quiz_sessions').upsert({
        id: quizAttemptId,
        student_id: profile.id,
        mode,
        subject_code: questions[0]?.subjectCode ?? null,
        topic_id: topicId ?? null,
        started_at: new Date(Date.now() - timer * 1000).toISOString(),
        completed_at: new Date().toISOString(),
        question_ids: questions.map((q) => q.id),
        answers: sessionAnswers,
        score: correctCount,
      })
    } catch (err) {
      console.error('quiz_sessions upsert failed:', err)
    }

    // Update mastery + award XP per question (best-effort)
    let totalXP = 0
    for (const q of questions) {
      const ans = answers.find((a) => a.questionId === q.id)
      if (!ans || ans.selectedOption === null) continue

      try {
        if (q.topicId) {
          await updateTopicMastery(profile.id, q.topicId, q.subjectCode, ans.isCorrect ?? false, mode === 'level_test')
        }
      } catch { /* ignore mastery errors */ }

      try {
        if (ans.isCorrect === false) {
          await recordMistake(profile.id, q.id, q.topicId ?? '', q.subjectCode, mistakeType(q.id))
        }
      } catch { /* ignore mistake record errors */ }

      try {
        await gamificationService.updateAnswerStats(
          profile.id,
          ans.isCorrect ?? false,
          q.subjectCode,
          ans.timeSpentSeconds
        )
      } catch { /* ignore stats errors */ }

      if (ans.isCorrect) {
        const xp = XP_REWARDS[`correct_${q.difficulty}` as keyof typeof XP_REWARDS] ?? XP_REWARDS.correct_easy
        totalXP += xp
      }
    }

    try {
      await recordCorrectReviews(profile.id, answeredAnswers.filter((a) => a.isCorrect).map((a) => a.questionId))
    } catch { /* ignore mistake record errors */ }

    // Award quiz completion XP (best-effort)
    let leveledUp = false
    let newLevel = 0
    try {
      totalXP += XP_REWARDS.quiz_complete
      const xpResult = await gamificationService.awardXP(profile.id, totalXP, 'quiz_complete', 'Quiz tamamlandı')
      leveledUp = xpResult.leveledUp
      newLevel = xpResult.newLevel
    } catch { /* ignore XP errors */ }

    // Konu Tekrarla (topic_review) günlük & haftalık görev ilerlemesini artır
    if (
      mode === 'adaptive' ||
      mode === 'topic' ||
      mode === 'review' ||
      mode === 'mistakes' ||
      mode === 'wrong_review' ||
      Boolean(topicId)
    ) {
      try {
        const answeredIds = new Set(answeredAnswers.map((a) => a.questionId))
        const perTopic = new Map<string, number>()
        for (const q of questions) if (q.topicId && answeredIds.has(q.id)) perTopic.set(q.topicId, (perTopic.get(q.topicId) ?? 0) + 1)
        const studied = [...perTopic].filter(([id, n]) => id === topicId || n >= 3).map(([id]) => id)
        await gamificationService.updateDailyTaskProgress(profile.id, 'topic_review', 1, studied)
        await gamificationService.updateWeeklyTaskProgress(profile.id, 'topic_review', 1)
      } catch { /* ignore task update errors */ }
    }

    // Reload student stats in store (best-effort)
    let latestStats = null
    try {
      const { setStudentData } = useStudentStore.getState()
      const { getOrCreateStats, getOrCreateDailyTask } = gamificationService
      const [stats, dailyTask, weeklyTask] = await Promise.all([
        getOrCreateStats.call(gamificationService, profile.id),
        getOrCreateDailyTask.call(gamificationService, profile.id, profile.grade),
        gamificationService.getOrCreateWeeklyTask(profile.id, profile.grade),
      ])
      latestStats = stats
      setStudentData({ stats, todayTask: dailyTask, weeklyTask })
    } catch { /* ignore store refresh errors */ }

    // Check and award badges + push notifications (best-effort)
    try {
      const { streak } = useStudentStore.getState()
      const statsForBadge = latestStats ?? useStudentStore.getState().stats
      const { addNotification } = useNotificationStore.getState()

      // Quiz complete notification
      const mins = Math.floor(timer / 60)
      const secs = timer % 60
      const timeStr = mins > 0 ? `${mins}dk ${secs}s` : `${secs}s`
      addNotification({
        type: 'quiz_complete',
        title: 'Quiz Tamamlandı!',
        body: `${correctCount}/${questions.length} doğru · ${timeStr}`,
        icon: '🎯',
      })

      // XP notification
      if (totalXP > 0) {
        addNotification({
          type: 'xp_gain',
          title: `+${totalXP} XP Kazandın`,
          body: 'Quiz tamamlama ödülü',
          icon: '⚡',
        })
      }

      // Level-up notification
      if (leveledUp) {
        addNotification({
          type: 'level_up',
          title: `Seviye ${newLevel}'e Ulaştın! 🎉`,
          body: 'Yeni seviye kilidi açıldı',
          icon: '🌟',
        })
      }

      // Badge check + notifications
      if (statsForBadge) {
        const [newBadges, subjectBadges] = await Promise.all([
          checkAndAwardBadges(profile.id, statsForBadge, streak),
          checkSubjectCompletionBadges(profile.id),
        ])
        const allNew = [...newBadges, ...subjectBadges]
        for (const badge of allNew) {
          if (badge.xpReward) {
            await gamificationService.awardXP(profile.id, badge.xpReward, 'badge', `Rozet: ${badge.name}`)
          }
          addNotification({
            type: 'badge',
            title: 'Yeni Rozet Kazanıldı!',
            body: badge.name,
            icon: badge.icon,
          })
        }
      }
    } catch { /* ignore badge/notification errors */ }

    // Pass quiz results via navigation state so result page doesn't need DB
    navigate(`/quiz/result/${quizAttemptId}`, {
      replace: true,
      state: {
        attemptId: quizAttemptId,
        correctCount,
        wrongCount: answeredAnswers.filter((a) => a.isCorrect === false).length,
        questionCount: questions.length,
        answeredCount: answeredAnswers.length,
        totalSeconds: timer,
        mode,
        topicId: topicId ?? null,
        review: mode === 'level_test' ? null : reviewTest(
          answerSignals(questions, answers).map((s): ReviewItem => ({ questionId: s.questionId, topicId: s.topicId, isCorrect: s.isCorrect, type: s.isCorrect ? undefined : mistakeType(s.questionId) })),
          background.topicNames
        ),
        answers: sessionAnswers,
        questions: questions.map((q) => ({
          id: q.id,
          text: q.content?.text ?? '',
          correctAnswer: Array.isArray(q.correctAnswer) ? q.correctAnswer[0] : q.correctAnswer,
        })),
      },
    })
  }

  if (!profile || loading) return <FullscreenLoader message="Sorular hazırlanıyor..." />

  if (!currentQuestion) return null

  const progress = ((currentIndex + 1) / questions.length) * 100
  const guess = currentAnswer?.isCorrect === false ? diagnose(currentQuestion.id) : null
  const guessLabel = guess?.sure ? MISTAKE_CATEGORIES.find((c) => c.type === guess.type)?.label : undefined

  return (
    <div className="fixed inset-0 bg-(--bg-base) flex flex-col" style={{ zIndex: 1030 }}>
      {/* Header */}
      <div className="border-b border-[var(--border-default)] px-4 pt-safe py-3 flex justify-center">
        <div className="w-full max-w-2xl lg:max-w-3xl flex items-center gap-3">
          <button
            onClick={() => {
              const answeredCount = answers.filter((a) => a.selectedOption !== null).length
              if (answeredCount > 0) {
                const ok = window.confirm('Testten çıkmak istediğine emin misin? Mevcut cevapların kaydedilecek.')
                if (!ok) return
                saveAndNavigate()
                return
              }
              resetQuiz()
              navigate(-1)
            }}
            aria-label="Testten çık"
            className="w-9 h-9 rounded-xl flex items-center justify-center hover:bg-[var(--bg-subtle)] transition-colors"
          >
            <X size={18} className="text-[var(--text-primary)]" />
          </button>

          {/* Progress bar */}
          <div className="flex-1 h-2 rounded-full bg-[var(--bg-subtle)] overflow-hidden">
            <motion.div
              className="h-full rounded-full bg-[var(--color-primary-500)]"
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.3 }}
            />
          </div>

          <div className="text-sm font-bold text-[var(--text-muted)] tabular-nums">
            {currentIndex + 1}/{questions.length}
          </div>

          {/* Timer + per-question timer */}
          <div className="hidden sm:flex items-center gap-1.5 text-[11px] font-mono px-2 py-1 rounded-lg bg-[var(--bg-subtle)] text-[var(--text-muted)] tabular-nums">
            <span>Soru:</span>
            <span className="font-bold text-[var(--text-primary)]">{questionTimer}s</span>
          </div>
          <div className="text-sm font-mono text-[var(--text-muted)] tabular-nums min-w-[3.5rem] text-right">
            {mode === 'sprint'
              ? (() => {
                  const rem = Math.max(0, 600 - timer)
                  return `⚡ ${Math.floor(rem / 60)}:${String(rem % 60).padStart(2, '0')}`
                })()
              : `${Math.floor(timer / 60)}:${String(timer % 60).padStart(2, '0')}`}
          </div>

          {/* Read aloud */}
          <button
            onClick={() => {
              if (speaking) {
                stopSpeaking()
                setSpeaking(false)
              } else if (currentQuestion?.content?.text) {
                const ok = speakTurkishText(currentQuestion.content.text)
                if (ok) setSpeaking(true)
              }
            }}
            aria-label="Soruyu sesli oku"
            title="Soruyu Sesli Oku"
            className="w-9 h-9 rounded-xl flex items-center justify-center hover:bg-(--bg-subtle) transition-colors"
          >
            {speaking ? <VolumeX size={17} className="text-indigo-500" /> : <Volume2 size={17} className="text-(--text-faint)" />}
          </button>

          {/* Scratchpad */}
          <button
            onClick={() => setScratchpadOpen(true)}
            aria-label="Karalama tahtasını aç"
            title="Karalama Tahtası"
            className="w-9 h-9 rounded-xl flex items-center justify-center hover:bg-(--bg-subtle) transition-colors"
          >
            <PenLine size={17} className="text-(--text-faint)" />
          </button>

          {/* Flag for review */}
          <button
            onClick={() =>
              setFlaggedIds((prev) => {
                const next = new Set(prev)
                if (currentQuestion) {
                  if (next.has(currentQuestion.id)) next.delete(currentQuestion.id)
                  else next.add(currentQuestion.id)
                }
                return next
              })
            }
            aria-label="Soruyu sonra dönmek için işaretle"
            title="Sonra dönmek için işaretle"
            className="w-9 h-9 rounded-xl flex items-center justify-center hover:bg-(--bg-subtle) transition-colors"
          >
            <Bookmark
              size={17}
              className={flaggedIds.has(currentQuestion?.id ?? '') ? 'text-amber-500' : 'text-(--text-faint)'}
              fill={flaggedIds.has(currentQuestion?.id ?? '') ? 'currentColor' : 'none'}
            />
          </button>

          {/* Reading Ruler toggle */}
          <button
            type="button"
            onClick={() => setReadingRulerOpen((v) => !v)}
            title="Paragraf Okuma Cetveli"
            aria-label="Paragraf Okuma Cetveli"
            className={cn(
              'w-9 h-9 rounded-xl flex items-center justify-center transition-colors',
              readingRulerOpen ? 'bg-indigo-500/15 text-indigo-500' : 'text-(--text-faint) hover:bg-(--bg-subtle)'
            )}
          >
            <AlignJustify size={17} />
          </button>

          {/* Ambient Focus Sound toggle */}
          <button
            type="button"
            onClick={() => {
              if (ambientSoundOn) {
                stopAmbientFocusSound()
                setAmbientSoundOn(false)
              } else if (startAmbientFocusSound()) {
                setAmbientSoundOn(true)
              }
            }}
            title="Odak Ortam Sesi (Yağmur / Kütüphane)"
            aria-label="Odak Ortam Sesi"
            className={cn(
              'w-9 h-9 rounded-xl flex items-center justify-center transition-colors',
              ambientSoundOn ? 'bg-cyan-500/15 text-cyan-500' : 'text-(--text-faint) hover:bg-(--bg-subtle)'
            )}
          >
            <Headphones size={17} />
          </button>

          {/* Favorite */}
          <button
            onClick={handleToggleFavorite}
            aria-label="Soruyu favorilere ekle"
            className="w-9 h-9 rounded-xl flex items-center justify-center hover:bg-(--bg-subtle) transition-colors"
          >
            <Heart
              size={18}
              className={favoriteIds.has(currentQuestion?.id ?? '') ? 'text-rose-500' : 'text-(--text-faint)'}
              fill={favoriteIds.has(currentQuestion?.id ?? '') ? 'currentColor' : 'none'}
            />
          </button>
        </div>
      </div>

      {/* Gözetmen uyarısı */}
      {notice && currentIndex - notice.index <= 1 && (
        <div role="status" className="border-b border-[var(--border-default)] bg-[var(--color-primary-500)]/10 px-4 py-2 flex justify-center">
          <div className="w-full max-w-2xl lg:max-w-3xl flex items-center gap-2.5">
            <Compass size={16} aria-hidden className="shrink-0 text-[var(--color-primary-500)]" />
            <p className="flex-1 text-[13px] leading-snug text-[var(--text-primary)]">{notice.text}</p>
            <button onClick={() => setNotice(null)} aria-label="Uyarıyı kapat" className="shrink-0 w-9 h-9 rounded-xl flex items-center justify-center text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] transition-colors">
              <X size={15} />
            </button>
          </div>
        </div>
      )}

      {/* Question area */}
      <div className="flex-1 overflow-y-auto flex flex-col items-center">
        <div className="w-full max-w-2xl lg:max-w-3xl px-4 lg:px-8 pt-6 pb-32">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentQuestion.id}
              initial={{ opacity: 0, x: 30 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -30 }}
              transition={{ duration: 0.2 }}
            >
              {/* Subject/topic badge */}
              <div className="flex items-center gap-2 mb-4">
                <span className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-[var(--bg-subtle)] text-[var(--text-muted)] uppercase tracking-wider">
                  {currentQuestion.subjectCode}
                </span>
                <span
                  className={cn(
                    'text-xs font-semibold px-2.5 py-1 rounded-lg',
                    currentQuestion.difficulty === 'easy' && 'bg-green-100 text-green-700',
                    currentQuestion.difficulty === 'medium' && 'bg-amber-100 text-amber-700',
                    currentQuestion.difficulty === 'hard' && 'bg-orange-100 text-orange-700',
                    currentQuestion.difficulty === 'very_hard' && 'bg-red-100 text-red-700',
                  )}
                >
                  {difficultyLabel(currentQuestion.difficulty)}
                </span>
                <button
                  type="button"
                  onClick={() => setReportOpen((v) => !v)}
                  className="ml-auto inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-lg border border-[var(--border-default)] text-[var(--text-muted)] hover:text-rose-500 hover:border-rose-400/40 transition-colors"
                  aria-label="Soruyu bildir"
                >
                  <Flag size={11} />
                  {reportedIds.has(currentQuestion.id) ? 'Bildirildi' : 'Soru Bildir'}
                </button>
              </div>

              {reportOpen && (
                <div className="mb-4 p-3 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-default)]">
                  <p className="text-xs font-bold text-[var(--text-primary)] mb-2">Soruda ne sorun var?</p>
                  <div className="flex flex-wrap gap-1.5">
                    {(Object.keys(REPORT_REASON_LABELS) as QuestionReportReason[]).map((reason) => (
                      <button
                        key={reason}
                        type="button"
                        onClick={() => {
                          submitQuestionReport({
                            questionId: currentQuestion.id,
                            subjectCode: currentQuestion.subjectCode,
                            topicId: currentQuestion.topicId,
                            reason,
                            reportedBy: profile?.name,
                          })
                          setReportedIds((prev) => new Set(prev).add(currentQuestion.id))
                          setReportOpen(false)
                        }}
                        className="text-[11px] font-medium px-2.5 py-1 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-default)] text-[var(--text-secondary)] hover:border-rose-400/50 hover:text-rose-500 transition-colors"
                      >
                        {REPORT_REASON_LABELS[reason]}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Question text — LGS kitapçık okuma düzeni */}
              {(() => {
                if (questionCrop) return <QuestionFigure key={questionCrop.url} crop={questionCrop} alt={`Soru ${currentIndex + 1} görseli`} className="mb-4" />
                const imgUrl = getQuestionImageUrl(
                  currentQuestion.id,
                  pageMap
                )
                if (!imgUrl) return null
                return (
                  <div className="mb-4">
                    <button
                      type="button"
                      onClick={() => setImgExpanded((v) => !v)}
                      className="w-full text-left group"
                    >
                      <div
                        className={cn(
                          'rounded-2xl border border-[var(--border-default)] bg-white shadow-sm transition-all',
                          imgExpanded ? 'overflow-visible' : 'overflow-hidden max-h-[38vh]'
                        )}
                      >
                        <img
                          src={imgUrl}
                          alt={`Soru ${currentIndex + 1} görseli`}
                          className="w-full object-contain block"
                        />
                      </div>
                      <p className="text-[10px] text-[var(--text-faint)] text-center mt-1.5 flex items-center justify-center gap-1">
                        {imgExpanded ? '▲ Küçült' : '▼ Tam Göster'}
                        <span className="opacity-50">·</span>
                        Orijinal soru şekli / PDF sayfası
                      </p>
                    </button>
                  </div>
                )
              })()}

              <div className={cn('p-5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-default)] shadow-[var(--shadow-card)] mb-6', imageOnly && !currentQuestion.learningOutcomeCode && 'hidden')}>
                {!imageOnly && (
                  <p className="text-[var(--text-primary)] text-[17px] font-medium leading-[1.75] whitespace-pre-line">
                    <MathText text={currentQuestion.content.text} />
                  </p>
                )}
                {currentQuestion.learningOutcomeCode && (
                  <p className="mt-3 text-[10px] font-bold uppercase tracking-wider text-[var(--text-faint)]">
                    Kazanım: {currentQuestion.learningOutcomeCode}
                  </p>
                )}
              </div>

              {/* Options */}
              <div className={cn('mb-6', imageOnly ? 'grid gap-3 min-[420px]:grid-cols-2' : 'space-y-3')}>
                {shownOptions(currentQuestion.options ?? [], questionCrop).map((opt) => {
                  const isSelected = currentAnswer?.selectedOption === opt.id
                  const isCorrectOpt =
                    (Array.isArray(currentQuestion.correctAnswer)
                      ? currentQuestion.correctAnswer[0]
                      : currentQuestion.correctAnswer) === opt.id
                  const isEliminated = (eliminatedByQ[currentQuestion.id] ?? []).includes(opt.id)

                  return (
                    <OptionButton
                      key={opt.id}
                      option={opt}
                      isSelected={isSelected}
                      isAnswered={isAnswered}
                      isCorrect={isCorrectOpt}
                      isEliminated={isEliminated}
                      onToggleEliminate={() => {
                        setEliminatedByQ((prev) => {
                          const list = prev[currentQuestion.id] ?? []
                          const next = list.includes(opt.id)
                            ? list.filter((x) => x !== opt.id)
                            : [...list, opt.id]
                          return { ...prev, [currentQuestion.id]: next }
                        })
                      }}
                      onSelect={() => handleAnswer(opt.id)}
                    />
                  )
                })}
              </div>

              {/* 1-tap mistake reason selector after wrong answer */}
              {isAnswered && currentAnswer?.isCorrect === false && (
                <div className="mb-4 p-3 rounded-2xl bg-[var(--bg-subtle)] border border-[var(--border-default)]">
                  <p className="text-[11px] font-bold text-[var(--text-muted)] mb-2">
                    Neden yanlış oldu? <span className="font-normal opacity-75">(isteğe bağlı, tek dokunuş)</span>
                  </p>
                  {guess && guessLabel && (
                    <p className="text-xs text-[var(--text-secondary)] leading-relaxed mb-2">
                      {guess.reason} Tahminim: <strong className="text-[var(--text-primary)]">{guessLabel}</strong>. Farklıysa doğrusunu seç.
                    </p>
                  )}
                  <div className="flex flex-wrap gap-1.5">
                    {MISTAKE_CATEGORIES.map((cat) => {
                      const active = (mistakeReasons[currentQuestion.id] ?? (guessLabel ? guess?.type : undefined)) === cat.type
                      return (
                        <button
                          key={cat.type}
                          type="button"
                          onClick={() =>
                            setMistakeReasons((prev) => ({ ...prev, [currentQuestion.id]: cat.type }))
                          }
                          className={cn(
                            'text-[11px] font-semibold px-2.5 py-1 rounded-lg border transition-all',
                            active
                              ? 'bg-[var(--color-primary-500)] text-white border-[var(--color-primary-500)]'
                              : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-default)] hover:border-[var(--color-primary-400)]'
                          )}
                        >
                          {cat.label}
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}

              {/* Hint */}
              {currentAnswer && currentAnswer.hintLevel > 0 && currentQuestion.solution?.hints && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  className="mb-4 p-3 rounded-xl bg-amber-50 border border-amber-200"
                >
                  <div className="flex items-center gap-2 mb-1">
                    <Lightbulb size={14} className="text-amber-600" />
                    <span className="text-xs font-bold text-amber-700">İpucu</span>
                  </div>
                  <p className="text-sm text-amber-800">
                    {currentQuestion.solution.hints[currentAnswer.hintLevel - 1] ?? currentQuestion.solution.hints[0]}
                  </p>
                </motion.div>
              )}

              {/* Pre-answer / Socratic Coach Hint */}
              {aiCoachText && !showSolution && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  className="mb-4 p-3 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-700/50"
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <div className="flex items-center gap-2">
                      <Lightbulb size={14} className="text-indigo-600 dark:text-indigo-300" />
                      <span className="text-xs font-bold text-indigo-700 dark:text-indigo-300">
                        Koç İpucu ({Math.max(1, socraticStep - 1)}/3)
                      </span>
                    </div>
                  </div>
                  <p className="text-sm text-indigo-900 dark:text-indigo-100">{aiCoachText}</p>
                </motion.div>
              )}

              {/* Solution */}
              <AnimatePresence>
                {showSolution && currentQuestion.solution && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="mb-4 p-4 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-default)]"
                  >
                    <div className="flex items-center gap-2 mb-3">
                      <BookOpen size={15} className="text-[var(--color-primary-500)]" />
                      <span className="text-sm font-bold text-[var(--text-primary)]">Çözüm</span>
                    </div>
                    <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                      {currentQuestion.solution.explanation}
                    </p>
                    {currentAnswer?.isCorrect === false && currentAnswer.selectedOption && currentQuestion.solution.whyIncorrect?.[currentAnswer.selectedOption] && (
                      <p className="mt-2 text-sm text-red-600 leading-relaxed">
                        ❌ {currentQuestion.solution.whyIncorrect[currentAnswer.selectedOption]}
                      </p>
                    )}
                      <div className="flex flex-wrap gap-2 mt-4 pt-3 border-t border-[var(--border-subtle)]">
                        <button
                          type="button"
                          onClick={() => {
                            const res = getSocraticHint(currentQuestion, socraticStep)
                            setAiCoachText(res.text)
                            setSocraticStep((s) => (s < 3 ? ((s + 1) as 1 | 2 | 3) : 3))
                          }}
                          className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-xl bg-amber-500/12 text-amber-500 hover:bg-amber-500/20 transition-colors"
                        >
                          <Lightbulb size={13} />
                          Sokratik İpucu ({socraticStep}/3)
                        </button>
                        <button
                          type="button"
                          onClick={() => setAiCoachText(explainDifferently(currentQuestion).text)}
                          className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-xl bg-purple-500/12 text-purple-400 hover:bg-purple-500/20 transition-colors"
                        >
                          <Sparkles size={13} />
                          Farklı Anlat
                        </button>
                        {currentQuestion.topicId && <>
                        <button
                          type="button"
                          onClick={() => navigate(`/quiz/topic?topicId=${currentQuestion.topicId}`)}
                          className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-xl bg-[var(--color-primary-500)]/12 text-[var(--color-primary-400)] hover:bg-[var(--color-primary-500)]/20 transition-colors"
                        >
                          <Sparkles size={13} />
                          Benzer Soru Çöz
                        </button>
                        <button
                          type="button"
                          onClick={() => navigate(`/topic/${currentQuestion.topicId}?t=0`)}
                          className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-xl bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-muted)] transition-colors"
                        >
                          <PlayCircle size={13} />
                          Videoyu Aç
                        </button>
                        </>}
                      </div>
                    {aiCoachText && (
                      <div className="mt-3 p-3 rounded-xl bg-purple-500/[0.08] border border-purple-500/25 text-xs text-[var(--text-primary)] whitespace-pre-line">
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <span className="inline-block text-[10px] font-black uppercase tracking-wider text-purple-400">
                            AI Koç · Adım {socraticStep}/3
                          </span>
                          <div className="flex gap-1">
                            {[1, 2, 3].map((step) => (
                              <span
                                key={step}
                                className={cn(
                                  'h-1.5 w-5 rounded-full transition-colors',
                                  step <= socraticStep ? 'bg-purple-500' : 'bg-purple-500/20'
                                )}
                              />
                            ))}
                          </div>
                        </div>
                        <p>{aiCoachText}</p>
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* Math tools panel */}
      <MathToolsPanel open={mathPanelOpen} onClose={() => setMathPanelOpen(false)} />
      <ScratchpadOverlay open={scratchpadOpen} onClose={() => setScratchpadOpen(false)} />
      <ReadingRulerOverlay active={readingRulerOpen} />

      {/* Bottom action bar */}
      <div className="fixed bottom-0 left-0 right-0 bg-[var(--bg-base)] border-t border-[var(--border-default)] px-4 py-3 pb-safe flex justify-center">
        <div className="w-full max-w-2xl lg:max-w-3xl flex items-center gap-3">
          {/* Previous */}
          <button
            onClick={previousQuestion}
            disabled={currentIndex === 0}
            aria-label="Önceki soru"
            className="w-10 h-10 rounded-xl flex items-center justify-center border border-[var(--border-default)] disabled:opacity-30 hover:bg-[var(--bg-subtle)] transition-colors"
          >
            <ChevronLeft size={18} className="text-[var(--text-primary)]" />
          </button>

          {/* Hint button */}
          {!isAnswered && (
            currentQuestion.solution?.hints ? (
              <button
                onClick={() => countHint(currentQuestion.id)}
                className="flex items-center gap-1.5 px-3 h-10 rounded-xl border border-[var(--border-default)] text-sm font-medium text-amber-600 hover:bg-amber-50 transition-colors"
              >
                <Lightbulb size={14} />
                İpucu
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  // Cevaptan önce çözüm metni gösterilmez
                  const res = getSocraticHint({ ...currentQuestion, solution: undefined }, socraticStep)
                  countHint(currentQuestion.id)
                  setAiCoachText(res.text)
                  setSocraticStep((s) => (s < 3 ? ((s + 1) as 1 | 2 | 3) : 3))
                }}
                className="flex items-center gap-1.5 px-3 h-10 rounded-xl border border-[var(--border-default)] text-sm font-medium text-indigo-600 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 transition-colors"
              >
                <Lightbulb size={14} />
                {aiCoachText ? 'Sonraki İpucu' : 'Koç İpucu'}
              </button>
            )
          )}

          {/* Solution button */}
          {isAnswered && !showSolution && currentQuestion.solution?.explanation && (
            <Button variant="ghost" size="sm" leftIcon={<BookOpen size={14} />} onClick={revealSolution}>
              Çözüm
            </Button>
          )}

          {/* Math tools button — only for matematik */}
          {(currentQuestion.subjectCode === 'matematik' || subjectCode === 'matematik') && (
            <button
              onClick={() => setMathPanelOpen((v) => !v)}
              title="Çizim & Hesap"
              className="flex items-center gap-1.5 px-3 h-10 rounded-xl text-sm font-bold transition-all"
              style={
                mathPanelOpen
                  ? {
                      background: 'linear-gradient(135deg,#6366f1,#8b5cf6)',
                      color: '#fff',
                      boxShadow: '0 2px 12px rgba(99,102,241,0.45)',
                    }
                  : {
                      background: 'rgba(99,102,241,0.10)',
                      color: '#6366f1',
                      border: '1.5px solid rgba(99,102,241,0.30)',
                    }
              }
            >
              <PenLine size={15} />
              <span className="hidden sm:inline">Araçlar</span>
            </button>
          )}

          <div className="flex-1" />

          {/* Next / Finish */}
          <Button
            disabled={!isAnswered}
            onClick={nextQuestion}
            rightIcon={currentIndex < questions.length - 1 ? <ChevronRight size={16} /> : undefined}
            loading={saving}
          >
            {currentIndex < questions.length - 1 ? 'Sonraki' : 'Bitir'}
          </Button>
        </div>
      </div>
    </div>
  )
}

interface Background { topics: Record<string, TopicStat>; wrongIds: string[]; topicNames: Record<string, string> }

/** Gözetmenin ihtiyaç duyduğu geçmiş. Alınamazsa test yine açılır, teşhis yalnızca testteki cevaplara dayanır. */
async function loadBackground(studentId: string, questions: Question[]): Promise<Background> {
  const empty: Background = { topics: {}, wrongIds: [], topicNames: {} }
  const topicIds = [...new Set(questions.flatMap((q) => (q.topicId ? [q.topicId] : [])))]
  const load = Promise.all([
    studentRepository.getAllTopicMastery(studentId),
    sb.from('mistake_records').select('question_id').eq('student_id', studentId).in('question_id', questions.map((q) => q.id)),
    sb.from('topics').select('id, name').in('id', topicIds),
  ]).then(([masteries, wrong, names]): Background => ({
    topics: Object.fromEntries(masteries.map((m) => [m.topicId, { total: m.totalAttempts, correct: m.correctAttempts }])),
    wrongIds: ((wrong.data ?? []) as Array<{ question_id: string }>).map((r) => r.question_id),
    topicNames: Object.fromEntries(((names.data ?? []) as Array<{ id: string; name: string }>).map((t) => [t.id, t.name])),
  })).catch(() => empty)
  // Yavaş bağlantıda testin açılması bekletilmez
  return Promise.race([load, new Promise<Background>((resolve) => setTimeout(() => resolve(empty), 4000))])
}

/** Cevaplanan sorular, çözülme sırasıyla */
function answerSignals(questions: Question[], answers: ReturnType<typeof useQuizStore.getState>['answers']): AnswerSignal[] {
  return questions.flatMap((q) => {
    const a = answers.find((x) => x.questionId === q.id)
    if (!a || a.selectedOption === null) return []
    return [{
      questionId: q.id, topicId: q.topicId, subjectCode: q.subjectCode, isCorrect: a.isCorrect === true,
      seconds: Math.max(1, a.timeSpentSeconds - a.awaySeconds), awaySeconds: a.awaySeconds, hinted: a.hintLevel > 0, rushLimit: rushLimit(q),
    }]
  })
}

function OptionButton({
  option,
  isSelected,
  isAnswered,
  isCorrect,
  isEliminated,
  onToggleEliminate,
  onSelect,
}: {
  option: { id: string; label: string; text: string }
  isSelected: boolean
  isAnswered: boolean
  isCorrect: boolean
  isEliminated?: boolean
  onToggleEliminate?: () => void
  onSelect: () => void
}) {
  const showResult = isAnswered

  let stateClass = 'border-[var(--border-default)] hover:border-[var(--color-primary-300)] hover:bg-[var(--color-primary-50)]'
  if (showResult && isCorrect) {
    stateClass = 'border-green-400 bg-green-50'
  } else if (showResult && isSelected && !isCorrect) {
    stateClass = 'border-red-400 bg-red-50'
  } else if (isSelected) {
    stateClass = 'border-[var(--color-primary-500)] bg-[var(--color-primary-50)]'
  }

  return (
    <div className="flex items-center gap-2">
      <motion.button
        whileTap={{ scale: 0.985 }}
        onClick={onSelect}
        disabled={isAnswered}
        className={cn(
          'flex-1 flex items-center gap-3 px-4 py-3.5 rounded-2xl border-2 text-left transition-all duration-150',
          stateClass,
          isEliminated && !isAnswered && 'opacity-45'
        )}
      >
        <div
          className={cn(
            'w-8 h-8 rounded-xl flex items-center justify-center text-sm font-bold shrink-0 transition-colors',
            !showResult && !isSelected && 'bg-[var(--bg-subtle)] text-[var(--text-muted)]',
            !showResult && isSelected && 'bg-[var(--color-primary-500)] text-white',
            showResult && isCorrect && 'bg-green-500 text-white',
            showResult && isSelected && !isCorrect && 'bg-red-500 text-white',
            showResult && !isSelected && !isCorrect && 'bg-[var(--bg-subtle)] text-[var(--text-faint)]',
          )}
        >
          {showResult && isCorrect ? (
            <CheckCircle2 size={16} />
          ) : showResult && isSelected && !isCorrect ? (
            <XCircle size={16} />
          ) : (
            option.label
          )}
        </div>
        <span
          className={cn(
            'text-sm font-medium flex-1',
            showResult && isCorrect && 'text-green-700',
            showResult && isSelected && !isCorrect && 'text-red-700',
            !showResult && 'text-[var(--text-primary)]',
            showResult && !isSelected && !isCorrect && 'text-[var(--text-faint)]',
            isEliminated && !isAnswered && 'line-through',
          )}
        >
          <MathText text={option.text} />
        </span>
      </motion.button>
      {!isAnswered && onToggleEliminate && (
        <button
          type="button"
          onClick={onToggleEliminate}
          aria-label={`${option.label} şıkkını ele`}
          title={`${option.label} şıkkını ele`}
          className={cn(
            'w-9 h-9 rounded-xl flex items-center justify-center border transition-colors shrink-0',
            isEliminated
              ? 'border-[var(--color-primary-400)] bg-[var(--color-primary-500)]/12 text-[var(--color-primary-400)]'
              : 'border-[var(--border-default)] text-[var(--text-faint)] hover:text-[var(--text-muted)]'
          )}
        >
          <EyeOff size={15} />
        </button>
      )}
    </div>
  )
}

function difficultyLabel(d: Question['difficulty']): string {
  const map: Record<string, string> = {
    easy: 'Kolay',
    medium: 'Orta',
    hard: 'Zor',
    very_hard: 'Çok Zor',
  }
  return map[d] ?? d
}
