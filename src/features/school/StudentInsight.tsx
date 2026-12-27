import { Lightbulb, Lock } from 'lucide-react'
import { Card } from '@components/ui/Card'
import { FindingList } from './FindingList'
import { findings, hasEnoughData, taskEffect, MIN_ANSWERS } from './insights'
import { insightApi, type StudentTask } from './insightApi'
import { formatDate, num } from './schoolUtils'
import { ConfirmButton, DataTable, EmptyState, Heading, Notice } from './ui'
import { useAction, useAsync } from './useAsync'

/** Öğretmen ve yönetici için tek öğrencinin analizi, önerileri ve kişisel görevleri. */
export function StudentInsight({ recordId, canWrite = true }: { recordId: string; canWrite?: boolean }) {
  const { data, error, reload } = useAsync(() => insightApi.student(recordId), recordId)
  if (error && !data) return <Notice kind="error">{error}</Notice>
  if (!data) return <p className="text-sm text-(--text-muted)">Yükleniyor…</p>
  if (!data.facts) {
    return <EmptyState icon={Lock}>Bu öğrenci çalışma analizini henüz paylaşmıyor. Öğrenci, Okulum sayfasından veli onayıyla açabilir.</EmptyState>
  }
  const list = findings(data.facts)
  return (
    <div className="space-y-4">
      {!hasEnoughData(data.facts) && (
        <Notice kind="info">Son 30 günde {data.facts.answered} soru çözülmüş. Hız ve eğilim yorumları için en az {MIN_ANSWERS} soru gerekir.</Notice>
      )}
      {list.length === 0
        ? <EmptyState icon={Lightbulb}>Dikkat çeken bir durum yok.</EmptyState>
        : <FindingList list={list} recordId={canWrite ? recordId : undefined} onTaskCreated={reload} />}
      <p className="text-xs text-(--text-muted)">Bu yorumlar uygulamadaki çalışma verisinden çıkarılan tahminlerdir. Karar vermeden önce öğrenciyle konuşun.</p>
      {data.tasks.length > 0 && <Tasks tasks={data.tasks} canWrite={canWrite} onChanged={reload} />}
    </div>
  )
}

function Tasks({ tasks, canWrite, onChanged }: { tasks: StudentTask[]; canWrite: boolean; onChanged: () => void }) {
  const { busy, error, run } = useAction()
  return (
    <Card>
      <Heading>Kişisel görevler</Heading>
      {error && <Notice kind="error">{error}</Notice>}
      <DataTable head={['Konu', 'Son gün', 'Çözülen', 'Etkisi', '']} numeric={[2]} empty=""
        rows={tasks.map((t) => ({
          key: t.id,
          cells: [t.topic_name, formatDate(t.due_at), `${num(t.answered)} / ${num(t.target)}`, taskEffect(t),
            canWrite ? <ConfirmButton key="s" label="Sil" confirmLabel="Görev silinsin mi?" disabled={busy}
              onConfirm={() => void run(() => insightApi.deleteTask(t.id)).then((ok) => { if (ok) onChanged() })} /> : ''],
        }))} />
    </Card>
  )
}
