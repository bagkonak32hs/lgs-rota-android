import { useEffect, useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  Edit2, Trash2, ChevronLeft, Star, Zap, Flame, Clock,
  Trophy, BookOpen, Heart, AlertCircle, ChevronRight, Calendar,
} from 'lucide-react'
import { useStudentStore } from '@app/stores/studentStore'
import { studentService } from '@engines/student/StudentService'
import { gamificationService } from '@engines/gamification/GamificationService'
import { studentRepository } from '@storage/supabase/SupabaseStudentRepository'
import { supabase as _supabase } from '@storage/supabase/client'
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const sb = _supabase as any
import { ProgressRing } from '@components/ui/ProgressRing'
import { ALL_BADGES } from '@engines/gamification/BadgeEngine'
import { getXPToNextLevel } from '@engines/gamification/levels'
import type { StudentProfile, StudentStats, StreakData, TopicMastery, Badge, SubjectCode } from '@core/types'
import { FullscreenLoader } from '@components/ui/FullscreenLoader'
import { cn } from '@utils/cn'

// ── Sabitler ───────────────────────────────────────────────────────────────────

const SUBJECT_META: Record<SubjectCode, { name: string; icon: string; color: string }> = {
  matematik:  { name: 'Matematik',   icon: '📐', color: 'bg-blue-500/12   text-blue-600   dark:text-blue-300   border border-blue-500/20'   },
  turkce:     { name: 'Türkçe',      icon: '📖', color: 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-300 border border-emerald-500/20'  },
  fen:        { name: 'Fen',         icon: '🔬', color: 'bg-cyan-500/12   text-cyan-600   dark:text-cyan-300   border border-cyan-500/20'   },
  tarih:      { name: 'Tarih',       icon: '🏛',  color: 'bg-amber-500/12  text-amber-600  dark:text-amber-300  border border-amber-500/20'  },
  din:        { name: 'Din Kültürü', icon: '🕌',  color: 'bg-teal-500/12   text-teal-600   dark:text-teal-300   border border-teal-500/20'   },
  ingilizce:  { name: 'İngilizce',   icon: '🌍', color: 'bg-indigo-500/12 text-indigo-600 dark:text-indigo-300 border border-indigo-500/20' },
  sosyal:     { name: 'Sosyal',      icon: '🌐', color: 'bg-orange-500/12 text-orange-600 dark:text-orange-300 border border-orange-500/20' },
  diger:      { name: 'Diğer',       icon: '📋', color: 'bg-[var(--bg-muted)] text-[var(--text-muted)] border border-[var(--border-default)]' },
}

const MASTERY_META: Record<string, { label: string; color: string }> = {
  beginner:     { label: 'Başlangıç',  color: 'bg-gray-400'   },
  developing:   { label: 'Gelişiyor',  color: 'bg-yellow-400' },
  intermediate: { label: 'Orta',       color: 'bg-blue-400'   },
  good:         { label: 'İyi',        color: 'bg-green-400'  },
  master:       { label: 'Usta',       color: 'bg-purple-500' },
}

const AVATAR_GRADIENTS = [
  'from-violet-500 to-purple-600',
  'from-blue-500 to-cyan-500',
  'from-green-500 to-emerald-600',
  'from-orange-500 to-amber-500',
  'from-pink-500 to-rose-600',
]

function turkishAblativeSuffix(text: string): string {
  const lastDigit = text.trim().slice(-1)
  if (lastDigit === '0' || lastDigit === '6' || lastDigit === '9') return "'dan"
  if (lastDigit === '3' || lastDigit === '4' || lastDigit === '5') return "'ten"
  if (lastDigit === '1' || lastDigit === '2' || lastDigit === '7' || lastDigit === '8') return "'den"
  return "'dan"
}

function formatStudyTime(seconds: number): string {
  if (seconds < 60)   return `${seconds}s`
  if (seconds < 3600) return `${Math.floor(seconds / 60)} dk`
  const h  = Math.floor(seconds / 3600)
  const m  = Math.floor((seconds % 3600) / 60)
  return m > 0 ? `${h}s ${m}dk` : `${h} saat`
}

// ── Ana Bileşen ────────────────────────────────────────────────────────────────

export default function ProfilePage() {
  const { studentId } = useParams<{ studentId: string }>()
  const navigate = useNavigate()
  const currentProfile = useStudentStore((s) => s.profile)

  const [profile,  setProfile]  = useState<StudentProfile | null>(null)
  const [stats,    setStats]    = useState<StudentStats | null>(null)
  const [streak,   setStreak]   = useState<StreakData | null>(null)
  const [mastery,  setMastery]  = useState<TopicMastery[]>([])
  const [earnedIds, setEarnedIds] = useState<Set<string>>(new Set())
  const [loading,  setLoading]  = useState(true)

  const [editing,  setEditing]  = useState(false)
  const [nameEdit, setNameEdit] = useState('')

  const isOwnProfile = !studentId || studentId === currentProfile?.id
  const id = studentId ?? currentProfile?.id

  // Avatar rengi — kendi profilinde index 0, diğerlerinde hash
  const avatarIdx = id
    ? [...id].reduce((acc, c) => acc + c.charCodeAt(0), 0) % AVATAR_GRADIENTS.length
    : 0

  useEffect(() => {
    if (!id) return
    Promise.all([
      studentService.getProfile(id),
      gamificationService.getOrCreateStats(id),
      studentRepository.getStreak(id),
      studentRepository.getAllTopicMastery(id),
      sb.from('student_achievements').select('achievement_id').eq('student_id', id),
    ]).then(([p, s, str, mast, { data: achData }]) => {
      setProfile(p ?? null)
      setStats(s ?? null)
      setStreak(str ?? null)
      setMastery((mast ?? []) as TopicMastery[])
      setEarnedIds(new Set(((achData ?? []) as Array<Record<string, string>>).map((r) => r.achievement_id)))
      setNameEdit(p?.name ?? '')
      setLoading(false)
    })
  }, [id])

  if (loading) return <FullscreenLoader message="Profil yükleniyor..." />
  if (!profile) {
    return (
      <div className="p-6 text-center">
        <p className="text-[var(--text-muted)]">Profil bulunamadı</p>
        <button onClick={() => navigate(-1)} className="mt-3 text-[var(--color-primary-500)] font-semibold text-sm">
          Geri
        </button>
      </div>
    )
  }

  async function handleSaveName() {
    if (!profile || !nameEdit.trim()) return
    await studentService.updateProfile(profile.id, { name: nameEdit.trim() })
    setProfile({ ...profile, name: nameEdit.trim() })
    setEditing(false)
  }

  async function handleDelete() {
    if (!profile) return
    if (!window.confirm(`${profile.name} profilini silmek istediğinden emin misin?`)) return
    navigate('/login', { replace: true })
    studentService.deleteStudent(profile.id).catch(() => {})
    sb.auth.signOut().catch(() => {})
  }

  // ── Hesaplanan değerler ──────────────────────────────────────────────────────

  const accuracy    = Math.round(stats?.accuracy ?? 0)
  const totalXP     = stats?.totalXP ?? 0
  const xpInfo      = getXPToNextLevel(totalXP)
  const xpPct       = xpInfo.next ? Math.min(100, Math.round((xpInfo.current / xpInfo.required) * 100)) : 100
  const level       = stats?.currentLevel ?? 1
  const studySecs   = stats?.totalStudySeconds ?? 0
  const subjectStats = (stats?.subjectStats ?? []).filter((s) => s.totalQuestions > 0)

  const earnedBadges: Badge[] = ALL_BADGES
    .filter((b) => earnedIds.has(b.id))
    .slice(0, 6)

  // Konu hakimiyet dağılımı
  const masteryDist: Record<string, number> = {}
  for (const m of mastery) {
    masteryDist[m.level] = (masteryDist[m.level] ?? 0) + 1
  }

  const joinDate = profile.createdAt
    ? new Date(profile.createdAt).toLocaleDateString('tr-TR', { year: 'numeric', month: 'long', day: 'numeric' })
    : null

  return (
    <div className="px-4 md:px-6 pt-4 pb-24 lg:pb-8 max-w-2xl lg:max-w-none mx-auto">
      {/* Geri */}
      <button
        onClick={() => navigate(-1)}
        className="flex items-center gap-1 text-[var(--text-muted)] text-sm mb-5 hover:text-[var(--text-secondary)] transition-colors active:scale-95"
      >
        <ChevronLeft size={16} />
        Geri
      </button>

      {/* ── Hero profil alanı ── */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-end gap-5 mb-8"
      >
        {/* Large avatar with glow */}
        <div className="relative shrink-0">
          <div
            className={cn(
              'w-24 h-24 rounded-3xl flex items-center justify-center text-white font-black text-3xl bg-gradient-to-br shadow-[var(--shadow-lg)]',
              AVATAR_GRADIENTS[avatarIdx]
            )}
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {(profile.name ?? '?').charAt(0).toUpperCase()}
          </div>
          {/* Level badge */}
          <div
            className="absolute -bottom-2 -right-2 w-8 h-8 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500
                        flex items-center justify-center shadow-sm border-2 border-[var(--bg-base)]"
          >
            <span
              className="text-white font-black text-xs leading-none"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {level}
            </span>
          </div>
        </div>

        {/* Name and meta */}
        <div className="flex-1 min-w-0 pb-1">
          {editing ? (
            <div className="flex gap-2 mb-1">
              <input
                className="flex-1 px-3 py-1.5 rounded-xl border-2 border-[var(--border-default)] bg-[var(--bg-surface)]
                           text-[var(--text-primary)] font-bold text-sm focus:outline-none focus:border-[var(--color-primary-400)]"
                value={nameEdit}
                onChange={(e) => setNameEdit(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSaveName()}
                autoFocus
              />
              <button
                onClick={handleSaveName}
                className="px-3 py-1.5 rounded-xl bg-[var(--color-primary-500)] text-white font-bold text-sm active:scale-95"
              >
                Kaydet
              </button>
              <button
                onClick={() => setEditing(false)}
                className="px-3 py-1.5 rounded-xl bg-[var(--bg-subtle)] text-[var(--text-muted)] font-bold text-sm active:scale-95"
              >
                İptal
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2 mb-1">
              <h1
                className="text-2xl font-black text-[var(--text-primary)] leading-snug break-words"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {profile.name}
              </h1>
              {isOwnProfile && (
                <button
                  onClick={() => setEditing(true)}
                  className="text-[var(--text-faint)] hover:text-[var(--text-muted)] shrink-0 transition-colors active:scale-95"
                >
                  <Edit2 size={14} />
                </button>
              )}
            </div>
          )}
          <p className="text-sm text-[var(--text-muted)]">{profile.grade}. Sınıf</p>
          {joinDate && (
            <p className="text-xs text-[var(--text-faint)] flex items-center gap-1 mt-0.5">
              <Calendar size={11} />
              {joinDate}{turkishAblativeSuffix(joinDate)} beri
            </p>
          )}
        </div>
      </motion.div>

      {/* ── Seviye & XP Hero Card ── */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
        <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-sm)]">
          <div className="flex items-center gap-4 mb-4">
            <ProgressRing value={accuracy} size={72} strokeWidth={6} label={`%${accuracy}`} />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1.5">
                <Star size={15} className="text-amber-500 shrink-0" fill="currentColor" />
                <p
                  className="font-black text-[var(--text-primary)] text-lg leading-tight"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  Seviye {level}
                </p>
                {xpInfo.next && (
                  <span className="text-[var(--text-muted)] text-sm font-normal leading-snug">
                    — {xpInfo.next.name}
                  </span>
                )}
              </div>
              {/* XP bar */}
              <div className="h-2 rounded-full bg-[var(--bg-subtle)] overflow-hidden mb-1.5">
                <motion.div
                  className="h-full rounded-full bg-gradient-to-r from-[var(--color-primary-400)] to-[var(--color-primary-500)]"
                  initial={{ width: 0 }}
                  animate={{ width: `${xpPct}%` }}
                  transition={{ delay: 0.3, duration: 0.6, ease: 'easeOut' }}
                />
              </div>
              <p className="text-xs text-[var(--text-faint)]">
                {xpInfo.next
                  ? `${xpInfo.current.toLocaleString('tr-TR')} / ${xpInfo.required.toLocaleString('tr-TR')} XP`
                  : `${totalXP.toLocaleString('tr-TR')} XP — Maksimum Seviye`}
              </p>
            </div>
          </div>

          {/* Alt satır istatistikler */}
          <div className="grid grid-cols-3 gap-2 pt-3 border-t border-[var(--border-subtle)]">
            {[
              { icon: <Zap size={13} className="text-indigo-500" />, label: 'Toplam XP', value: totalXP.toLocaleString('tr-TR') },
              ...(studySecs > 0 ? [{ icon: <Clock size={13} className="text-sky-500" />, label: 'Çalışma', value: formatStudyTime(studySecs) }] : []),
              { icon: <Flame size={13} className="text-orange-500" />, label: 'Günlük Seri', value: `${streak?.currentStreak ?? 0} gün` },
            ].map(({ icon, label, value }) => (
              <div key={label} className="flex flex-col items-center gap-1 py-1">
                <div className="flex items-center gap-1">{icon}</div>
                <p
                  className="font-black text-[var(--text-primary)] text-sm leading-none"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {value}
                </p>
                <p className="text-[10px] text-[var(--text-faint)]">{label}</p>
              </div>
            ))}
          </div>
        </div>
      </motion.div>

      {/* ── Genel İstatistikler ── */}
      {stats && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="mt-6">
          <SectionTitle>Genel İstatistikler</SectionTitle>
          <div className="grid grid-cols-3 gap-3">
            {[
              { label: 'Toplam Soru', value: stats.totalQuestions, accent: 'from-blue-500/10 to-indigo-500/5', textColor: 'text-blue-600' },
              { label: 'Doğru', value: stats.totalCorrect, accent: 'from-emerald-500/10 to-green-500/5', textColor: 'text-emerald-600' },
              { label: 'Yanlış', value: stats.totalWrong, accent: 'from-rose-500/10 to-red-500/5', textColor: 'text-rose-600' },
            ].map(({ label, value, accent, textColor }) => (
              <div
                key={label}
                className={cn('rounded-2xl border border-[var(--border-default)] bg-gradient-to-br p-3.5', accent)}
              >
                <p className="text-xs text-[var(--text-muted)] mb-1 leading-tight">{label}</p>
                <p
                  className={cn('font-black text-xl leading-none', textColor)}
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {value}
                </p>
              </div>
            ))}
          </div>
        </motion.div>
      )}

      {/* ── Seri & Aktivite ── */}
      {streak && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.13 }} className="mt-6">
          <SectionTitle>Çalışma Serisi</SectionTitle>
          <div className="grid grid-cols-3 gap-3">
            {[
              { label: 'Mevcut Seri', value: `${streak.currentStreak} gün`, icon: <Flame size={16} className="text-orange-500" />, bg: 'bg-orange-500/10' },
              { label: 'En Uzun Seri', value: `${streak.longestStreak} gün`, icon: <Trophy size={16} className="text-amber-500" />, bg: 'bg-amber-500/10' },
              { label: 'Toplam Aktif', value: `${streak.totalActiveDays ?? 0} gün`, icon: <Calendar size={16} className="text-sky-500" />, bg: 'bg-sky-500/10' },
            ].map(({ label, value, icon, bg }) => (
              <div
                key={label}
                className="rounded-2xl p-4 flex flex-col gap-2"
                style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-default)' }}
              >
                <div className={cn('w-8 h-8 rounded-xl flex items-center justify-center', bg)}>
                  {icon}
                </div>
                <div>
                  <p className="font-black text-[var(--text-primary)] text-base leading-tight" style={{ fontFamily: 'var(--font-display)' }}>
                    {value}
                  </p>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5 leading-tight">{label}</p>
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      )}

      {/* ── Ders Performansı ── */}
      {subjectStats.length > 0 && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.16 }} className="mt-6">
          <SectionTitle>Ders Performansı</SectionTitle>
          <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 space-y-4">
            {subjectStats
              .sort((a, b) => b.totalQuestions - a.totalQuestions)
              .map((s) => {
                const meta = SUBJECT_META[s.subjectCode] ?? SUBJECT_META.diger
                return (
                  <div key={s.subjectCode}>
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center gap-2">
                        <span className="text-base">{meta.icon}</span>
                        <span className="text-sm font-semibold text-[var(--text-primary)]">{meta.name}</span>
                      </div>
                      <div className="flex items-center gap-2 text-xs">
                        <span className="text-emerald-600 font-semibold">✓ {s.correct}</span>
                        <span className="text-rose-500 font-semibold">✗ {s.wrong}</span>
                        <span
                          className="font-black text-[var(--text-primary)] w-9 text-right"
                          style={{ fontFamily: 'var(--font-display)' }}
                        >
                          %{s.accuracy}
                        </span>
                      </div>
                    </div>
                    <div className="h-1.5 rounded-full bg-[var(--bg-subtle)] overflow-hidden">
                      <motion.div
                        className="h-full rounded-full bg-[var(--color-primary-400)]"
                        initial={{ width: 0 }}
                        animate={{ width: `${s.accuracy}%` }}
                        transition={{ delay: 0.4, duration: 0.5, ease: 'easeOut' }}
                      />
                    </div>
                  </div>
                )
              })}
          </div>
        </motion.div>
      )}

      {/* ── Konu Hakimiyeti ── */}
      {mastery.length > 0 && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.19 }} className="mt-6">
          <SectionTitle>{mastery.length} konuda hakimiyet durumu</SectionTitle>
          <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 space-y-3">
            {Object.entries(MASTERY_META).map(([key, meta]) => {
              const count = masteryDist[key] ?? 0
              const pct   = Math.round((count / mastery.length) * 100)
              if (count === 0) return null
              return (
                <div key={key} className="flex items-center gap-3">
                  <div className={cn('w-2.5 h-2.5 rounded-full shrink-0', meta.color)} />
                  <div className="flex-1">
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-[var(--text-secondary)]">{meta.label}</span>
                      <span className="font-semibold text-[var(--text-primary)]">{count} konu</span>
                    </div>
                    <div className="h-1 rounded-full bg-[var(--bg-subtle)] overflow-hidden">
                      <motion.div
                        className={cn('h-full rounded-full', meta.color)}
                        initial={{ width: 0 }}
                        animate={{ width: `${pct}%` }}
                        transition={{ delay: 0.5, duration: 0.4, ease: 'easeOut' }}
                      />
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </motion.div>
      )}

      {/* ── Kazanılan Rozetler ── */}
      {earnedBadges.length > 0 && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.22 }} className="mt-6">
          <div className="flex items-center justify-between mb-3">
            <SectionTitle className="mb-0">{earnedBadges.length} / {ALL_BADGES.length} rozet kazanıldı</SectionTitle>
            <Link
              to="/achievements"
              className="text-xs text-[var(--color-primary-500)] font-semibold flex items-center gap-0.5 hover:text-[var(--color-primary-400)] transition-colors"
            >
              Tümü <ChevronRight size={13} />
            </Link>
          </div>
          <div className="grid grid-cols-3 gap-3">
            {earnedBadges.map((badge) => (
              <div
                key={badge.id}
                className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-3 flex flex-col items-center gap-1.5"
              >
                <span className="text-2xl">{badge.icon}</span>
                <p className="text-xs font-semibold text-[var(--text-primary)] text-center leading-tight">{badge.name}</p>
              </div>
            ))}
          </div>
        </motion.div>
      )}

      {/* ── Hızlı Bağlantılar ── */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }} className="mt-6">
        <SectionTitle>Kısayollar</SectionTitle>
        <div className="grid grid-cols-4 gap-2.5">
          {[
            { label: 'Favoriler',  icon: <Heart  size={20} className="text-rose-500"     />, bg: 'bg-rose-500/10',    to: '/favorites'    },
            { label: 'Hatalar',    icon: <AlertCircle size={20} className="text-orange-500" />, bg: 'bg-orange-500/10', to: '/mistakes'    },
            { label: 'Başarımlar', icon: <Trophy size={20} className="text-amber-500"    />, bg: 'bg-amber-500/10',  to: '/achievements' },
            { label: 'Analiz',     icon: <BookOpen size={20} className="text-indigo-500" />, bg: 'bg-indigo-500/10', to: '/analytics'    },
          ].map(({ label, icon, bg, to }) => (
            <Link key={to} to={to}>
              <div
                className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-3
                           flex flex-col items-center gap-2 hover:shadow-[var(--shadow-sm)] active:scale-95
                           transition-all duration-150"
              >
                <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center', bg)}>
                  {icon}
                </div>
                <p className="text-xs font-semibold text-[var(--text-secondary)] text-center leading-tight">
                  {label}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </motion.div>

      {/* ── Tehlikeli Bölge ── */}
      {isOwnProfile && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }} className="mt-10">
          <button
            onClick={handleDelete}
            className="flex items-center gap-2 text-sm text-rose-500 hover:text-rose-600 font-semibold
                       transition-colors active:scale-95 px-1"
          >
            <Trash2 size={14} />
            Bu Profili Sil
          </button>
        </motion.div>
      )}
    </div>
  )
}

// ── Yardımcı ──────────────────────────────────────────────────────────────────

function SectionTitle({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <p className={cn('text-xs font-semibold text-[var(--text-faint)] mb-3', className)}>
      {children}
    </p>
  )
}
