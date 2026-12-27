import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { ClipboardList, KeyRound, Megaphone, School, ShieldCheck, Trophy } from 'lucide-react'
import { Card } from '@components/ui/Card'
import { Button } from '@components/ui/Button'
import { useStudentStore } from '@app/stores/studentStore'
import { unreadSchoolRefs, useNotificationStore } from '@app/stores/notificationStore'
import { clearSchoolLicenseCache } from '@engines/license/schoolLicense'
import { schoolApi, type StudentHome } from './schoolApi'
import { AnalysisCard } from './AnalysisCard'
import { LiveExamCard } from './LiveExamCard'
import { insightApi } from './insightApi'
import { staffApi } from './staffApi'
import { formatDate, num } from './schoolUtils'
import { StudentHomeSections } from './StudentHomeSections'
import { ConfirmButton, Field, Hero, Notice, StatTile, inputClass } from './ui'
import { useAction, useAsync } from './useAsync'

/** /okulum — öğrencinin okul koduyla katıldığı sayfa */
export default function MySchoolPage() {
  const studentId = useStudentStore((s) => s.profile?.id)
  if (!studentId) return null
  return <Enrollment key={studentId} studentId={studentId} />
}

/** Sayfa açıkken okul bildirimlerini okundu sayar; hangilerinin yeni olduğunu sayfadan çıkana dek hatırlar. */
function useFreshItems(studentId: string, ready: boolean): ReadonlySet<string> {
  const unread = useNotificationStore((s) => unreadSchoolRefs(s.notifications, studentId).join(','))
  const [fresh, setFresh] = useState<ReadonlySet<string>>(new Set())
  useEffect(() => {
    if (!ready || !unread) return
    setFresh((old) => new Set([...old, ...unread.split(',')]))
    useNotificationStore.getState().markSchoolRead(studentId)
  }, [ready, unread, studentId])
  return fresh
}

function Enrollment({ studentId }: { studentId: string }) {
  const { data, error, reload } = useAsync(async () => {
    const [enrollment, home, tests, analysis] = await Promise.all([
      schoolApi.myEnrollment(studentId), schoolApi.studentHome(studentId), staffApi.myTests(studentId).catch(() => []),
      insightApi.mine(studentId).catch(() => null),
    ])
    return enrollment && { ...enrollment, home, tests, analysis }
  }, studentId)
  const action = useAction()
  const [code, setCode] = useState('')
  const [consent, setConsent] = useState(false)
  const fresh = useFreshItems(studentId, Boolean(data?.home))
  const location = useLocation()
  const targetId = new URLSearchParams(location.search).get('id')
  const loaded = Boolean(data?.home)

  // Bildirimden gelindiyse ilgili kayda kaydır; aynı bildirime yeniden basılınca da çalışır (location.key)
  useEffect(() => {
    if (loaded && targetId) document.getElementById(`okul-${targetId}`)?.scrollIntoView({ block: 'center', behavior: 'smooth' })
  }, [loaded, targetId, location.key])

  const act = async (fn: () => Promise<unknown>) => {
    if (await action.run(fn)) {
      clearSchoolLicenseCache()
      reload()
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      {data
        ? <Hero icon={School} eyebrow="Okulum" title={data.school_name}
            details={[data.class_name, data.is_licensed ? `${data.edition.toUpperCase()} paket` : 'Okul lisansı aktif değil', ...(data.is_licensed ? [`Bitiş ${formatDate(data.expires_at)}`] : [])]} />
        : <Hero icon={School} eyebrow="Okul" title="Okulum" details={['Ödevlerin, denemelerin ve duyuruların tek yerde']} />}

      {(action.error ?? error) && <Notice kind="error">{action.error ?? error}</Notice>}
      {data === undefined && !error && <p className="text-sm text-(--text-muted)">Yükleniyor…</p>}

      {data?.home?.needs_consent && (
        <Card>
          <p className="mb-3 text-sm text-(--text-primary)">Okulunla paylaşılan veriler genişledi. Öğretmeninin ayrıntılı takibi için velinin onayını yenile.</p>
          <ConsentCheck checked={consent} onChange={setConsent} />
          <Button size="sm" className="mt-3" loading={action.busy} disabled={!consent} onClick={() => void act(() => schoolApi.renewConsent(studentId))}>Onayı yenile</Button>
        </Card>
      )}

      {data?.home && (
        <>
          <LiveExamCard studentId={studentId} targetId={targetId} />
          <Summary home={data.home} />
          <StudentHomeSections studentId={studentId} home={data.home} tests={data.tests} tasks={data.analysis?.tasks ?? []} fresh={fresh} targetId={targetId} />
          {data.analysis && !data.home.needs_consent && <AnalysisCard studentId={studentId} analysis={data.analysis} onChanged={reload} />}
        </>
      )}

      {data && (
        <Card>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <ShieldCheck size={22} className="hidden shrink-0 text-emerald-500 sm:block" />
            <p className="flex-1 text-sm text-(--text-secondary)">
              Okul yöneticin ve sınıf öğretmenin tüm çalışma verilerini görebilir: testlerin, denemelerin, konu hakimiyetin, çalışma günlerin, ödevlerin ve yanlış yaptığın sorular. E-postanı, velinin bilgilerini ve hesap ayarlarını göremezler.
            </p>
            <ConfirmButton label="Okuldan ayrıl" confirmLabel="Ayrılmak istediğine emin misin?" disabled={action.busy}
              onConfirm={() => void act(() => schoolApi.leave(studentId))} />
          </div>
        </Card>
      )}

      {data === null && (
        <Card className="mx-auto max-w-xl" padding="lg">
          <div className="mb-5 flex items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-indigo-500/15"><KeyRound size={20} className="text-indigo-500" /></span>
            <div>
              <h2 className="font-black text-(--text-primary)">Okuluna katıl</h2>
              <p className="text-sm text-(--text-muted)">Okulunun verdiği öğrenci kodunu gir.</p>
            </div>
          </div>
          <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); void act(() => schoolApi.join(code, studentId, consent)) }}>
            <Field label="Öğrenci kodu">
              <input className={inputClass} required placeholder="OGR-…" autoComplete="off" value={code} onChange={(e) => setCode(e.target.value)} />
            </Field>
            <ConsentCheck checked={consent} onChange={setConsent} />
            <p className="text-xs text-(--text-muted)">İstediğin zaman bu sayfadan ayrılabilirsin. Hesabın ve geçmişin sende kalır.</p>
            <Button type="submit" fullWidth loading={action.busy} disabled={!consent}>Okula katıl</Button>
          </form>
        </Card>
      )}
    </div>
  )
}

function Summary({ home }: { home: StudentHome }) {
  const now = new Date()
  return (
    <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
      <StatTile icon={ClipboardList} tone="indigo" label="Bekleyen ödev" value={num(home.assignments.filter((a) => !a.done_at).length)} />
      <StatTile icon={Trophy} tone="amber" label="Girilecek deneme" value={num(home.exams.filter((e) => !e.attempt_id && new Date(e.ends_at) > now).length)} />
      <StatTile icon={Megaphone} tone="emerald" label="Duyuru" value={num(home.announcements.length)} />
    </div>
  )
}

function ConsentCheck({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-start gap-2.5 text-sm text-(--text-secondary)">
      <input type="checkbox" className="mt-0.5 w-4 h-4 shrink-0 accent-indigo-500" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>
        Velimin onayı var: tüm çalışma verilerim (testlerim, denemelerim, konu hakimiyetim, çalışma günlerim, ödevlerim ve yanlış yaptığım sorular) okul yöneticim ve sınıf öğretmenimle paylaşılabilir.
      </span>
    </label>
  )
}
