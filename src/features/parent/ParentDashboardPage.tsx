import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { TrendingUp, Clock, Target, BookOpen, Award, Shield, Calendar, Copy, Check, Sparkles } from 'lucide-react'
import { Card } from '@components/ui/Card'
import { LicenseGate } from '@components/ui/LicenseGate'
import { supabase as _supabase } from '@storage/supabase/client'
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const sb = _supabase as any
import { studentRepository } from '@storage/supabase/SupabaseStudentRepository'
import { gamificationService } from '@engines/gamification/GamificationService'
import { useStudentStore } from '@app/stores/studentStore'
import type { StudentProfile, StudentStats, StreakData } from '@core/types'
import { FullscreenLoader } from '@components/ui/FullscreenLoader'
import { ProgressRing } from '@components/ui/ProgressRing'

interface ParentPrivacySettings {
  showMistakes: boolean
  showStudyTime: boolean
  weeklyEmailSummary: boolean
}

const DEFAULT_PRIVACY: ParentPrivacySettings = {
  showMistakes: true,
  showStudyTime: true,
  weeklyEmailSummary: false,
}

interface StudentSummary {
  profile: StudentProfile
  stats: StudentStats | undefined
  streak: StreakData | undefined
  todayMinutes: number
  weeklyQuestions: number
  rawSettings: Record<string, unknown>
  privacy: ParentPrivacySettings
}

export default function ParentDashboardPage() {
  const activeProfile = useStudentStore((s) => s.profile)
  const [summaries, setSummaries] = useState<StudentSummary[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    loadAll(activeProfile?.id).then((data) => {
      setSummaries(data)
      setLoading(false)
    })
  }, [activeProfile?.id])

  if (loading) return <FullscreenLoader message="Veli paneli yükleniyor..." />

  return (
    <LicenseGate feature="parentDashboard" featureName="Veli Paneli">
    <div className="p-4 md:p-6 max-w-2xl mx-auto">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-black text-(--text-primary)">Veli Paneli</h1>
        <p className="text-(--text-muted) text-sm mt-1">Çocuğunuzun çalışma durumu</p>
      </motion.div>

      {summaries.length === 0 && (
        <div className="mt-10 text-center py-12">
          <p className="text-4xl mb-3">👨‍👩‍👦</p>
          <p className="font-bold text-(--text-primary)">Profil bulunamadı</p>
          <p className="text-sm text-(--text-muted) mt-1">
            Öğrenci profilleri oluşturulduğunda burada görünecek
          </p>
        </div>
      )}

      <div className="mt-5 space-y-6">
        {summaries.map((s, i) => (
          <StudentCard key={s.profile.id} summary={s} index={i} />
        ))}
      </div>
    </div>
    </LicenseGate>
  )
}

function StudentCard({ summary, index }: { summary: StudentSummary; index: number }) {
  const { profile, stats, streak, todayMinutes, weeklyQuestions, rawSettings } = summary
  const [privacy, setPrivacy] = useState<ParentPrivacySettings>(summary.privacy)
  const [savingPrivacy, setSavingPrivacy] = useState(false)
  const [weeklyGoal, setWeeklyGoal] = useState<number>(
    (rawSettings.weeklyQuestionGoal as number) ?? 70
  )
  const rawContract = (rawSettings.rewardContract as { rewardTitle?: string; approved?: boolean }) ?? {}
  const [rewardTitle, setRewardTitle] = useState<string>(
    rawContract.rewardTitle ?? 'Hafta sonu sinema / ekstra serbest zaman'
  )
  const [rewardApproved, setRewardApproved] = useState<boolean>(rawContract.approved ?? false)
  const [summaryCopied, setSummaryCopied] = useState(false)
  const [parentEmail, setParentEmail] = useState<string>((rawSettings.parentEmail as string) ?? '')

  async function saveParentEmail(nextEmail: string) {
    const cleaned = nextEmail.trim().toLowerCase()
    setParentEmail(cleaned)
    setSavingPrivacy(true)
    try {
      await sb
        .from('students')
        .update({ settings: { ...rawSettings, parentPrivacy: privacy, parentEmail: cleaned } })
        .eq('id', profile.id)
    } catch {
      // ignore offline errors
    } finally {
      setSavingPrivacy(false)
    }
  }
  const accuracy = stats?.accuracy ?? 0
  const level = stats?.currentLevel ?? 1
  const streakDays = streak?.currentStreak ?? 0
  const studyHoursTotal = Math.round((stats?.totalStudySeconds ?? 0) / 3600)
  const weeklyGoalPct = Math.min(100, Math.round((weeklyQuestions / Math.max(1, weeklyGoal)) * 100))

  async function updateWeeklyGoal(goal: number) {
    setWeeklyGoal(goal)
    setSavingPrivacy(true)
    try {
      await sb
        .from('students')
        .update({ settings: { ...rawSettings, parentPrivacy: privacy, weeklyQuestionGoal: goal } })
        .eq('id', profile.id)
    } catch {
      // ignore offline errors
    } finally {
      setSavingPrivacy(false)
    }
  }

  async function saveRewardContract(nextTitle: string, nextApproved: boolean) {
    setRewardTitle(nextTitle)
    setRewardApproved(nextApproved)
    setSavingPrivacy(true)
    try {
      await sb
        .from('students')
        .update({
          settings: {
            ...rawSettings,
            parentPrivacy: privacy,
            weeklyQuestionGoal: weeklyGoal,
            rewardContract: { rewardTitle: nextTitle, approved: nextApproved },
          },
        })
        .eq('id', profile.id)
    } catch {
      // ignore offline errors
    } finally {
      setSavingPrivacy(false)
    }
  }

  async function togglePrivacy(key: keyof ParentPrivacySettings) {
    const next: ParentPrivacySettings = { ...privacy, [key]: !privacy[key] }
    setPrivacy(next)
    setSavingPrivacy(true)
    try {
      await sb
        .from('students')
        .update({ settings: { ...rawSettings, parentPrivacy: next } })
        .eq('id', profile.id)
    } catch {
      // ignore offline or permission errors silently
    } finally {
      setSavingPrivacy(false)
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.1 }}
    >
      <Card variant="raised">
        {/* Header */}
        <div className="flex items-center gap-4 mb-5">
          <div className="w-14 h-14 rounded-2xl bg-indigo-100 flex items-center justify-center text-2xl shrink-0">
            😊
          </div>
          <div className="flex-1">
            <p className="font-black text-(--text-primary) text-lg">{profile.name}</p>
            <p className="text-sm text-(--text-muted)">{profile.grade}. Sınıf</p>
          </div>
          <ProgressRing value={Math.round(accuracy)} size={52} strokeWidth={5} label={`%${Math.round(accuracy)}`} />
        </div>

        {/* Stats grid */}
        <div className="grid grid-cols-2 gap-3">
          <StatPill
            icon={<Target size={14} className="text-indigo-500" />}
            label="Toplam Soru"
            value={`${stats?.totalQuestions ?? 0}`}
            bgColor="#EEF2FF"
          />
          <StatPill
            icon={<TrendingUp size={14} className="text-green-500" />}
            label="Seviye"
            value={`${level}`}
            bgColor="#F0FDF4"
          />
          <StatPill
            icon={<Clock size={14} className="text-amber-500" />}
            label="Bugün"
            value={privacy.showStudyTime ? `${todayMinutes} dk` : 'Gizli'}
            bgColor="#FFFBEB"
          />
          <StatPill
            icon={<BookOpen size={14} className="text-purple-500" />}
            label="Bu Hafta"
            value={`${weeklyQuestions} soru`}
            bgColor="#F5F3FF"
          />
        </div>

        {/* Streak and total */}
        <div className="mt-3 flex gap-3">
          <div className="flex-1 flex items-center gap-2 p-3 rounded-xl bg-(--bg-subtle)">
            <span className="text-xl">🔥</span>
            <div>
              <p className="text-xs text-(--text-muted)">Günlük Seri</p>
              <p className="font-black text-(--text-primary)">{streakDays} gün</p>
            </div>
          </div>
          <div className="flex-1 flex items-center gap-2 p-3 rounded-xl bg-(--bg-subtle)">
            <Award size={18} className="text-amber-500" />
            <div>
              <p className="text-xs text-(--text-muted)">Toplam Süre</p>
              <p className="font-black text-(--text-primary)">
                {privacy.showStudyTime ? `${studyHoursTotal} saat` : 'Gizli'}
              </p>
            </div>
          </div>
        </div>

        {/* Haftalık Özet */}
        <div className="mt-4 p-3.5 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200/60 dark:border-indigo-800/40">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-bold text-indigo-700 dark:text-indigo-300 flex items-center gap-1.5">
              <Calendar size={13} />
              Haftalık Özet & Plan Uyumu
            </span>
            <span className="text-xs font-black text-indigo-600 dark:text-indigo-400">
              %{weeklyGoalPct}
            </span>
          </div>
          <p className="text-xs text-(--text-secondary) leading-relaxed">
            Son 7 günde <strong>{weeklyQuestions} / {weeklyGoal} soru</strong> çözüldü ve ortalama doğruluk oranı{' '}
            <strong>%{Math.round(accuracy)}</strong>.{' '}
            {privacy.showMistakes
              ? 'Hata analizi veli raporuna dahil ediliyor.'
              : 'Öğrenci tercihi gereği hata detayları gizlendi.'}
          </p>
          <div className="mt-2.5 flex items-center justify-between gap-2 pt-2 border-t border-indigo-200/50 dark:border-indigo-800/30">
            <span className="text-[11px] font-semibold text-indigo-700 dark:text-indigo-300">
              Haftalık Soru Hedefi:
            </span>
            <div className="flex items-center gap-1">
              {[50, 70, 100, 150].map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => updateWeeklyGoal(g)}
                  className={`px-2 py-0.5 rounded-lg text-[11px] font-bold transition-colors ${
                    weeklyGoal === g
                      ? 'bg-indigo-600 text-white'
                      : 'bg-white/70 dark:bg-slate-800 text-indigo-700 dark:text-indigo-300 hover:bg-white'
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* 6. Akıllı Veli Koçluk Özeti */}
        <div className="mt-3 p-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/60 dark:border-emerald-800/40">
          <p className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300 mb-1">
            Haftalık Veli Koçluk Notu
          </p>
          <p className="text-xs text-(--text-secondary) leading-relaxed">
            {accuracy >= 80 && weeklyQuestions >= weeklyGoal
              ? `${profile.name} bu hafta hem doğruluk (%${Math.round(accuracy)}) hem soru hedefinde çok güçlü ilerliyor. Çabasını takdir edip denge için kısa bir dinlenme önerebilirsiniz.`
              : accuracy < 60
                ? `Doğruluk oranı (%${Math.round(accuracy)}) biraz zorlandığını gösteriyor. Yeni konu yerine "Yanlışlarım" ekranından geçmiş hataları birlikte tekrar etmesi çok faydalı olur.`
                : streakDays >= 3
                  ? `${streakDays} günlük düzenli çalışma serisi harika! Bu tempoyu korumak için günde 10 dakikalık Hız Maratonu ile pratik yapması önerilir.`
                  : `Bu hafta ${weeklyQuestions} soru çözüldü. Günlük küçük ama düzenli hedefler (15-20 dk) motivasyonu hızla artıracaktır.`}
          </p>
        </div>

        {/* Pozitif Veli Özet Kartı (3 Başarı + 1 Destek Alanı) */}
        {(() => {
          const wins = [
            weeklyQuestions > 0
              ? `Bu hafta ${weeklyQuestions} yeni soru çözerek pratik yaptı.`
              : `Toplam ${stats?.totalQuestions ?? 0} soruluk birikime ulaştı.`,
            streakDays >= 2
              ? `${streakDays} günlük düzenli çalışma serisiyle istikrarını korudu.`
              : `Seviye ${level} aşamasına ulaşarak gelişimini sürdürdü.`,
            accuracy >= 70
              ? `%${Math.round(accuracy)} doğruluk oranıyla güçlü bir kavrama sergiledi.`
              : `Hatalarını görerek öğrenme sürecini aktif tuttu.`,
          ]
          const supportArea =
            accuracy < 65
              ? 'Destek Alanı: Yeni konular yerine "Yanlışlarım" ekranından 10 soruluk tekrar yapmak özgüveni hızla artıracaktır.'
              : weeklyQuestions < weeklyGoal
                ? `Destek Alanı: Haftalık ${weeklyGoal} soru hedefini tamamlamak için günde 15 dakikalık kısa oturumlar planlanabilir.`
                : 'Destek Alanı: Haftalık hedef tamamlandı; sınav temposunu korumak için haftada 1 tam LGS denemesi önerilir.'

          const shareText = `${profile.name} — Haftalık Pozitif Gelişim Özeti\n• ${wins[0]}\n• ${wins[1]}\n• ${wins[2]}\n• ${supportArea}`

          return (
            <div className="mt-3 p-3.5 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/25 border border-indigo-200/70 dark:border-indigo-800/40">
              <div className="flex items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-1.5">
                  <Sparkles size={13} className="text-indigo-500" />
                  <span className="text-[11px] font-bold text-indigo-700 dark:text-indigo-300">
                    Pozitif Veli Özet Kartı (3 Başarı + 1 Destek)
                  </span>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    const { shareText: platformShare } = await import('@platform/index')
                    const ok = await platformShare({
                      title: `${profile.name} — Haftalık Gelişim Özeti`,
                      text: shareText,
                    })
                    if (ok) {
                      setSummaryCopied(true)
                      window.setTimeout(() => setSummaryCopied(false), 2500)
                    }
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/80 dark:bg-slate-800 border border-indigo-200/70 dark:border-indigo-700/50 text-[10px] font-bold text-indigo-600 dark:text-indigo-300 hover:bg-white transition"
                >
                  {summaryCopied ? <Check size={11} /> : <Copy size={11} />}
                  {summaryCopied ? 'Kopyalandı' : 'Özeti Kopyala'}
                </button>
              </div>
              <ul className="space-y-1 text-xs text-(--text-secondary)">
                {wins.map((w) => (
                  <li key={w} className="flex items-start gap-1.5">
                    <span className="text-emerald-500 font-bold">✓</span>
                    <span>{w}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-2 pt-2 border-t border-indigo-200/50 dark:border-indigo-800/30 text-[11px] font-medium text-indigo-700 dark:text-indigo-300">
                {supportArea}
              </p>
            </div>
          )
        })()}

        {/* 5. Veli-Öğrenci Ödül Sözleşmesi */}
        <div className="mt-3 p-3 rounded-xl bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200/70 dark:border-amber-800/40">
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <span className="text-[11px] font-bold text-amber-700 dark:text-amber-300">
              Veli–Öğrenci Ödül Sözleşmesi
            </span>
            <span className="text-[10px] font-black text-amber-600 dark:text-amber-400">
              {weeklyQuestions >= weeklyGoal ? 'Hedef Tamamlandı!' : `${weeklyQuestions}/${weeklyGoal} soru`}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={rewardTitle}
              onChange={(e) => setRewardTitle(e.target.value)}
              onBlur={() => saveRewardContract(rewardTitle, rewardApproved)}
              placeholder="Haftalık ödül yazın..."
              className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-white/80 dark:bg-slate-900/60 border border-amber-200 dark:border-amber-800 text-xs text-(--text-primary)"
            />
            <button
              type="button"
              onClick={() => saveRewardContract(rewardTitle, !rewardApproved)}
              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold shrink-0 transition-colors ${
                rewardApproved
                  ? 'bg-emerald-600 text-white'
                  : weeklyQuestions >= weeklyGoal
                    ? 'bg-amber-500 text-white hover:bg-amber-400'
                    : 'bg-white/80 dark:bg-slate-800 text-amber-700 dark:text-amber-300'
              }`}
            >
              {rewardApproved ? 'Onaylandı ✓' : 'Ödülü Onayla'}
            </button>
          </div>
        </div>

        {/* Mahremiyet & Bildirim Ayarları */}
        <div className="mt-4 pt-3 border-t border-(--border-subtle)">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-(--text-muted) flex items-center gap-1.5">
              <Shield size={13} />
              Mahremiyet ve Özet Tercihleri
            </span>
            {savingPrivacy && <span className="text-[10px] text-(--text-faint)">Kaydediliyor...</span>}
          </div>
          <div className="space-y-2 text-xs">
            <div className="mb-2.5">
              <label className="block text-[11px] font-semibold text-(--text-muted) mb-1">
                Veli E-posta Adresi (Haftalık otomatik özet için)
              </label>
              <input
                type="email"
                value={parentEmail}
                onChange={(e) => setParentEmail(e.target.value)}
                onBlur={() => saveParentEmail(parentEmail)}
                placeholder="veli@ornek.com"
                className="w-full px-2.5 py-1.5 rounded-lg bg-(--bg-subtle) border border-(--border-default) text-xs text-(--text-primary)"
              />
            </div>
            {(
              [
                { key: 'showStudyTime', label: 'Çalışma süresini veli panelinde göster' },
                { key: 'showMistakes', label: 'Hata analizini haftalık özetle paylaş' },
                { key: 'weeklyEmailSummary', label: 'Haftalık veli özeti bildirimi al' },
              ] as const
            ).map((item) => (
              <label key={item.key} className="flex items-center justify-between gap-2 cursor-pointer">
                <span className="text-(--text-secondary)">{item.label}</span>
                <input
                  type="checkbox"
                  checked={privacy[item.key]}
                  onChange={() => togglePrivacy(item.key)}
                  className="accent-indigo-600 w-4 h-4 rounded cursor-pointer"
                />
              </label>
            ))}
          </div>
        </div>
      </Card>
    </motion.div>
  )
}

function StatPill({
  icon, label, value, bgColor,
}: {
  icon: React.ReactNode; label: string; value: string; bgColor: string
}) {
  return (
    <div className="flex items-center gap-2 p-3 rounded-xl" style={{ backgroundColor: bgColor }}>
      <div className="w-7 h-7 rounded-lg bg-white flex items-center justify-center shrink-0 shadow-sm">
        {icon}
      </div>
      <div>
        <p className="text-[10px] text-(--text-muted) font-semibold">{label}</p>
        <p className="font-black text-(--text-primary) text-sm">{value}</p>
      </div>
    </div>
  )
}

async function loadAll(activeStudentId?: string): Promise<StudentSummary[]> {
  const { data: { user } } = await _supabase.auth.getUser()
  let rows: Record<string, unknown>[] | null = null

  if (user?.id) {
    const res = await sb
      .from('students')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at')
    rows = res.data as Record<string, unknown>[] | null
  }

  if ((!rows || rows.length === 0) && activeStudentId) {
    const res = await sb
      .from('students')
      .select('*')
      .eq('id', activeStudentId)
    rows = res.data as Record<string, unknown>[] | null
  }

  if (!rows || rows.length === 0) return []
  const rowList = rows

  const now = Date.now()
  const weekAgo = now - 7 * 24 * 60 * 60 * 1000
  const todayStart = new Date()
  todayStart.setHours(0, 0, 0, 0)

  return Promise.all(
    rowList.map(async (r) => {
      const profile: StudentProfile = {
        id: r.id as string,
        name: r.name as string,
        grade: r.grade as StudentProfile['grade'],
        avatar: r.avatar as StudentProfile['avatar'],
        dailyGoalMinutes: (r.daily_goal_minutes as number) ?? 45,
        onboardingCompleted: (r.onboarding_completed as boolean) ?? true,
        goal: (r.goal as StudentProfile['goal']) ?? 'lgs',
        createdAt: new Date(r.created_at as string).getTime(),
        updatedAt: new Date((r.updated_at as string) ?? (r.created_at as string)).getTime(),
      }
      const rawSettings = (r.settings as Record<string, unknown>) ?? {}
      const rawPrivacy = (rawSettings.parentPrivacy as Partial<ParentPrivacySettings>) ?? {}
      const privacy: ParentPrivacySettings = {
        showMistakes: rawPrivacy.showMistakes ?? DEFAULT_PRIVACY.showMistakes,
        showStudyTime: rawPrivacy.showStudyTime ?? DEFAULT_PRIVACY.showStudyTime,
        weeklyEmailSummary: rawPrivacy.weeklyEmailSummary ?? DEFAULT_PRIVACY.weeklyEmailSummary,
      }
      const [stats, streak, { data: todaySessions }, { data: weekSessions }] = await Promise.all([
        gamificationService.getOrCreateStats(profile.id),
        studentRepository.getStreak(profile.id),
        sb.from('quiz_sessions')
          .select('started_at, question_ids')
          .eq('student_id', profile.id)
          .gte('started_at', new Date(todayStart.getTime()).toISOString()),
        sb.from('quiz_sessions')
          .select('started_at, question_ids')
          .eq('student_id', profile.id)
          .gte('started_at', new Date(weekAgo).toISOString()),
      ])

      const todaySeconds = 0 // quiz_sessions doesn't store duration directly
      const weeklyQuestions = (weekSessions ?? []).reduce(
        (sum: number, s: Record<string, unknown>) =>
          sum + ((s.question_ids as unknown[])?.length ?? 0),
        0
      )

      void todaySessions
      void todaySeconds

      return {
        profile,
        stats: stats ?? undefined,
        streak: streak ?? undefined,
        todayMinutes: (todaySessions ?? []).length > 0
          ? Math.round(((todaySessions as unknown[]).length * 5)) // rough estimate: ~5 min per session
          : 0,
        weeklyQuestions,
        rawSettings,
        privacy,
      }
    })
  )
}
