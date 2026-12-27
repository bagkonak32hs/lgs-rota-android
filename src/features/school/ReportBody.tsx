import { Card } from '@components/ui/Card'
import type { Report } from './report'
import { DataTable, Heading } from './ui'

/** Raporun notu ve tabloları; önizleme, gelen ve gönderilen raporlarda aynı görünür. */
export function ReportBody({ report }: { report: Report }) {
  return (
    <>
      {report.note && <Card><p className="text-sm text-(--text-primary) whitespace-pre-wrap break-words">{report.note}</p></Card>}
      {report.tables.map((t) => (
        <Card key={t.heading}>
          <Heading>{t.heading}</Heading>
          <DataTable head={t.rows[0]} rows={t.rows.slice(1).map((cells, i) => ({ key: String(i), cells }))} empty="Kayıt yok." />
        </Card>
      ))}
    </>
  )
}
