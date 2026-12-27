import { useEffect, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowRight, Check, ClipboardList, Compass, Settings2 } from 'lucide-react'
import { useStudentStore } from '@app/stores/studentStore'
import { loadCoach, wantFullPlan, type CoachView } from '@engines/coach/coachData'
import { PHASE_LABEL, phaseFor, stepRoute } from '@engines/coach/coach'
import { TARGET_SCHOOLS_CATALOG } from '@engines/exam/LGSScoreEstimator'
import { studentService } from '@engines/student/StudentService'
import { SUBJECTS } from '@core/constants/subjects'
import type { StudentProfile } from '@core/types'
import { cn } from '@utils/cn'

const MINUTES = [15, 30, 45, 60]
const skipKey = (id: string) => `sk_level_skip_${id}`
const isSkipped = (id: string) => { try { return localStorage.getItem(skipKey(id)) === new Date().toDateString() } catch { return false } }

const primary = 'inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-b from-[var(--color-primary-500)] to-[var(--color-primary-600)] text-white text-sm font-bold hover:brightness-105 active:scale-[0.98] transition-all'

/** Günün planı ve her adımın nedeni. Plan kurulamazsa eski kart (fallback) gösterilir. */
export function CoachCard({ fallback }: { fallback: ReactNode }) {
  const navigate = useNavigate()
  const profile = useStudentStore((s) => s.profile)
  const todayTask = useStudentStore((s) => s.todayTask)
  const [view, setView] = useState<CoachView | 'error' | null>(null)
  const [editing, setEditing] = useState(false)
  const [skipped, setSkipped] = useState(() => !!profile && isSkipped(profile.id))

  const [reload, setReload] = useState(0)

  const taskId = todayTask?.id
  useEffect(() => {
    if (!profile) return
    let alive = true
    loadCoach(profile, useStudentStore.getState().todayTask).then((v) => alive && setView(v), () => alive && setView('error'))
    return () => { alive = false }
  }, [profile, taskId, reload])

  if (!profile || view === 'error') return fallback
  if (!view) return <div aria-hidden className="h-40 rounded-2xl animate-pulse bg-[var(--bg-surface)] border border-[var(--border-default)]" />

  async function save(patch: Partial<StudentProfile>) {
    await studentService.updateProfile(profile!.id, patch)
  }

  if (view.levelTestIds) {
    if (skipped) return fallback
    return (
      <Frame>
        <Title>Önce seni tanıyalım</Title>
        <p className="text-sm text-[var(--text-secondary)] mt-1">
          {view.levelTestIds.length} kısa soru çöz. Koçun hangi konuda iyi, hangisinde eksik olduğunu görsün ve planını ona göre kursun. Not yok, süre sınırı yok.
        </p>
        <div className="flex flex-col sm:flex-row gap-2 mt-4">
          <button className={primary} onClick={() => navigate(`/quiz/level_test?mode=level_test&questionIds=${(view.levelTestIds ?? []).join(',')}`)}>
            Seviye testine başla <ArrowRight size={15} />
          </button>
          <button
            className="px-4 py-3 rounded-xl text-sm font-semibold text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] transition-colors"
            onClick={() => { try { localStorage.setItem(skipKey(profile.id), new Date().toDateString()) } catch { /* yalnızca bu görünüm */ } setSkipped(true) }}
          >
            Bugün değil
          </button>
        </div>
      </Frame>
    )
  }

  const main = view.steps.filter((s) => !s.optional)
  if (!main.length) return fallback
  const next = view.steps.find((s) => !s.done && !s.optional)
  const doneCount = main.filter((s) => s.done).length

  return (
    <Frame>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <Title>{next ? 'Bugünkü planın' : 'Bugünkü plan tamam, eline sağlık!'}</Title>
          <p className="text-xs text-[var(--text-muted)] mt-1 tabular-nums">
            {doneCount}/{main.length} adım · yaklaşık {main.reduce((sum, s) => sum + s.minutes, 0)} dk
            {view.daysToExam !== null && <> · LGS&apos;ye {view.daysToExam} gün</>}
          </p>
        </div>
        <button
          aria-label="Planı ayarla" aria-expanded={editing} onClick={() => setEditing((v) => !v)}
          className="shrink-0 w-10 h-10 rounded-xl flex items-center justify-center text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] transition-colors"
        >
          <Settings2 size={17} />
        </button>
      </div>

      {editing && (
        <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-xl bg-[var(--bg-subtle)]">
          <Field label="Günlük süre">
            <select className={selectClass} value={profile.dailyGoalMinutes || 30} onChange={(e) => save({ dailyGoalMinutes: Number(e.target.value) })}>
              {MINUTES.map((m) => <option key={m} value={m}>{m} dakika</option>)}
            </select>
          </Field>
          {profile.grade === 8 && (
            <Field label="Hedef lise">
              <select className={selectClass} value={profile.targetSchool ?? ''} onChange={(e) => save({ targetSchool: e.target.value || undefined })}>
                <option value="">Seçilmedi</option>
                {TARGET_SCHOOLS_CATALOG.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </Field>
          )}
        </div>
      )}

      {view.eased && (
        <p className="mt-3 p-3 rounded-xl bg-[var(--bg-subtle)] text-xs text-[var(--text-secondary)] leading-relaxed">
          Son iki haftada çalıştığın günlerde ortalama {view.eased.perDay} soru çözdün. Bitirebileceğin bir plan olsun diye bugünü {view.eased.from} yerine {view.eased.to} dakikaya göre kurdum.{' '}
          <button className="font-bold underline underline-offset-2 text-[var(--color-primary-500)] py-1" onClick={() => { wantFullPlan(profile.id); setReload((n) => n + 1) }}>Tam planı göster</button>
        </p>
      )}

      <ol className="mt-4 space-y-2">
        {view.steps.map((s, i) => (
          <li key={i}>
            <button
              onClick={() => navigate(stepRoute(s))}
              className={cn(
                'w-full text-left flex items-start gap-3 p-3 rounded-xl border transition-colors bg-[var(--bg-surface)]',
                s === next ? 'border-[var(--color-primary-500)]' : 'border-[var(--border-default)] hover:border-[var(--color-primary-300)]',
                s.done && 'opacity-65'
              )}
            >
              <span className={cn(
                'shrink-0 w-7 h-7 rounded-full flex items-center justify-center text-xs font-black',
                s.done ? 'bg-emerald-500/15 text-emerald-600' : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)]'
              )}>
                {s.done ? <Check size={14} aria-label="Tamamlandı" /> : s.optional ? '+' : i + 1}
              </span>
              <span className="min-w-0 flex-1">
                <span className={cn('block text-sm font-bold text-[var(--text-primary)] leading-snug', s.done && 'line-through')}>{s.title}</span>
                <span className="block text-xs text-[var(--text-secondary)] mt-0.5 leading-relaxed">{s.reason}</span>
                <span className="block text-[11px] text-[var(--text-muted)] mt-1 tabular-nums">
                  {s.subjectCode && `${SUBJECTS[s.subjectCode].shortName} · `}{s.kind === 'lesson' && 'Konu anlatımı · '}{s.questions} soru · {s.minutes} dk
                </span>
              </span>
            </button>
          </li>
        ))}
      </ol>

      {!next && view.raise && (
        <div className="mt-3 p-3 rounded-xl bg-[var(--bg-subtle)] flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-[var(--text-secondary)]">Son iki haftadır planından fazlasını çözüyorsun.</p>
          <button className="text-xs font-bold px-3 py-2 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-default)] text-[var(--text-primary)]" onClick={() => save({ dailyGoalMinutes: view.raise! })}>
            Günlük süreyi {view.raise} dakika yap
          </button>
        </div>
      )}

      <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-xs text-[var(--text-muted)] leading-relaxed">
          {view.target
            ? view.target.reached
              ? `Son tam denemene göre ${view.target.name} hedefinin üzerindesin. Böyle devam.`
              : `Son tam denemene göre ${view.target.name} için yaklaşık ${view.target.netGap} net daha gerekiyor (tahmini).`
            : view.daysToExam !== null ? PHASE_LABEL[phaseFor(view.daysToExam)] : 'Plan her gün son sonuçlarına göre yenilenir.'}
        </p>
        <button className={cn(primary, 'shrink-0')} onClick={() => navigate(next ? stepRoute(next) : '/quiz/adaptive')}>
          {next ? (doneCount ? 'Devam et' : 'Hemen başla') : 'Biraz daha çöz'} <ArrowRight size={15} />
        </button>
      </div>

      <button onClick={() => navigate('/karne')} className="mt-3 pt-3 w-full border-t border-[var(--border-default)] flex items-center gap-2 text-left text-sm font-bold text-[var(--text-primary)] hover:text-[var(--color-primary-500)] transition-colors">
        <ClipboardList size={16} className="shrink-0 text-[var(--color-primary-500)]" />
        <span className="flex-1">{view.reportReady ? 'Geçen haftanın karnesi hazır' : 'Haftalık karnen'}</span>
        <ArrowRight size={15} />
      </button>
    </Frame>
  )
}

const selectClass = 'mt-1 w-full text-sm font-semibold px-3 py-2.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-default)] text-[var(--text-primary)]'

function Frame({ children }: { children: ReactNode }) {
  return (
    <section
      aria-label="Koçun"
      className="rounded-2xl p-4 sm:p-5 border border-[var(--color-primary-500)]/30"
      style={{ background: 'linear-gradient(135deg, rgba(99,102,241,0.12) 0%, rgba(139,92,246,0.06) 100%)', boxShadow: 'var(--shadow-card)' }}
    >
      <p className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--color-primary-500)] mb-1"><Compass size={13} /> Koçun</p>
      {children}
    </section>
  )
}

function Title({ children }: { children: ReactNode }) {
  return <h2 className="text-lg sm:text-xl font-black text-[var(--text-primary)] leading-snug" style={{ fontFamily: 'var(--font-display)' }}>{children}</h2>
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="block text-xs font-semibold text-[var(--text-secondary)]">{label}{children}</label>
}
