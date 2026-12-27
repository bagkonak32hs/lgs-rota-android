import { useEffect, useState } from 'react'
import { useParams, useNavigate, useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Home, RotateCcw, TrendingUp, CheckCircle2, XCircle, Minus, Clock, Printer, CalendarPlus, Trophy } from 'lucide-react'
import { Button } from '@components/ui/Button'
import { LGS_RULES } from '@core/config/examRules'
import { estimateLGSScore, compareWithTargetSchool } from '@engines/exam/LGSScoreEstimator'
import { rehearsalWeekFromExamId, fetchRehearsalRanking, type RehearsalRankingStats } from '@engines/exam/WeeklyRehearsalService'
import { fetchRoomLeaderboard, publishRoomResult, type RoomLeaderboardEntry } from '@engines/exam/StudentRoomService'
import { saveStudyPlan, type StudyPlanDay } from '@engines/study/StudyPlanService'
import { useStudentStore } from '@app/stores/studentStore'
import { HighSchoolCompass } from '@components/ui/HighSchoolCompass'
import { Card } from '@components/ui/Card'
import { ProgressRing } from '@components/ui/ProgressRing'
import { supabase } from '@storage/supabase/client'
import type { ExamResult, ExamDefinition, SubjectResult } from '@core/types'
import { FullscreenLoader } from '@components/ui/FullscreenLoader'
import { cn } from '@utils/cn'
import { isNativeAndroid } from '@platform/index'
import { CoachReview } from '@features/quiz/CoachReview'
import type { TestReview } from '@engines/coach/supervisor'

const SUBJECT_LABELS: Record<string, string> = {
  turkce: 'Türkçe',
  tarih: 'T.C. İnkılap Tarihi',
  din: 'Din Kültürü',
  ingilizce: 'İngilizce',
  matematik: 'Matematik',
  fen: 'Fen Bilimleri',
  sosyal: 'Sosyal Bilgiler',
  diger: 'Diğer',
}

const SUBJECT_COLORS: Record<string, string> = {
  turkce: '#6366f1',
  tarih: '#f59e0b',
  din: '#10b981',
  ingilizce: '#3b82f6',
  matematik: '#ef4444',
  fen: '#8b5cf6',
  sosyal: '#ec4899',
  diger: '#94a3b8',
}

export default function ExamResultPage() {
  const { attemptId } = useParams<{ attemptId: string }>()
  const navigate = useNavigate()
  const profile = useStudentStore((s) => s.profile)
  const review = (useLocation().state as { review?: TestReview | null } | null)?.review
  const [result, setResult] = useState<ExamResult | null>(null)
  const [definition, setDefinition] = useState<ExamDefinition | null>(null)
  const [loading, setLoading] = useState(true)
  const [remedialSaved, setRemedialSaved] = useState(false)
  const [rehearsalStats, setRehearsalStats] = useState<RehearsalRankingStats | null>(null)
  const [roomLeaderboard, setRoomLeaderboard] = useState<RoomLeaderboardEntry[]>([])

  useEffect(() => {
    if (!attemptId) return
    loadResult()
  }, [attemptId])

  async function loadResult() {
    if (!attemptId) return
    const { data: resRow } = await supabase
      .from('exam_results').select('*').eq('attempt_id', attemptId).single()
    if (!resRow) {
      navigate('/home', { replace: true })
      return
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const r = resRow as any
    const timeTotal = (r.time_spent_seconds as number) ?? 0
    const totalQ    = (r.total_questions as number) ?? 0
    const corr      = (r.correct as number) ?? 0
    const res: ExamResult = {
      id:               r.id as string,
      attemptId:        r.attempt_id as string,
      studentId:        r.student_id as string,
      examDefinitionId: r.exam_definition_id as string,
      completedAt:      Date.now(),
      correct:          corr,
      wrong:            (r.wrong as number) ?? 0,
      empty:            (r.empty as number) ?? 0,
      totalQuestions:   totalQ,
      netScore:         (r.net_score as number) ?? 0,
      rawScore:         corr,
      subjectResults:   (r.subject_results as SubjectResult[]) ?? [],
      topicResults:     [],
      timeAnalysis: {
        totalSeconds: timeTotal,
        averagePerQuestion: totalQ > 0 ? Math.round(timeTotal / totalQ) : 0,
        fastestQuestion: 0,
        slowestQuestion: 0,
        bySubject: {},
      },
      mistakeAnalysis: {
        byType: {} as Record<string, number>,
        bySubject: {},
        byDifficulty: {} as Record<string, number>,
      },
    }
    const { data: defRow } = await supabase
      .from('exam_definitions').select('*').eq('id', res.examDefinitionId).single()
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const d = defRow as any
    const def: ExamDefinition | null = d ? {
      id: d.id, type: d.type, title: d.title, description: d.description,
      subjects: d.subjects, questionCount: d.question_count,
      timeLimitSeconds: d.time_limit_seconds,
      sessions: d.sessions as ExamDefinition['sessions'],
      metadata: d.metadata, isActive: d.is_active, createdAt: Date.now(),
    } as unknown as ExamDefinition : null
    setResult(res)
    setDefinition(def)
    const isRoom = Boolean((def?.metadata as Record<string, unknown> | undefined)?.isStudentRoom)
    if (rehearsalWeekFromExamId(res.examDefinitionId) || isRoom) {
      const stats = await fetchRehearsalRanking(res.examDefinitionId, res.netScore)
      if (isRoom) {
        const acc = totalQ > 0 ? Math.round((corr / totalQ) * 100) : 0
        await publishRoomResult({
          attemptId: res.attemptId,
          roomId: res.examDefinitionId,
          studentId: res.studentId,
          displayName: profile?.name || 'Öğrenci',
          netScore: res.netScore,
          correct: res.correct,
          wrong: res.wrong,
          empty: res.empty,
          accuracyPercent: acc,
        })
        const lb = await fetchRoomLeaderboard(res.examDefinitionId)
        setRoomLeaderboard(lb)
        if (lb.length > 0) {
          const nets = lb.map((e) => e.netScore)
          const myEntry = lb.find((e) => e.studentId === res.studentId)
          setRehearsalStats({
            totalParticipants: lb.length,
            rank: myEntry?.rank ?? (nets.filter((n) => n > res.netScore).length + 1),
            avgNet: Math.round((nets.reduce((s, n) => s + n, 0) / lb.length) * 100) / 100,
            topNet: Math.round((nets[0] ?? res.netScore) * 100) / 100,
            subjectAverages: stats?.subjectAverages ?? {},
          })
        } else {
          setRehearsalStats(stats)
        }
      } else {
        setRehearsalStats(stats)
      }
    }
    setLoading(false)
  }

  async function printCard() {
    if (!isNativeAndroid()) { window.print(); return }
    if (!result) return
    // WebView yazdıramaz; karne okul raporlarındaki gibi dosya olarak paylaşılır
    const { printReport } = await import('@features/school/report')
    const row = (label: string, r: { correct: number; wrong: number; empty: number }, net: number) => [label, String(r.correct), String(r.wrong), String(r.empty), net.toFixed(2)]
    printReport({
      title: definition?.title ?? 'Sınav Sonucu',
      subtitle: `${profile?.name ?? ''} · Tahmini LGS puanı ${estimateLGSScore(result.subjectResults).estimatedScore.toFixed(1)}`,
      tables: [{
        heading: 'Ders bazlı sonuçlar',
        rows: [
          ['Ders', 'Doğru', 'Yanlış', 'Boş', 'Net'],
          ...result.subjectResults.map((s) => row(SUBJECT_LABELS[s.subjectCode] ?? s.subjectCode, s, s.net)),
          row('Toplam', result, result.netScore),
        ],
      }],
    })
  }

  if (loading) return <FullscreenLoader message="Sonuçlar hesaplanıyor..." />
  if (!result) return null

  const accuracy = result.totalQuestions > 0
    ? Math.round((result.correct / result.totalQuestions) * 100)
    : 0

  const hasSessions = (definition?.sessions?.length ?? 0) > 0
  const lgsEstimate = estimateLGSScore(result.subjectResults ?? [])
  const targetComparison = compareWithTargetSchool(lgsEstimate.estimatedScore, profile?.targetSchool)

  return (
    <div>
      <div className="max-w-xl mx-auto px-4 pt-8 pb-24">

        {/* Hero */}
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: 'spring', bounce: 0.3 }}
          className="flex flex-col items-center text-center mb-6"
        >
          <ProgressRing
            value={accuracy}
            size={120}
            strokeWidth={10}
            color={accuracy >= 70 ? '#22c55e' : accuracy >= 50 ? '#f59e0b' : '#ef4444'}
            label={`${accuracy}%`}
            sublabel="Doğruluk"
          />
          <h1 className="text-2xl font-black text-[var(--text-primary)] mt-4">
            {definition?.title ?? 'Sınav Sonucu'}
          </h1>
          <div className="flex items-center gap-2 mt-2">
            <span className="text-4xl font-black text-[var(--color-primary-600)]">
              {result.netScore.toFixed(2)}
            </span>
            <span className="text-[var(--text-muted)] text-sm font-semibold">NET</span>
          </div>
        </motion.div>

        {/* D/Y/B Overview */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="grid grid-cols-3 gap-3 mb-6"
        >
          <StatCard
            label="Doğru"
            value={result.correct}
            icon={<CheckCircle2 size={18} />}
            colorClass="text-green-600"
            bgClass="bg-green-50"
          />
          <StatCard
            label="Yanlış"
            value={result.wrong}
            icon={<XCircle size={18} />}
            colorClass="text-red-600"
            bgClass="bg-red-50"
          />
          <StatCard
            label="Boş"
            value={result.empty}
            icon={<Minus size={18} />}
            colorClass="text-[var(--text-muted)]"
            bgClass="bg-[var(--bg-subtle)]"
          />
        </motion.div>

        {review && <CoachReview review={review} />}

        {/* Session + Subject breakdown */}
        {result.subjectResults.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="mb-6"
          >
            <h2 className="text-sm font-bold text-[var(--text-muted)] uppercase tracking-widest mb-3 flex items-center gap-2">
              <TrendingUp size={13} />
              Ders Bazlı Sonuçlar
            </h2>

            {hasSessions
              ? definition!.sessions!.map((session, si) => {
                  const sessionSubjectCodes = session.subjects
                  const sessionResults = result.subjectResults.filter((sr) =>
                    sessionSubjectCodes.includes(sr.subjectCode)
                  )
                  const sessionNet = sessionResults.reduce((acc, sr) => acc + sr.net, 0)
                  const sessionCorrect = sessionResults.reduce((acc, sr) => acc + sr.correct, 0)
                  const sessionWrong = sessionResults.reduce((acc, sr) => acc + sr.wrong, 0)
                  const sessionTotal = sessionResults.reduce((acc, sr) => acc + sr.total, 0)

                  return (
                    <div key={si} className="mb-4">
                      {/* Session header */}
                      <div className="flex items-center justify-between px-1 mb-2">
                        <span className="text-sm font-bold text-[var(--text-primary)]">
                          {session.name}
                        </span>
                        <div className="flex items-center gap-3 text-xs font-semibold text-[var(--text-muted)]">
                          <span className="text-green-600">{sessionCorrect}D</span>
                          <span className="text-red-500">{sessionWrong}Y</span>
                          <span className="text-[var(--color-primary-600)] font-black">
                            Net {sessionNet.toFixed(2)}
                          </span>
                          <span className="text-[var(--text-faint)]">/ {sessionTotal}</span>
                        </div>
                      </div>
                      <div className="space-y-2">
                        {sessionResults.map((sr) => (
                          <SubjectRow key={sr.subjectCode} sr={sr} />
                        ))}
                      </div>
                    </div>
                  )
                })
              : (
                <div className="space-y-2">
                  {result.subjectResults.map((sr) => (
                    <SubjectRow key={sr.subjectCode} sr={sr} />
                  ))}
                </div>
              )}
            {roomLeaderboard.length > 0 && (
              <div className="mt-3 pt-3 border-t border-[var(--border-subtle)] space-y-1.5">
                <p className="text-[11px] font-bold text-[var(--text-muted)]">
                  Katılımcı Sıralaması
                </p>
                {roomLeaderboard.map((row) => (
                  <div
                    key={`${row.studentId}-${row.rank}`}
                    className={`flex items-center justify-between text-xs px-2.5 py-1.5 rounded-lg ${
                      row.studentId === result.studentId
                        ? 'bg-indigo-500/10 font-bold'
                        : 'bg-[var(--bg-subtle)]'
                    }`}
                  >
                    <span>
                      {row.rank}. {row.displayName} {row.studentId === result.studentId && '(Sen)'}
                    </span>
                    <span className="tabular-nums font-bold">
                      {row.netScore.toFixed(2)} net ({row.correct}D / {row.wrong}Y)
                    </span>
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        )}

        {/* LGS Puan & Yüzdelik Dilim Tahmini + Hedef Lise */}
        {result.subjectResults.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.28 }}
            className="mb-4 p-4 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-default)] shadow-[var(--shadow-card)]"
          >
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-faint)]">
                  Tahmini LGS Puanı
                </p>
                <p
                  className="text-3xl font-black text-[var(--color-primary-500)] tabular-nums mt-0.5"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {lgsEstimate.estimatedScore.toFixed(1)}
                </p>
              </div>
              <div className="text-right">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-faint)]">
                  Tahmini Yüzdelik
                </p>
                <p className="text-xl font-black text-[var(--text-primary)] tabular-nums mt-0.5">
                  %{lgsEstimate.estimatedPercentile}
                </p>
              </div>
            </div>
            {targetComparison && (
              <div className="mt-3 pt-3 border-t border-[var(--border-subtle)] text-xs">
                <p className="font-semibold text-[var(--text-primary)]">
                  Hedef: {targetComparison.school.name} ({targetComparison.school.baseScore} puan)
                </p>
                <p className={targetComparison.reached ? 'text-emerald-500 font-bold mt-0.5' : 'text-amber-500 font-bold mt-0.5'}>
                  {targetComparison.reached
                    ? 'Hedef puanı yakaladın!'
                    : `Hedefe yaklaşık ${targetComparison.approxNetGap} net (${targetComparison.scoreDiff.toFixed(1)} puan) uzaktasın.`}
                </p>
                <p className="text-[10px] text-[var(--text-faint)] mt-1">
                  Kaynak: {targetComparison.school.source}
                </p>
              </div>
            )}
            <p className="text-[10px] text-[var(--text-faint)] mt-2">{lgsEstimate.disclaimer}</p>
            {roomLeaderboard.length > 0 && (
              <div className="mt-3 pt-3 border-t border-[var(--border-subtle)] space-y-1.5">
                <p className="text-[11px] font-bold text-[var(--text-muted)]">
                  Katılımcı Sıralaması
                </p>
                {roomLeaderboard.map((row) => (
                  <div
                    key={`${row.studentId}-${row.rank}`}
                    className={`flex items-center justify-between text-xs px-2.5 py-1.5 rounded-lg ${
                      row.studentId === result.studentId
                        ? 'bg-indigo-500/10 font-bold'
                        : 'bg-[var(--bg-subtle)]'
                    }`}
                  >
                    <span>
                      {row.rank}. {row.displayName} {row.studentId === result.studentId && '(Sen)'}
                    </span>
                    <span className="tabular-nums font-bold">
                      {row.netScore.toFixed(2)} net ({row.correct}D / {row.wrong}Y)
                    </span>
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        )}

        {/* Türkiye Geneli Canlı Prova Sıralaması & Ders Ortalamaları */}
        {rehearsalStats && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.27 }}
            className="mb-4 p-4 rounded-2xl bg-[var(--bg-surface)] border border-indigo-500/30 shadow-[var(--shadow-card)]"
          >
            <div className="flex items-center justify-between gap-3 mb-3">
              <div className="flex items-center gap-2">
                <Trophy size={15} className="text-amber-500" />
                <p className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                  {Boolean((definition?.metadata as Record<string, unknown> | undefined)?.isStudentRoom)
                    ? 'Deneme Odası Sıralaması'
                    : 'Türkiye Geneli Pazar Provası Sıralaması'}
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 text-xs font-black tabular-nums">
                {rehearsalStats.totalParticipants} katılımcı içinde {rehearsalStats.rank}. sıra
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 mb-3 text-center">
              <div className="rounded-xl bg-[var(--bg-subtle)] p-2">
                <p className="text-sm font-black text-indigo-600 dark:text-indigo-400 tabular-nums">
                  {result.netScore.toFixed(2)}
                </p>
                <p className="text-[10px] text-[var(--text-faint)]">Senin Netin</p>
              </div>
              <div className="rounded-xl bg-[var(--bg-subtle)] p-2">
                <p className="text-sm font-black text-[var(--text-primary)] tabular-nums">
                  {rehearsalStats.avgNet.toFixed(2)}
                </p>
                <p className="text-[10px] text-[var(--text-faint)]">Oturum Ort.</p>
              </div>
              <div className="rounded-xl bg-[var(--bg-subtle)] p-2">
                <p className="text-sm font-black text-emerald-600 dark:text-emerald-400 tabular-nums">
                  {rehearsalStats.topNet.toFixed(2)}
                </p>
                <p className="text-[10px] text-[var(--text-faint)]">En Yüksek Net</p>
              </div>
            </div>

            {result.subjectResults.length > 0 && (
              <div className="space-y-1.5 pt-2 border-t border-[var(--border-subtle)]">
                <p className="text-[11px] font-bold text-[var(--text-muted)]">
                  Ders Bazlı Türkiye Prova Ortalamaları
                </p>
                {result.subjectResults.map((sr) => {
                  const trAvg = rehearsalStats.subjectAverages[sr.subjectCode] ?? 0
                  return (
                    <div key={sr.subjectCode} className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[var(--text-primary)]">
                        {SUBJECT_LABELS[sr.subjectCode] ?? sr.subjectCode}
                      </span>
                      <span className="tabular-nums text-[var(--text-muted)]">
                        Senin Netin: <strong className="text-[var(--text-primary)]">{sr.net.toFixed(2)}</strong>
                        {' · '}TR Ort: <strong>{trAvg.toFixed(2)}</strong>
                      </span>
                    </div>
                  )
                })}
              </div>
            )}

            {rehearsalStats.totalParticipants < 10 && !Boolean((definition?.metadata as Record<string, unknown> | undefined)?.isStudentRoom) && (
              <p className="text-[10px] text-amber-600 dark:text-amber-400 mt-2.5">
                İlk haftalarda katılım sayısı ({rehearsalStats.totalParticipants}) henüz düşük olduğundan aşağıdaki MEB tahmini yüzdelik dilimini de referans alabilirsin.
              </p>
            )}
            {roomLeaderboard.length > 0 && (
              <div className="mt-3 pt-3 border-t border-[var(--border-subtle)] space-y-1.5">
                <p className="text-[11px] font-bold text-[var(--text-muted)]">
                  Katılımcı Sıralaması
                </p>
                {roomLeaderboard.map((row) => (
                  <div
                    key={`${row.studentId}-${row.rank}`}
                    className={`flex items-center justify-between text-xs px-2.5 py-1.5 rounded-lg ${
                      row.studentId === result.studentId
                        ? 'bg-indigo-500/10 font-bold'
                        : 'bg-[var(--bg-subtle)]'
                    }`}
                  >
                    <span>
                      {row.rank}. {row.displayName} {row.studentId === result.studentId && '(Sen)'}
                    </span>
                    <span className="tabular-nums font-bold">
                      {row.netScore.toFixed(2)} net ({row.correct}D / {row.wrong}Y)
                    </span>
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        )}

        {/* 1. Lise Pusulası */}
        {result.subjectResults.length > 0 && (
          <HighSchoolCompass initialResults={result.subjectResults} />
        )}

        {/* Süre ve Strateji Analizi */}
        {(() => {
          const totalSecs = result.timeAnalysis?.totalSeconds ?? 0
          const avgSecs = result.timeAnalysis?.averagePerQuestion ?? 0
          const totalMins = Math.floor(totalSecs / 60)
          const remSecs = totalSecs % 60
          const penaltyLoss = result.wrong / 3
          const blankCount = Math.max(0, result.totalQuestions - result.correct - result.wrong)
          const advice =
            result.wrong > 6
              ? `${result.wrong} yanlış cevap yaklaşık ${penaltyLoss.toFixed(2)} net kaybettirdi. Emin olmadığın soruları boş bırakmak netini artırır.`
              : blankCount > 10
                ? `${blankCount} boş soru bıraktın. Turlama tekniği ile kolay soruları önce çözerek hız kazanabilirsin.`
                : 'Yanlış kontrolün ve zaman yönetimin dengeli görünüyor. Aynı stratejiyle devam et!'

          return (
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.29 }}
              className="mb-4 p-4 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-default)] shadow-[var(--shadow-card)]"
            >
              <div className="flex items-center gap-2 mb-2.5">
                <Clock size={14} className="text-[var(--color-primary-500)]" />
                <p className="text-xs font-bold uppercase tracking-wider text-[var(--text-faint)]">
                  Süre ve Strateji Analizi
                </p>
              </div>
              <div className="grid grid-cols-3 gap-2 mb-2.5 text-center">
                <div className="rounded-xl bg-[var(--bg-subtle)] p-2">
                  <p className="text-sm font-black text-[var(--text-primary)] tabular-nums">
                    {totalSecs > 0 ? `${totalMins}dk ${remSecs}sn` : '—'}
                  </p>
                  <p className="text-[10px] text-[var(--text-faint)]">Toplam Süre</p>
                </div>
                <div className="rounded-xl bg-[var(--bg-subtle)] p-2">
                  <p className="text-sm font-black text-[var(--text-primary)] tabular-nums">
                    {avgSecs > 0 ? `${avgSecs.toFixed(0)} sn` : '—'}
                  </p>
                  <p className="text-[10px] text-[var(--text-faint)]">Soru Başına</p>
                </div>
                <div className="rounded-xl bg-[var(--bg-subtle)] p-2">
                  <p className="text-sm font-black text-red-500 tabular-nums">
                    -{penaltyLoss.toFixed(2)}
                  </p>
                  <p className="text-[10px] text-[var(--text-faint)]">Yanlış Net Kaybı</p>
                </div>
              </div>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                {advice}
              </p>

              {/* 5. LGS Zaman Radarı */}
              {result.subjectResults.length > 0 && (
                <div className="mt-3 pt-3 border-t border-[var(--border-subtle)]">
                  <p className="text-[11px] font-bold text-[var(--text-muted)] mb-2">
                    LGS Zaman &amp; Doğruluk Radarı
                  </p>
                  <div className="space-y-1.5">
                    {result.subjectResults.map((sr) => {
                      const accPct = sr.total > 0 ? Math.round((sr.correct / sr.total) * 100) : 0
                      const wrongPct = sr.total > 0 ? Math.round((sr.wrong / sr.total) * 100) : 0
                      const pacingStatus =
                        wrongPct >= 30
                          ? 'Acele / Riskli'
                          : accPct >= 75
                            ? 'Güçlü Tempo'
                            : 'Dengeli'
                      return (
                        <div key={sr.subjectCode} className="flex items-center gap-2 text-[11px]">
                          <span className="w-24 truncate font-semibold text-[var(--text-primary)]">
                            {SUBJECT_LABELS[sr.subjectCode] ?? sr.subjectCode}
                          </span>
                          <div className="flex-1 h-2 rounded-full bg-[var(--bg-subtle)] overflow-hidden flex">
                            <div className="bg-emerald-500 h-full" style={{ width: `${accPct}%` }} />
                            <div className="bg-red-500 h-full" style={{ width: `${wrongPct}%` }} />
                          </div>
                          <span className="w-24 text-right font-semibold text-[var(--text-faint)] shrink-0">
                            {pacingStatus}
                          </span>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}
            </motion.div>
          )
        })()}

        {/* Otomatik 3 Günlük Telafi Planı */}
        {result.subjectResults.length > 0 && (() => {
          const weakSubjects = [...result.subjectResults]
            .sort((a, b) => (a.correct / Math.max(1, a.total)) - (b.correct / Math.max(1, b.total)))
            .slice(0, 2)
          const dayNames = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt']
          const studentId = useStudentStore.getState().profile?.id

          function handleCreateRemedialPlan() {
            if (!studentId) return
            const plan: StudyPlanDay[] = [0, 1, 2].map((offset) => {
              const d = new Date()
              d.setDate(d.getDate() + offset)
              const sr = weakSubjects[offset % weakSubjects.length]
              const sc = sr.subjectCode as StudyPlanDay['subjectCode']
              return {
                date: d.toISOString().slice(0, 10),
                dayLabel: dayNames[d.getDay()],
                subjectCode: sc,
                subjectName: SUBJECT_LABELS[sr.subjectCode] ?? sr.subjectCode,
                targetMinutes: 35,
                targetQuestions: 20,
                completed: false,
                missed: false,
              }
            })
            saveStudyPlan(studentId, plan)
            setRemedialSaved(true)
          }

          return (
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.295 }}
              className="mb-4 p-4 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-default)] shadow-[var(--shadow-card)] print:hidden"
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <p className="text-xs font-bold uppercase tracking-wider text-[var(--text-faint)] flex items-center gap-1.5">
                  <CalendarPlus size={14} className="text-indigo-500" />
                  Deneme Sonrası Telafi Planı
                </p>
                <button
                  onClick={handleCreateRemedialPlan}
                  disabled={remedialSaved || !studentId}
                  className={cn(
                    'px-3 py-1.5 rounded-xl text-xs font-bold transition-all',
                    remedialSaved
                      ? 'bg-emerald-500/15 text-emerald-600'
                      : 'bg-indigo-600 text-white hover:bg-indigo-500'
                  )}
                >
                  {remedialSaved ? 'Plan Kaydedildi ✓' : '3 Günlük Telafi Planı Oluştur'}
                </button>
              </div>
              <p className="text-xs text-[var(--text-secondary)]">
                Öncelikli telafi dersleri:{' '}
                <strong>{weakSubjects.map((w) => SUBJECT_LABELS[w.subjectCode] ?? w.subjectCode).join(' ve ')}</strong>.
                Her gün 35 dk / 20 soru ile eksiklerini kapatabilirsin.
              </p>
            </motion.div>
          )
        })()}

        {/* LGS Net açıklaması */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="mb-6 p-3 rounded-2xl bg-[var(--bg-subtle)] border border-[var(--border-default)]"
        >
          <p className="text-xs text-[var(--text-muted)] text-center">
            {LGS_RULES.NET_FORMULA_LABEL} &nbsp;·&nbsp; {LGS_RULES.NET_PENALTY_LABEL}
          </p>
        </motion.div>

        {/* Actions */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35 }}
          className="grid grid-cols-3 gap-2.5 print:hidden"
        >
          <Button variant="secondary" size="lg" fullWidth leftIcon={<Home size={16} />}
            onClick={() => navigate('/home', { replace: true })}>
            Ana Sayfa
          </Button>
          <Button variant="secondary" size="lg" fullWidth leftIcon={<Printer size={16} />}
            onClick={() => void printCard()}>
            Karne PDF
          </Button>
          <Button size="lg" fullWidth leftIcon={<RotateCcw size={16} />}
            onClick={() => navigate('/lgs-arena')}>
            Tekrar Dene
          </Button>
        </motion.div>
      </div>
    </div>
  )
}

function SubjectRow({ sr }: { sr: SubjectResult }) {
  const pct = sr.total > 0 ? Math.round((sr.correct / sr.total) * 100) : 0
  const label = SUBJECT_LABELS[sr.subjectCode] ?? sr.subjectCode
  const color = SUBJECT_COLORS[sr.subjectCode] ?? '#94a3b8'

  return (
    <Card padding="sm">
      <div className="flex items-center gap-3">
        <div
          className="w-1 self-stretch rounded-full shrink-0"
          style={{ backgroundColor: color }}
        />
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-sm font-semibold text-[var(--text-primary)]">{label}</span>
            <div className="flex items-center gap-2 text-xs font-semibold">
              <span className="text-green-600">{sr.correct}D</span>
              <span className="text-red-500">{sr.wrong}Y</span>
              <span className="text-[var(--text-muted)]">{sr.empty}B</span>
              <span className="text-[var(--color-primary-600)] font-black ml-1">
                {sr.net.toFixed(2)} Net
              </span>
            </div>
          </div>
          <div className="h-1.5 rounded-full bg-[var(--bg-subtle)] overflow-hidden">
            <motion.div
              className="h-full rounded-full"
              style={{ backgroundColor: color }}
              initial={{ width: 0 }}
              animate={{ width: `${pct}%` }}
              transition={{ delay: 0.4, duration: 0.6 }}
            />
          </div>
        </div>
        <span className={cn(
          'text-sm font-black shrink-0 w-10 text-right',
          pct >= 70 ? 'text-green-600' : pct >= 50 ? 'text-amber-600' : 'text-red-500'
        )}>
          {pct}%
        </span>
      </div>
    </Card>
  )
}

function StatCard({
  label,
  value,
  icon,
  colorClass,
  bgClass,
}: {
  label: string
  value: number
  icon: React.ReactNode
  colorClass: string
  bgClass: string
}) {
  return (
    <Card>
      <div className="text-center">
        <div className={cn('w-9 h-9 rounded-xl flex items-center justify-center mx-auto mb-2', bgClass, colorClass)}>
          {icon}
        </div>
        <p className={cn('text-2xl font-black', colorClass)}>{value}</p>
        <p className="text-xs text-[var(--text-muted)] mt-0.5">{label}</p>
      </div>
    </Card>
  )
}
