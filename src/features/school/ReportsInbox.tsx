import { useState } from 'react'
import { ArrowLeft } from 'lucide-react'
import { Card } from '@components/ui/Card'
import { Button } from '@components/ui/Button'
import { schoolApi, type SchoolSummary, type SentReport } from './schoolApi'
import { formatDateTime } from './schoolUtils'
import { classReport } from './report'
import { ReportButtons } from './ReportButtons'
import { insightApi, type ReportReply, type ReportSnapshot } from './insightApi'
import { ReportBody } from './ReportBody'
import { ConfirmButton, Field, Heading, Notice, inputClass } from './ui'
import { useAction, useAsync } from './useAsync'

/** Öğretmenlerin ilettiği sınıf raporları. Rapor, gönderildiği andaki verileri gösterir. */
export function ReportsInbox({ school, reports, error, onChanged }: {
  school: SchoolSummary
  reports: SentReport[] | undefined
  error: string | undefined
  onChanged: () => void
}) {
  const [openId, setOpenId] = useState<string | null>(null)
  const action = useAction()
  const replies = useAsync(() => insightApi.replies(school.id).catch(() => []), school.id)
  const open = reports?.find((r) => r.id === openId)

  function openReport(r: SentReport) {
    setOpenId(r.id)
    if (!r.read_at) void action.run(() => schoolApi.markReportRead(r.id)).then((ok) => { if (ok) onChanged() })
  }

  if (open) {
    const build = () => classReport(school.name, open.class_name, open.created_at, { ...open.snapshot, note: open.note })
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="ghost" size="sm" leftIcon={<ArrowLeft size={16} />} onClick={() => setOpenId(null)}>Raporlar</Button>
          <h3 className="flex-1 font-black text-(--text-primary)">{open.class_name} sınıf raporu</h3>
          <ReportButtons build={build} />
          <ConfirmButton label="Sil" confirmLabel="Rapor silinsin mi?" disabled={action.busy}
            onConfirm={() => void action.run(() => schoolApi.deleteReport(open.id)).then((ok) => { if (ok) { setOpenId(null); onChanged() } })} />
        </div>
        {action.error && <Notice kind="error">{action.error}</Notice>}
        <p className="text-sm text-(--text-muted)">{open.author_name}, {formatDateTime(open.created_at)} tarihinde iletti.</p>
        <ReportBody report={build()} />
        {replies.data && <Reply key={open.id} reportId={open.id} reply={replies.data.find((r) => r.report_id === open.id)} onSaved={replies.reload} />}
      </div>
    )
  }

  return (
    <Card>
      <Heading>Öğretmenlerden gelen raporlar</Heading>
      {error && <Notice kind="error">{error}</Notice>}
      {!reports && !error && <p className="text-sm text-(--text-muted)">Yükleniyor…</p>}
      {reports?.length === 0 && <p className="text-sm text-(--text-muted)">Öğretmenler sınıf raporu ilettiğinde burada görünür.</p>}
      <ul className="divide-y divide-(--border-subtle)">
        {reports?.map((r) => (
          <li key={r.id}>
            <button type="button" onClick={() => openReport(r)} className="w-full flex items-center gap-3 py-3 text-left">
              <span className="flex-1 min-w-0">
                <span className="block text-sm font-bold text-(--text-primary)">{r.class_name} · {r.author_name}</span>
                <span className="block text-xs text-(--text-muted) truncate">{formatDateTime(r.created_at)}{r.note ? ` · ${r.note}` : ''}</span>
              </span>
              {(r.snapshot as ReportSnapshot).teacher?.urgent && <span className="shrink-0 rounded-lg bg-rose-500/15 px-2 py-0.5 text-xs font-bold text-(--text-primary)">Öncelikli</span>}
              {!r.read_at && <span className="shrink-0 rounded-lg bg-indigo-600 px-2 py-0.5 text-xs font-bold text-white">Yeni</span>}
            </button>
          </li>
        ))}
      </ul>
    </Card>
  )
}

/** Yöneticinin rapora yanıtı; öğretmen Raporlarım bölümünde görür. */
function Reply({ reportId, reply, onSaved }: { reportId: string; reply: ReportReply | undefined; onSaved: () => void }) {
  const [body, setBody] = useState(reply?.body ?? '')
  const [saved, setSaved] = useState(false)
  const { busy, error, run } = useAction()
  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setSaved(false)
    if (await run(() => insightApi.reply(reportId, body))) { setSaved(true); onSaved() }
  }
  return (
    <Card>
      <Heading>Öğretmene yanıt</Heading>
      <form onSubmit={submit} className="space-y-3">
        {error && <Notice kind="error">{error}</Notice>}
        {saved && <Notice kind="success">Yanıtınız öğretmene iletildi.</Notice>}
        {reply && !saved && <p className="text-xs text-(--text-muted)">{reply.author_name}, {formatDateTime(reply.created_at)} tarihinde yanıtladı. Metni değiştirip yeniden gönderebilirsiniz.</p>}
        <Field label="Yanıtınız">
          <textarea className={inputClass} rows={3} required maxLength={2000} value={body} onChange={(e) => setBody(e.target.value)} />
        </Field>
        <Button type="submit" size="sm" loading={busy}>Yanıtı gönder</Button>
      </form>
    </Card>
  )
}
