import { useState } from 'react'
import { AlertTriangle, ChevronDown, Eye, Lightbulb, Lock, ThumbsUp } from 'lucide-react'
import { Card } from '@components/ui/Card'
import { cn } from '@utils/cn'
import { AttentionBadge } from './FindingList'
import { analyse, commonFindings, type Attention } from './insights'
import { insightApi, type InsightRow } from './insightApi'
import type { SchoolClass, SchoolSummary } from './schoolApi'
import { num } from './schoolUtils'
import { StudentInsight } from './StudentInsight'
import { EmptyState, Field, Heading, Notice, ProgressBar, StatTile, inputClass } from './ui'
import { useAsync } from './useAsync'

type Row = InsightRow & { class_id: string; class_name: string }

/** İlgilenilmesi gereken öğrenciler ve sınıfların ortak durumları. Öğretmen kendi sınıflarını, yönetici tüm okulu görür. */
export function InsightsSection({ school, classes }: { school: SchoolSummary; classes: SchoolClass[] }) {
  const [classId, setClassId] = useState('')
  const [filter, setFilter] = useState<Attention | null>(null)
  const [openId, setOpenId] = useState<string | null>(null)
  const { data, error } = useAsync(async () => {
    // Büyük okulda sunucuyu zorlamamak için sınıflar sırayla istenir
    const rows: Row[] = []
    for (const c of classes) rows.push(...(await insightApi.classInsights(c.id)).map((r) => ({ ...r, class_name: c.name, class_id: c.id })))
    return rows
  }, classes.map((c) => c.id).join())

  const className = classes.find((c) => c.id === classId)?.name
  const scoped = (data ?? []).filter((r) => !classId || r.class_id === classId)
  const classOf = new Map(scoped.map((r) => [r.record_id, r.class_name]))
  const students = analyse(scoped)
  const count = (a: Attention) => students.filter((s) => s.attention === a).length
  const shown = filter ? students.filter((s) => s.attention === filter) : students
  const common = commonFindings(students)
  const shared = students.length - count('closed')

  if (classes.length === 0) return <EmptyState icon={Lightbulb}>Analiz için önce bir sınıf gerekir.</EmptyState>
  return (
    <div className="space-y-4">
      {error && <Notice kind="error">{error}</Notice>}
      {classes.length > 1 && (
        <Field label="Sınıf" className="max-w-xs">
          <select className={inputClass} value={classId} onChange={(e) => { setClassId(e.target.value); setOpenId(null) }}>
            <option value="">Tüm sınıflar</option>
            {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </Field>
      )}
      {!data && !error && <p className="text-sm text-(--text-muted)">Analiz hazırlanıyor…</p>}
      {data && students.length === 0 && <EmptyState icon={Lightbulb}>Okula katılmış öğrenci yok.</EmptyState>}
      {data && students.length > 0 && (
        <>
          <div className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-4">
            <StatTile icon={AlertTriangle} tone="rose" label="Öncelikli" value={num(count('high'))} />
            <StatTile icon={Eye} tone="amber" label="Takip edilmeli" value={num(count('mid'))} />
            <StatTile icon={ThumbsUp} tone="emerald" label="Yolunda" value={num(count('ok'))} />
            <StatTile icon={Lock} tone="indigo" label="Analizi paylaşan" value={`${shared} / ${students.length}`} progress={(100 * shared) / students.length} />
          </div>

          {common.length > 0 && (
            <Card>
              <Heading>{className ? `${className} sınıfında` : 'Öğrencilerde'} ortak görülenler</Heading>
              <ul className="space-y-3">
                {common.map((c) => (
                  <li key={c.kind}>
                    <div className="flex justify-between gap-3 text-sm text-(--text-primary)"><span>{c.label}</span><span className="shrink-0 font-bold tabular-nums">{c.count} öğrenci</span></div>
                    <ProgressBar className="mt-1.5" value={(100 * c.count) / Math.max(1, shared)} />
                  </li>
                ))}
              </ul>
            </Card>
          )}

          <Card padding="none" className="p-4 sm:p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-(--text-primary)">Öğrenciler ({shown.length})</h3>
              <select aria-label="Duruma göre süz" className={cn(inputClass, 'w-auto')} value={filter ?? ''} onChange={(e) => setFilter((e.target.value || null) as Attention | null)}>
                <option value="">Tüm durumlar</option>
                <option value="high">Öncelikli</option>
                <option value="mid">Takip edilmeli</option>
                <option value="ok">Yolunda</option>
                <option value="nodata">Az veri</option>
                <option value="closed">Paylaşım kapalı</option>
              </select>
            </div>
            {shown.length === 0 && <p className="text-sm text-(--text-muted)">Bu durumda öğrenci yok.</p>}
            <ul className="divide-y divide-(--border-subtle)">
              {shown.map((s) => {
                const isOpen = openId === s.record_id
                const top = s.list[0]
                return (
                  <li key={s.record_id}>
                    <button type="button" aria-expanded={isOpen} onClick={() => setOpenId(isOpen ? null : s.record_id)} className="flex w-full items-center gap-3 py-3 text-left">
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-bold break-words text-(--text-primary)">{s.full_name} <span className="font-normal text-(--text-muted)">· {classOf.get(s.record_id)}</span></span>
                        {top && <span className="block text-xs text-(--text-muted)">{top.title}</span>}
                      </span>
                      <AttentionBadge value={s.attention} />
                      <ChevronDown size={17} className={cn('shrink-0 text-(--text-muted) transition-transform', isOpen && 'rotate-180')} />
                    </button>
                    {isOpen && <div className="pb-4"><StudentInsight recordId={s.record_id} canWrite={school.is_writable} /></div>}
                  </li>
                )
              })}
            </ul>
          </Card>
        </>
      )}
    </div>
  )
}
