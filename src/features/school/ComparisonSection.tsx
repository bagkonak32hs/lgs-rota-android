import { Card } from '@components/ui/Card'
import { schoolApi, type SchoolSummary } from './schoolApi'
import { formatDate, num, percent } from './schoolUtils'
import { ReportButtons } from './ReportButtons'
import { DataTable, Notice } from './ui'
import { useAsync } from './useAsync'

export function ComparisonSection({ school }: { school: SchoolSummary }) {
  const { data, error } = useAsync(() => schoolApi.comparison(school.id), school.id)
  if (error && !data) return <Notice kind="error">{error}</Notice>
  if (!data) return <p className="text-sm text-(--text-muted)">Yükleniyor…</p>

  const head = ['Sınıf', 'Katılan', 'Aktif (7 gün)', 'Test (30 gün)', 'Ort. net', 'Hakimiyet', 'Ödev tamamlama']
  const rows = data.map((c) => ({
    key: c.class_id,
    cells: [c.class_name, `${c.joined} / ${c.students}`, num(c.active_7d), num(c.quizzes_30d), num(c.avg_net), percent(c.mastery_avg), percent(c.assignment_done_pct)],
  }))
  return (
    <Card>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <h3 className="flex-1 text-sm font-bold text-(--text-primary)">Sınıf karşılaştırması</h3>
        <ReportButtons build={() => ({
          title: `${school.name} sınıf karşılaştırması`, subtitle: formatDate(new Date().toISOString()),
          tables: [{ heading: 'Sınıflar', rows: [head, ...rows.map((r) => r.cells)] }],
        })} />
      </div>
      <DataTable head={head} rows={rows} numeric={[1, 2, 3, 4, 5, 6]} empty="Karşılaştırmak için önce sınıf ekleyin." />
    </Card>
  )
}
