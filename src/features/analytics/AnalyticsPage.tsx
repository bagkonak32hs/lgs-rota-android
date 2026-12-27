import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  AreaChart, Area, BarChart, Bar, RadarChart, Radar,
  PolarGrid, PolarAngleAxis, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer,
} from 'recharts'
import { TrendingUp, Clock, Target, Zap, Flame, ClipboardList, ChevronRight } from 'lucide-react'
import { Card } from '@components/ui/Card'
import { useStudentStore } from '@app/stores/studentStore'
import { supabase as _supabase } from '@storage/supabase/client'
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const sb = _supabase as any
import { FullscreenLoader } from '@components/ui/FullscreenLoader'
import { selectStudyDuration, buildAccuracyTrend, type TrendPoint } from '@engines/analytics/StatsSelectors'
import { LGS_SUBJECT_COEFFICIENTS } from '@engines/exam/LGSScoreEstimator'
import { gamificationService } from '@engines/gamification/GamificationService'
import { LGSNetSimulatorCard } from './LGSNetSimulatorCard'
import type { SubjectStats, SubjectCode } from '@core/types'

type MasteryMap = Record<string, number> // subjectCode → avg score 0-100

const SUBJECT_NAMES: Record<string, string> = {
  matematik: 'Mat',
  turkce: 'Türkçe',
  fen: 'Fen',
  tarih: 'Tarih',
  din: 'Din',
  ingilizce: 'İng',
  sosyal: 'Sosyal',
  diger: 'Diğer',
}

export default function AnalyticsPage() {
  const navigate = useNavigate()
  const profile = useStudentStore((s) => s.profile)
  const stats = useStudentStore((s) => s.stats)
  const [trend, setTrend] = useState<TrendPoint[]>([])
  const [mastery, setMastery] = useState<MasteryMap>({})
  const [topImpactTopics, setTopImpactTopics] = useState<Array<{ topicId: string; subjectCode: string; score: number; gain: number }>>([])
  const [mistakeDist, setMistakeDist] = useState<Array<{ type: string; count: number }>>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!profile) return
    Promise.all([
      loadTrend(profile.id),
      loadMasteryMap(profile.id),
      sb.from('topic_mastery').select('topic_id, subject_code, score').eq('student_id', profile.id),
      sb.from('mistake_records').select('type').eq('student_id', profile.id).eq('is_solved', false),
      gamificationService.getOrCreateStats(profile.id).catch(() => null),
    ]).then(([t, m, tmRes, misRes, freshStats]) => {
      if (freshStats) {
        useStudentStore.getState().setStudentData({ stats: freshStats })
      }
      setTrend(t)
      setMastery(m)
      const tmRows = (tmRes?.data ?? []) as Array<{ topic_id: string; subject_code: string; score: number }>
      const ranked = tmRows
        .map((r) => {
          const coef = LGS_SUBJECT_COEFFICIENTS[r.subject_code as SubjectCode] ?? 1
          const gain = Math.round((100 - r.score) * coef)
          return { topicId: r.topic_id, subjectCode: r.subject_code, score: r.score, gain }
        })
        .filter((r) => r.gain > 0)
        .sort((a, b) => b.gain - a.gain)
        .slice(0, 5)
      setTopImpactTopics(ranked)

      const mCounts: Record<string, number> = {}
      for (const r of ((misRes?.data ?? []) as Array<{ type: string }>)) {
        const k = r.type ?? 'knowledge_gap'
        mCounts[k] = (mCounts[k] ?? 0) + 1
      }
      setMistakeDist(Object.entries(mCounts).map(([type, count]) => ({ type, count })).sort((a, b) => b.count - a.count))
      setLoading(false)
    })
  }, [profile])

  if (!profile) return null
  if (loading) return <FullscreenLoader message="İstatistikler yükleniyor..." />

  const subjectData: SubjectStats[] = stats?.subjectStats ?? []
  const radarData = Object.entries(mastery)
    .filter(([, v]) => v > 0)
    .map(([code, value]) => ({
      subject: SUBJECT_NAMES[code] ?? code,
      value,
    }))

  const barData = subjectData
    .filter((s) => s.totalQuestions > 0)
    .map((s) => ({
      name: SUBJECT_NAMES[s.subjectCode] ?? s.subjectCode,
      correct: s.correct,
      wrong: s.wrong,
    }))

  const { formatted: studyLabel } = selectStudyDuration(stats)
  const accuracy = stats?.accuracy ?? 0
  const hasTrendData = trend.some((p) => p.questions > 0)

  return (
    <div className="p-4 md:p-6 max-w-4xl mx-auto pb-24 lg:pb-8">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <h1
          className="text-3xl font-black text-(--text-primary) tracking-tight"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          İstatistikler
        </h1>
        <p className="text-(--text-muted) text-sm mt-1">Gelişimini takip et</p>
      </motion.div>

      <button onClick={() => navigate('/karne')} className="mt-5 w-full flex items-center gap-3 p-4 rounded-2xl text-left border border-(--border-default) bg-(--bg-surface) hover:border-[var(--color-primary-400)] transition-colors">
        <ClipboardList size={20} className="shrink-0 text-[var(--color-primary-500)]" />
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-black text-(--text-primary)">Haftalık karnen</span>
          <span className="block text-xs text-(--text-muted)">Neyin ilerlediğini ve sıradaki hedefini gör</span>
        </span>
        <ChevronRight size={16} className="text-(--text-muted)" />
      </button>

      {/* Summary cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6">
        {[
          { icon: Target, label: 'Toplam Soru', value: stats?.totalQuestions ?? 0, color: '#6366F1' },
          { icon: TrendingUp, label: 'Doğruluk', value: `%${Math.round(accuracy)}`, color: '#22C55E' },
          { icon: Clock, label: 'Çalışma', value: studyLabel, color: '#F59E0B' },
          { icon: Zap, label: 'Toplam XP', value: stats?.totalXP ?? 0, color: '#EC4899' },
        ].map(({ icon: Icon, label, value, color }, i) => (
          <motion.div
            key={label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.07 }}
          >
            <Card variant="raised" hoverable>
              <div className="flex items-center gap-3">
                <div
                  className="w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 border"
                  style={{ backgroundColor: `${color}18`, borderColor: `${color}30` }}
                >
                  <Icon size={18} style={{ color }} />
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-(--text-muted) leading-snug">{label}</p>
                  <p
                    className="font-black text-(--text-primary) text-lg leading-tight tabular-nums"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    {value}
                  </p>
                </div>
              </div>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Accuracy trend */}
      {hasTrendData && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="mt-6"
        >
          <Card variant="bordered">
            <p className="font-bold text-(--text-primary) mb-4">Doğruluk Trendi (son 14 gün)</p>
            <ResponsiveContainer width="100%" height={160}>
              <AreaChart data={trend} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                <defs>
                  <linearGradient id="accuracyGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366F1" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#6366F1" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: 'var(--text-faint)' }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: 'var(--text-faint)' }} />
                <Tooltip
                  contentStyle={{ background: 'var(--bg-surface)', border: '1px solid var(--border-default)', borderRadius: 12, fontSize: 12 }}
                  formatter={(v) => [`%${v}`, 'Doğruluk']}
                />
                <Area type="monotone" dataKey="accuracy" stroke="#6366F1" strokeWidth={2} fill="url(#accuracyGrad)" dot={false} />
              </AreaChart>
            </ResponsiveContainer>
          </Card>
        </motion.div>
      )}

      {/* Subject bar chart */}
      {barData.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="mt-4"
        >
          <Card variant="bordered">
            <p className="font-bold text-(--text-primary) mb-4">Konulara Göre Soru Dağılımı</p>
            <ResponsiveContainer width="100%" height={160}>
              <BarChart data={barData} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: 'var(--text-faint)' }} />
                <YAxis tick={{ fontSize: 10, fill: 'var(--text-faint)' }} />
                <Tooltip
                  contentStyle={{ background: 'var(--bg-surface)', border: '1px solid var(--border-default)', borderRadius: 12, fontSize: 12 }}
                />
                <Bar dataKey="correct" name="Doğru" fill="#22C55E" radius={[4, 4, 0, 0]} stackId="a" />
                <Bar dataKey="wrong" name="Yanlış" fill="#F87171" radius={[4, 4, 0, 0]} stackId="a" />
              </BarChart>
            </ResponsiveContainer>
          </Card>
        </motion.div>
      )}

      {/* Radar chart */}
      {radarData.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="mt-4"
        >
          <Card variant="bordered">
            <p className="font-bold text-(--text-primary) mb-4">Konu Ustalık Haritası</p>
            <ResponsiveContainer width="100%" height={220}>
              <RadarChart data={radarData} margin={{ top: 10, right: 20, left: 20, bottom: 10 }}>
                <PolarGrid stroke="var(--border-subtle)" />
                <PolarAngleAxis dataKey="subject" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
                <Radar name="Ustalık" dataKey="value" stroke="#6366F1" fill="#6366F1" fillOpacity={0.25} />
                <Tooltip
                  contentStyle={{ background: 'var(--bg-surface)', border: '1px solid var(--border-default)', borderRadius: 12, fontSize: 12 }}
                  formatter={(v) => [`%${v}`, 'Ustalık']}
                />
              </RadarChart>
            </ResponsiveContainer>
          </Card>
        </motion.div>
      )}

      {/* Top 5 high-impact topics & mistake distribution */}
      {(topImpactTopics.length > 0 || mistakeDist.length > 0) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
          {topImpactTopics.length > 0 && (
            <Card variant="bordered">
              <p className="font-bold text-(--text-primary) mb-3 text-sm">
                En Çok Puan Kazandıracak 5 Konu
              </p>
              <div className="space-y-2">
                {topImpactTopics.map((t, idx) => (
                  <div key={t.topicId} className="flex items-center justify-between gap-2 text-xs p-2.5 rounded-xl bg-[var(--bg-subtle)]">
                    <span className="font-semibold text-[var(--text-primary)] leading-snug">
                      {idx + 1}. {SUBJECT_NAMES[t.subjectCode] ?? t.subjectCode} ({t.topicId})
                    </span>
                    <span className="font-bold text-amber-500 shrink-0 tabular-nums">%{t.score}</span>
                  </div>
                ))}
              </div>
            </Card>
          )}
          {mistakeDist.length > 0 && (
            <Card variant="bordered">
              <p className="font-bold text-(--text-primary) mb-3 text-sm">
                Hata Türü Dağılımı
              </p>
              <div className="space-y-2">
                {mistakeDist.map((m) => (
                  <div key={m.type} className="flex items-center justify-between text-xs p-2 rounded-xl bg-[var(--bg-subtle)]">
                    <span className="font-semibold text-[var(--text-primary)]">{m.type}</span>
                    <span className="font-bold text-rose-500 tabular-nums">{m.count}</span>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>
      )}

      {/* LGS Net Artış Simülatörü */}
      <LGSNetSimulatorCard />

      {/* Ders Isı Haritası */}
      {Object.keys(mastery).length > 0 && (
        <Card variant="bordered" className="mt-6">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2">
              <Flame size={16} className="text-rose-500" />
              <p className="font-bold text-(--text-primary) text-sm sm:text-base">
                Ders Başarı Isı Haritası
              </p>
            </div>
            <span className="text-[11px] text-(--text-muted)">Çalışmak istediğin derse tıkla</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2.5">
            {Object.entries(mastery).map(([code, pct]) => {
              const tier =
                pct >= 75
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300'
                  : pct >= 50
                    ? 'border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-300'
                    : 'border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-300'
              const label = pct >= 75 ? 'Güçlü' : pct >= 50 ? 'Gelişmeli' : 'Kritik'
              return (
                <button
                  key={code}
                  type="button"
                  onClick={() => navigate(`/quiz/adaptive?subject=${code}`)}
                  className={`rounded-2xl border p-3 text-left transition hover:scale-[1.02] ${tier}`}
                >
                  <div className="text-xs font-bold">{SUBJECT_NAMES[code] ?? code}</div>
                  <div className="text-xl font-black mt-1 tabular-nums">%{pct}</div>
                  <div className="text-[10px] font-semibold opacity-85 mt-0.5">{label}</div>
                </button>
              )
            })}
          </div>
        </Card>
      )}

      {/* No data state */}
      {(stats?.totalQuestions ?? 0) === 0 && (
        <div className="mt-10 text-center">
          <p className="text-4xl mb-3">📊</p>
          <p className="font-bold text-(--text-primary)">Henüz veri yok</p>
          <p className="text-sm text-(--text-muted) mt-1">
            Soru çözdükçe istatistiklerin burada görünecek
          </p>
        </div>
      )}
    </div>
  )
}

async function loadMasteryMap(studentId: string): Promise<MasteryMap> {
  const { data } = await sb
    .from('topic_mastery')
    .select('subject_code, score')
    .eq('student_id', studentId)

  const rows = (data ?? []) as Array<{ subject_code: string; score: number }>
  const sums: Record<string, { total: number; count: number }> = {}
  for (const r of rows) {
    const code = r.subject_code
    if (!sums[code]) sums[code] = { total: 0, count: 0 }
    sums[code].total += r.score
    sums[code].count += 1
  }
  const result: MasteryMap = {}
  for (const [code, { total, count }] of Object.entries(sums)) {
    result[code] = Math.round(total / count)
  }
  return result
}

async function loadTrend(studentId: string): Promise<TrendPoint[]> {
  const since14d = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString()
  const [{ data: sessions }, { data: exams }] = await Promise.all([
    sb
      .from('quiz_sessions')
      .select('started_at, score, question_ids')
      .eq('student_id', studentId)
      .gte('started_at', since14d),
    sb
      .from('exam_results')
      .select('created_at, correct, total_questions')
      .eq('student_id', studentId)
      .gte('created_at', since14d),
  ])

  const rawSessions = [
    ...((sessions ?? []) as Array<Record<string, unknown>>).map((a) => ({
      startedAt: a.started_at as string,
      correct: (a.score as number) ?? 0,
      total: ((a.question_ids as string[]) ?? []).length,
    })),
    ...((exams ?? []) as Array<Record<string, unknown>>).map((e) => ({
      startedAt: e.created_at as string,
      correct: (e.correct as number) ?? 0,
      total: (e.total_questions as number) ?? 0,
    })),
  ]

  return buildAccuracyTrend(rawSessions, 14)
}
