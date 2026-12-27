import { useState } from 'react'
import { ArrowLeft, FileText } from 'lucide-react'
import { Button } from '@components/ui/Button'
import { Card } from '@components/ui/Card'
import { insightApi } from './insightApi'
import { classReport } from './report'
import { ReportBody } from './ReportBody'
import { ReportButtons } from './ReportButtons'
import type { SchoolSummary } from './schoolApi'
import { formatDateTime } from './schoolUtils'
import { EmptyState, Heading, Notice } from './ui'
import { useAsync } from './useAsync'

/** Öğretmenin ilettiği raporlar: okundu mu, yönetici ne yanıtladı. */
export function SentReports({ school }: { school: SchoolSummary }) {
  const { data, error } = useAsync(() => insightApi.sentReports(school.id), school.id)
  const [openId, setOpenId] = useState<string | null>(null)
  const open = data?.find((r) => r.id === openId)

  if (open) {
    const build = () => classReport(school.name, open.class_name, open.created_at, { ...open.snapshot, note: open.note })
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="ghost" size="sm" leftIcon={<ArrowLeft size={16} />} onClick={() => setOpenId(null)}>Raporlarım</Button>
          <h3 className="flex-1 font-black text-(--text-primary)">{open.class_name} sınıf raporu</h3>
          <ReportButtons build={build} />
        </div>
        <p className="text-sm text-(--text-muted)">{formatDateTime(open.created_at)} tarihinde ilettiniz. {open.read_at ? `${formatDateTime(open.read_at)} tarihinde okundu.` : 'Henüz okunmadı.'}</p>
        {open.reply && (
          <Card className="border-emerald-500/40">
            <Heading>Yöneticinin yanıtı</Heading>
            <p className="text-sm whitespace-pre-wrap break-words text-(--text-primary)">{open.reply}</p>
            <p className="mt-2 text-xs text-(--text-muted)">{open.reply_author}{open.reply_at && `, ${formatDateTime(open.reply_at)}`}</p>
          </Card>
        )}
        <ReportBody report={build()} />
      </div>
    )
  }
  return (
    <Card>
      <Heading>Yöneticiye ilettiğiniz raporlar</Heading>
      {error && <Notice kind="error">{error}</Notice>}
      {!data && !error && <p className="text-sm text-(--text-muted)">Yükleniyor…</p>}
      {data?.length === 0 && <EmptyState icon={FileText}>Henüz rapor iletmediniz. Sınıf sayfasının altındaki “Raporu hazırla” ile başlayın.</EmptyState>}
      <ul className="divide-y divide-(--border-subtle)">
        {data?.map((r) => (
          <li key={r.id}>
            <button type="button" onClick={() => setOpenId(r.id)} className="flex w-full items-center gap-3 py-3 text-left">
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-bold text-(--text-primary)">{r.class_name}</span>
                <span className="block text-xs text-(--text-muted)">{formatDateTime(r.created_at)}</span>
              </span>
              <span className="shrink-0 rounded-full bg-(--bg-muted) px-2.5 py-0.5 text-xs font-bold text-(--text-primary)">{r.reply ? 'Yanıtlandı' : r.read_at ? 'Okundu' : 'Okunmadı'}</span>
            </button>
          </li>
        ))}
      </ul>
    </Card>
  )
}
