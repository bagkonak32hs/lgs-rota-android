import { useState } from 'react'
import { FileText, Send } from 'lucide-react'
import { Button } from '@components/ui/Button'
import { Card } from '@components/ui/Card'
import { AttentionBadge } from './FindingList'
import { analyse } from './insights'
import { insightApi, type ReportForm, type ReportSnapshot } from './insightApi'
import { classReport } from './report'
import { ReportBody } from './ReportBody'
import { Field, Heading, Notice, inputClass } from './ui'
import { useAction } from './useAsync'

const EMPTY: ReportForm = { successes: '', concerns: '', requests: '', urgent: false, students: {} }

/** Öğretmen raporu önce hazırlar ve görür, değerlendirmesini ekleyip yöneticiye iletir. */
export function SendReport({ classId, className, schoolName }: { classId: string; className: string; schoolName: string }) {
  const { busy, error, run } = useAction()
  const [preview, setPreview] = useState<ReportSnapshot | null>(null)
  const [note, setNote] = useState('')
  const [form, setForm] = useState<ReportForm>(EMPTY)
  const [sent, setSent] = useState(false)
  const set = (patch: Partial<ReportForm>) => setForm((old) => ({ ...old, ...patch }))

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!await run(() => insightApi.sendReport(classId, note, form))) return
    setNote('')
    setForm(EMPTY)
    setPreview(null)
    setSent(true)
  }

  if (!preview) {
    return (
      <Card>
        <Heading>Sınıf raporunu yöneticiye ilet</Heading>
        <div className="space-y-3">
          {error && <Notice kind="error">{error}</Notice>}
          {sent && <Notice kind="success">Rapor okul yöneticisine iletildi. Okunduğunu ve yanıtını Raporlarım bölümünden görürsünüz.</Notice>}
          <p className="text-sm text-(--text-muted)">Sınıf özeti, öğrenci analizi, denemeler, zayıf konular ve ödevler sizin için hazırlanır. Göndermeden önce görür ve değerlendirmenizi eklersiniz.</p>
          <Button size="sm" loading={busy} leftIcon={<FileText size={15} />} onClick={() => { setSent(false); void run(async () => setPreview(await insightApi.reportPreview(classId))) }}>Raporu hazırla</Button>
        </div>
      </Card>
    )
  }

  const students = analyse(preview.students.filter((s) => s.joined))
  return (
    <div className="space-y-4 lg:col-span-2">
      <Card>
        <Heading>{className} raporu: değerlendirmeniz</Heading>
        <form onSubmit={submit} className="space-y-3.5">
          <Field label="Genel not (isteğe bağlı)">
            <textarea className={inputClass} rows={2} maxLength={2000} value={note} onChange={(e) => setNote(e.target.value)} />
          </Field>
          <div className="grid gap-3 lg:grid-cols-3">
            <Field label="Olumlu gelişmeler"><textarea className={inputClass} rows={3} maxLength={2000} value={form.successes} onChange={(e) => set({ successes: e.target.value })} /></Field>
            <Field label="Endişeler"><textarea className={inputClass} rows={3} maxLength={2000} value={form.concerns} onChange={(e) => set({ concerns: e.target.value })} /></Field>
            <Field label="Yönetimden beklediğiniz"><textarea className={inputClass} rows={3} maxLength={2000} value={form.requests} onChange={(e) => set({ requests: e.target.value })} /></Field>
          </div>
          {students.length > 0 && (
            <details className="rounded-xl border border-(--border-default) p-3.5">
              <summary className="cursor-pointer text-sm font-semibold text-(--text-primary)">Öğrencilere özel not ekle ({Object.values(form.students).filter((x) => x.trim()).length})</summary>
              <ul className="mt-3 max-h-96 space-y-3 overflow-y-auto pr-1">
                {students.map((s) => (
                  <li key={s.record_id} className="space-y-1.5">
                    <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-(--text-primary)">{s.full_name}<AttentionBadge value={s.attention} /></p>
                    {s.list[0] && <p className="text-xs text-(--text-muted)">{s.list[0].title}</p>}
                    <input className={inputClass} aria-label={`${s.full_name} için not`} maxLength={500} value={form.students[s.record_id] ?? ''}
                      onChange={(e) => set({ students: { ...form.students, [s.record_id]: e.target.value } })} />
                  </li>
                ))}
              </ul>
            </details>
          )}
          <label className="flex items-center gap-2.5 text-sm text-(--text-primary)">
            <input type="checkbox" className="h-4 w-4 accent-indigo-500" checked={form.urgent} onChange={(e) => set({ urgent: e.target.checked })} />
            Öncelikli olarak işaretle
          </label>
          {error && <Notice kind="error">{error}</Notice>}
          <div className="flex flex-wrap gap-2">
            <Button type="submit" loading={busy} leftIcon={<Send size={15} />}>Yöneticiye ilet</Button>
            <Button type="button" variant="ghost" disabled={busy} onClick={() => setPreview(null)}>Vazgeç</Button>
          </div>
        </form>
      </Card>
      <h3 className="text-sm font-bold text-(--text-primary)">Yöneticinin göreceği rapor</h3>
      <ReportBody report={classReport(schoolName, className, new Date().toISOString(), {
        ...preview, note, teacher: { ...form },
        students: preview.students.map((s) => ({ ...s, teacher_note: form.students[s.record_id]?.trim() || undefined })),
      })} />
    </div>
  )
}
