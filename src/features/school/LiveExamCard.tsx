import { useNavigate } from 'react-router-dom'
import { Radio } from 'lucide-react'
import { Card } from '@components/ui/Card'
import { Button } from '@components/ui/Button'
import { cn } from '@utils/cn'
import { liveApi } from './liveApi'
import { formatDateTime, num } from './schoolUtils'
import { useAsync, usePolling } from './useAsync'

/** Okulum sayfasındaki canlı sınavlar; öğretmen başlatınca öğrenci sayfayı yenilemeden görür. */
export function LiveExamCard({ studentId, targetId }: { studentId: string; targetId: string | null }) {
  const navigate = useNavigate()
  const { data, reload } = useAsync(() => liveApi.mine(studentId).catch(() => []), studentId)
  usePolling(reload, 20_000)
  if (!data?.length) return null
  return (
    <Card padding="none" className="p-4 sm:p-5">
      <h3 className="mb-3 flex items-center gap-2 font-black text-(--text-primary)"><Radio size={18} className="text-rose-500" />Canlı sınavlar</h3>
      <ul className="space-y-2.5">
        {data.map((e) => {
          const canEnter = e.status === 'waiting' || (e.status === 'running' && !e.submitted)
          return (
            <li key={e.id} id={`okul-${e.id}`} aria-current={e.id === targetId || undefined}
              className={cn('flex flex-col gap-3 rounded-2xl border bg-(--bg-subtle) p-3.5 sm:flex-row sm:items-center sm:p-4', e.id === targetId ? 'border-indigo-500 ring-2 ring-indigo-500/40' : 'border-(--border-default)')}>
              <div className="min-w-0 flex-1">
                <p className="font-bold break-words text-(--text-primary)">{e.title}</p>
                <p className="text-xs text-(--text-muted)">
                  {e.question_count} soru · {e.duration_minutes} dk{e.status === 'waiting' && e.planned_at && ` · ${formatDateTime(e.planned_at)}`}
                </p>
                <p className="mt-1 text-sm font-semibold text-(--text-primary)">
                  {e.status === 'running' ? (e.submitted ? 'Bitirdin, sonuçlar bekleniyor' : 'Sınav başladı')
                    : e.status === 'waiting' ? 'Öğretmenin başlatmasını bekliyor'
                    : e.joined ? `${num(e.net)} net · ${num(e.correct)} doğru, ${num(e.wrong)} yanlış, ${num(e.empty)} boş` : 'Katılmadın'}
                </p>
              </div>
              <Button size="sm" variant={canEnter ? 'primary' : 'secondary'} className="max-sm:w-full" onClick={() => navigate(`/okulum/sinav/${e.id}`)}>
                {canEnter ? (e.joined ? 'Devam et' : 'Sınava gir') : e.status === 'over' ? 'İncele' : 'Durum'}
              </Button>
            </li>
          )
        })}
      </ul>
    </Card>
  )
}
