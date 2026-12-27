import { useState } from 'react'
import { AlertTriangle, Eye, Target, ThumbsUp } from 'lucide-react'
import { Button } from '@components/ui/Button'
import { cn } from '@utils/cn'
import { ATTENTION_LABEL, type Attention, type Finding } from './insights'
import { insightApi } from './insightApi'
import { dateInputValue, endOfDayIso } from './schoolUtils'
import { Field, Notice, inputClass } from './ui'
import { useAction } from './useAsync'

const LEVEL = {
  high: { icon: AlertTriangle, tone: 'bg-rose-500/15 text-rose-500' },
  mid: { icon: Eye, tone: 'bg-amber-500/15 text-amber-500' },
  good: { icon: ThumbsUp, tone: 'bg-emerald-500/15 text-emerald-500' },
}

const BADGE: Record<Attention, string> = {
  high: 'bg-rose-500/15', mid: 'bg-amber-500/15', ok: 'bg-emerald-500/15', nodata: 'bg-(--bg-muted)', closed: 'bg-(--bg-muted)',
}

export function AttentionBadge({ value }: { value: Attention }) {
  return <span className={cn('inline-block shrink-0 rounded-full px-2.5 py-0.5 text-xs font-bold text-(--text-primary)', BADGE[value])}>{ATTENTION_LABEL[value]}</span>
}

/** Bulgular: ne görülüyor, olası sebep, dayanak ve öneri. recordId verilirse konu bulgusundan görev verilebilir. */
export function FindingList({ list, recordId, onTaskCreated }: { list: Finding[]; recordId?: string; onTaskCreated?: () => void }) {
  return (
    <ul className="space-y-3">
      {list.map((f, i) => {
        const { icon: Icon, tone } = LEVEL[f.level]
        return (
          <li key={i} className="flex gap-3 rounded-2xl border border-(--border-default) bg-(--bg-subtle) p-3.5 sm:p-4">
            <span className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-xl', tone)}><Icon size={17} aria-hidden /></span>
            <div className="min-w-0 flex-1">
              <p className="font-bold break-words text-(--text-primary)">{f.title}</p>
              <dl className="mt-1.5 space-y-1 text-sm break-words text-(--text-secondary)">
                {([['Olası sebep', f.cause], ['Dayanak', f.evidence], [recordId ? 'Öneri' : 'Öğretmene öneri', f.advice]] as const).map(([k, v]) => (
                  <div key={k}><dt className="inline font-semibold text-(--text-primary)">{k}: </dt><dd className="inline">{v}</dd></div>
                ))}
              </dl>
              {f.topic && recordId && <TaskForm recordId={recordId} topic={f.topic} onCreated={onTaskCreated} />}
            </div>
          </li>
        )
      })}
    </ul>
  )
}

function TaskForm({ recordId, topic, onCreated }: { recordId: string; topic: { id: string; name: string }; onCreated?: () => void }) {
  const [open, setOpen] = useState(false)
  const [done, setDone] = useState(false)
  const [target, setTarget] = useState('10')
  const [due, setDue] = useState(() => dateInputValue(new Date(Date.now() + 7 * 86_400_000).toISOString()))
  const { busy, error, run } = useAction()

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!await run(() => insightApi.createTask(recordId, topic.id, Number(target), endOfDayIso(due)))) return
    setOpen(false)
    setDone(true)
    onCreated?.()
  }
  if (done) return <div className="mt-3"><Notice kind="success">{topic.name} görevi öğrenciye gönderildi.</Notice></div>
  if (!open) return <Button size="sm" variant="secondary" className="mt-3" leftIcon={<Target size={15} />} onClick={() => setOpen(true)}>Bu konudan görev ver</Button>
  return (
    <form onSubmit={submit} className="mt-3 space-y-3 rounded-xl border border-(--border-default) bg-(--bg-surface) p-3">
      <p className="text-sm font-semibold text-(--text-primary)">{topic.name}</p>
      {error && <Notice kind="error">{error}</Notice>}
      <div className="grid grid-cols-2 gap-3">
        <Field label="Soru sayısı"><input className={inputClass} type="number" required min={5} max={100} value={target} onChange={(e) => setTarget(e.target.value)} /></Field>
        <Field label="Son gün"><input className={inputClass} type="date" required value={due} onChange={(e) => setDue(e.target.value)} /></Field>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" size="sm" loading={busy}>Görevi gönder</Button>
        <Button type="button" size="sm" variant="ghost" onClick={() => setOpen(false)}>Vazgeç</Button>
      </div>
    </form>
  )
}
