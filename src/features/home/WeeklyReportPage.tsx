import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowDownRight, ArrowLeft, ArrowRight, ArrowUpRight, CheckCircle2, Eye, Flag, Minus } from 'lucide-react'
import { useStudentStore } from '@app/stores/studentStore'
import { loadWeeklyReports } from '@engines/coach/coachData'
import { ratePercent, type TopicOutcome, type Verdict, type WeeklyReport } from '@engines/coach/weeklyReport'
import { FullscreenLoader } from '@components/ui/FullscreenLoader'
import { cn } from '@utils/cn'

type Which = 'current' | 'last'
const box = 'rounded-2xl p-4 sm:p-5 bg-[var(--bg-surface)] border border-[var(--border-default)]'
const day = (d: Date) => d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' })

export default function WeeklyReportPage() {
  const navigate = useNavigate()
  const profile = useStudentStore((s) => s.profile)
  const [reports, setReports] = useState<{ current: WeeklyReport | null; last: WeeklyReport | null } | 'error' | null>(null)
  const [which, setWhich] = useState<Which>('current')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!profile) return
    let alive = true
    loadWeeklyReports(profile).then((r) => {
      if (!alive) return
      setReports(r)
      // Hafta başında biten haftanın karnesi öne çıkar
      setWhich(r.last && (!r.current || [1, 2].includes(new Date().getDay())) ? 'last' : 'current')
    }, () => alive && setReports('error'))
    return () => { alive = false }
  }, [profile, attempt])

  if (!profile || !reports) return <FullscreenLoader message="Karnen hazırlanıyor..." />
  const report = reports === 'error' ? null : reports[which]

  return (
    <div className="p-4 md:p-6 max-w-2xl mx-auto pb-24 lg:pb-8">
      <button onClick={() => navigate('/home')} className="inline-flex items-center gap-1.5 -ml-2 px-2 py-2 rounded-xl text-sm font-semibold text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] transition-colors">
        <ArrowLeft size={16} /> Ana sayfa
      </button>
      <h1 className="text-3xl font-black text-[var(--text-primary)] tracking-tight mt-1" style={{ fontFamily: 'var(--font-display)' }}>Haftalık karnen</h1>

      {reports === 'error' ? (
        <div className={cn(box, 'mt-5')}>
          <p className="text-sm text-[var(--text-primary)]">Karnen yüklenemedi. İnternet bağlantını kontrol edip yeniden dene.</p>
          <button onClick={() => { setReports(null); setAttempt((n) => n + 1) }} className="mt-3 px-4 py-2.5 rounded-xl bg-[var(--color-primary-600)] text-white text-sm font-bold">Yeniden dene</button>
        </div>
      ) : (
        <>
          <div role="group" aria-label="Hafta seçimi" className="mt-4 inline-flex p-1 rounded-xl bg-[var(--bg-subtle)]">
            {([['current', 'Bu hafta'], ['last', 'Geçen hafta']] as Array<[Which, string]>).map(([id, label]) => (
              <button
                key={id} aria-pressed={which === id} onClick={() => setWhich(id)}
                className={cn('px-4 py-2 rounded-lg text-sm font-bold transition-colors', which === id ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm' : 'text-[var(--text-muted)]')}
              >
                {label}
              </button>
            ))}
          </div>
          {report ? <Report report={report} which={which} /> : (
            <div className={cn(box, 'mt-4')}>
              <p className="font-bold text-[var(--text-primary)]">{which === 'current' ? 'Bu hafta henüz soru çözmedin' : 'Geçen hafta soru çözmemişsin'}</p>
              <p className="text-sm text-[var(--text-secondary)] mt-1">{which === 'current' ? 'İlk testini bitirince karnen burada oluşur.' : 'Bu haftanın karnesi, çözmeye başlayınca dolacak.'}</p>
              <button onClick={() => navigate('/home')} className="mt-3 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--color-primary-600)] text-white text-sm font-bold">Bugünkü planına git <ArrowRight size={15} /></button>
            </div>
          )}
        </>
      )}
    </div>
  )
}

function Report({ report: r, which }: { report: WeeklyReport; which: Which }) {
  const compared = which === 'current' ? 'geçen hafta bugüne kadar' : 'önceki hafta'
  const cells: Array<[string, string, string]> = [
    ['Soru', `${r.current.questions}`, `${r.previous.questions}`],
    ['Doğru oranı', `%${r.current.accuracy}`, r.previous.accuracy === null ? '–' : `%${r.previous.accuracy}`],
    ['Çalışılan gün', `${r.current.days}`, `${r.previous.days}`],
    ['Süre', `${r.current.minutes} dk`, `${r.previous.minutes} dk`],
  ]
  return (
    <div className="mt-4 space-y-4">
      <section className={box} aria-label="Haftanın sayıları">
        <p className="text-xs text-[var(--text-muted)]">{day(r.start)} – {day(r.end)}</p>
        <dl className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-4">
          {cells.map(([label, value, before]) => (
            <div key={label}>
              <dt className="text-xs font-semibold text-[var(--text-secondary)]">{label}</dt>
              <dd className="text-2xl font-black text-[var(--text-primary)] tabular-nums">{value}</dd>
              <dd className="text-[11px] text-[var(--text-muted)] tabular-nums">{compared}: {before}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="rounded-2xl p-4 sm:p-5 border border-[var(--color-primary-500)]/30 bg-[var(--color-primary-500)]/10" aria-label="Sıradaki hedefin">
        <h2 className="flex items-center gap-1.5 text-xs font-bold text-[var(--color-primary-500)]"><Flag size={13} /> Sıradaki hedefin</h2>
        <p className="mt-1 font-bold text-[var(--text-primary)] leading-snug">{r.goal}</p>
      </section>

      <Lines title="İyi gidenler" icon={<CheckCircle2 size={16} className="text-emerald-600" />} lines={r.good} empty="Henüz öne çıkan bir ilerleme görünmüyor. Düzenli çalıştıkça burası dolacak." />
      {r.watch.length > 0 && <Lines title="Dikkat edilecekler" icon={<Eye size={16} className="text-amber-600" />} lines={r.watch} />}

      {r.outcomes.length > 0 && (
        <section className={box} aria-label="Çalıştığın konular ne kadar ilerledi?">
          <h2 className="text-sm font-black text-[var(--text-primary)]">Çalıştığın konular ne kadar ilerledi?</h2>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">Karnedeki haftadan önceki 30 günle karşılaştırma</p>
          <ul className="mt-3 divide-y divide-[var(--border-default)]">{r.outcomes.map((o) => <Outcome key={o.topicId} o={o} />)}</ul>
        </section>
      )}
    </div>
  )
}

const VERDICT: Record<Verdict, { label: string; icon: typeof Minus; tone: string }> = {
  better: { label: 'İlerledi', icon: ArrowUpRight, tone: 'text-emerald-600' },
  same: { label: 'Değişmedi', icon: Minus, tone: 'text-[var(--text-muted)]' },
  worse: { label: 'Geriledi', icon: ArrowDownRight, tone: 'text-rose-600' },
}

function Outcome({ o }: { o: TopicOutcome }) {
  const v = VERDICT[o.verdict]
  return (
    <li className="py-3 first:pt-0 last:pb-0">
      <div className="flex items-start justify-between gap-3">
        <p className="min-w-0 text-sm font-bold text-[var(--text-primary)] leading-snug">{o.name}</p>
        <span className={cn('shrink-0 inline-flex items-center gap-1 text-xs font-bold', v.tone)}><v.icon size={14} aria-hidden /> {v.label}</span>
      </div>
      <p className="text-xs text-[var(--text-secondary)] mt-0.5 tabular-nums">
        Önce {o.before.answered} soruda %{ratePercent(o.before)}, o hafta {o.after.answered} soruda %{ratePercent(o.after)} doğru
      </p>
      <p className="text-xs text-[var(--text-muted)] mt-0.5">{o.note}</p>
    </li>
  )
}

function Lines({ title, icon, lines, empty }: { title: string; icon: React.ReactNode; lines: string[]; empty?: string }) {
  return (
    <section className={box} aria-label={title}>
      <h2 className="flex items-center gap-2 text-sm font-black text-[var(--text-primary)]">{icon} {title}</h2>
      {lines.length
        ? <ul className="mt-2 space-y-1.5">{lines.map((l) => <li key={l} className="text-sm text-[var(--text-secondary)] leading-relaxed">{l}</li>)}</ul>
        : <p className="mt-2 text-sm text-[var(--text-muted)]">{empty}</p>}
    </section>
  )
}
