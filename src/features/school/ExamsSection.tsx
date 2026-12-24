import { useState } from 'react'
import { ArrowLeft, Trophy } from 'lucide-react'
import { Card } from '@components/ui/Card'
import { Button } from '@components/ui/Button'
import { ROOM_FORMAT_META } from '@engines/exam/StudentRoomService'
import { schoolApi, type ExamFormat, type SchoolClass, type SchoolExam, type SchoolSummary } from './schoolApi'
import { formatDateTime, num } from './schoolUtils'
import { ReportButtons } from './ReportButtons'
import { ConfirmButton, DataTable, Field, Heading, Notice, inputClass } from './ui'
import { useAction, useAsync } from './useAsync'

function status(e: SchoolExam): string {
  const now = Date.now()
  if (now < new Date(e.starts_at).getTime()) return 'Bekliyor'
  return now <= new Date(e.ends_at).getTime() ? 'Açık' : 'Bitti'
}

export function ExamsSection({ school, classes }: { school: SchoolSummary; classes: SchoolClass[] }) {
  const { data, error, reload } = useAsync(() => schoolApi.exams(school.id), school.id)
  const [openId, setOpenId] = useState<string | null>(null)
  const open = data?.find((e) => e.id === openId)

  if (open) return <Results school={school} exam={open} onBack={() => setOpenId(null)} onDeleted={() => { setOpenId(null); reload() }} />
  return (
    <div className="space-y-4">
      {error && <Notice kind="error">{error}</Notice>}
      {school.is_writable && <NewExam school={school} classes={classes} onCreated={reload} />}
      <Card>
        <Heading>Denemeler</Heading>
        {!data && !error && <p className="text-sm text-(--text-muted)">Yükleniyor…</p>}
        {data && (
          <DataTable
            head={['Deneme', 'Sınıflar', 'Başlangıç', 'Bitiş', 'Durum', 'Katılan', '']} numeric={[5]} empty="Henüz okul denemesi yok."
            rows={data.map((e) => ({
              key: e.id,
              cells: [
                e.title, e.class_names ?? '—', formatDateTime(e.starts_at), formatDateTime(e.ends_at), status(e), `${e.done_count} / ${e.student_count}`,
                <Button key="b" size="xs" variant="ghost" onClick={() => setOpenId(e.id)}>Sonuçlar</Button>,
              ],
            }))}
          />
        )}
      </Card>
    </div>
  )
}

function NewExam({ school, classes, onCreated }: { school: SchoolSummary; classes: SchoolClass[]; onCreated: () => void }) {
  const { busy, error, run } = useAction()
  const eligible = classes.filter((c) => c.grade === 8)
  const [title, setTitle] = useState('')
  const [format, setFormat] = useState<ExamFormat>('tam_lgs')
  const [starts, setStarts] = useState('')
  const [ends, setEnds] = useState('')
  const [classIds, setClassIds] = useState<string[]>([])

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    const ok = await run(async () => {
      const startsAt = new Date(starts)
      const endsAt = new Date(ends)
      if (endsAt <= startsAt) throw new Error('Bitiş, başlangıçtan sonra olmalı')
      if (classIds.length === 0) throw new Error('En az bir sınıf seçin')
      await schoolApi.createExam({ school: school.id, classIds, title, format, startsAt: startsAt.toISOString(), endsAt: endsAt.toISOString() })
    })
    if (ok) { setTitle(''); setClassIds([]); onCreated() }
  }

  return (
    <Card>
      <Heading>Deneme aç</Heading>
      {eligible.length === 0 ? (
        <Notice kind="info">Deneme için 8. sınıf düzeyinde bir sınıf gerekir. Soru bankasında yalnızca 8. sınıf denemeleri var.</Notice>
      ) : (
        <form onSubmit={submit} className="space-y-3.5">
          {error && <Notice kind="error">{error}</Notice>}
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Deneme adı">
              <input className={inputClass} required minLength={3} maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} />
            </Field>
            <Field label="Tür">
              <select className={inputClass} value={format} onChange={(e) => setFormat(e.target.value as ExamFormat)}>
                {Object.entries(ROOM_FORMAT_META).map(([id, m]) => <option key={id} value={id}>{m.label}, {m.durationMinutes} dk</option>)}
              </select>
            </Field>
            <Field label="En erken başlama">
              <input className={inputClass} type="datetime-local" required value={starts} onChange={(e) => setStarts(e.target.value)} />
            </Field>
            <Field label="En geç başlama">
              <input className={inputClass} type="datetime-local" required value={ends} onChange={(e) => setEnds(e.target.value)} />
            </Field>
          </div>
          <fieldset>
            <legend className="mb-1 text-xs font-semibold text-(--text-secondary)">Sınıflar</legend>
            <div className="flex flex-wrap gap-x-5">
              {eligible.map((c) => (
                <label key={c.id} className="flex items-center gap-2 min-h-10 text-sm text-(--text-primary)">
                  <input type="checkbox" className="w-4 h-4 accent-indigo-500" checked={classIds.includes(c.id)}
                    onChange={(e) => setClassIds((ids) => e.target.checked ? [...ids, c.id] : ids.filter((i) => i !== c.id))} />
                  {c.name}
                </label>
              ))}
            </div>
          </fieldset>
          <Button type="submit" loading={busy} leftIcon={<Trophy size={16} />}>Denemeyi aç</Button>
        </form>
      )}
    </Card>
  )
}

function Results({ school, exam, onBack, onDeleted }: { school: SchoolSummary; exam: SchoolExam; onBack: () => void; onDeleted: () => void }) {
  const { data, error } = useAsync(() => schoolApi.examResults(exam.id), exam.id)
  const action = useAction()
  const head = ['Öğrenci', 'Sınıf', 'Sıra', 'Doğru', 'Yanlış', 'Boş', 'Net']
  const rows = (data ?? []).map((r) => ({
    key: r.record_id,
    cells: r.net === null
      ? [r.full_name, r.class_name, 'Girmedi', '—', '—', '—', '—']
      : [r.full_name, r.class_name, num(r.rank), num(r.correct), num(r.wrong), num(r.empty), num(r.net)],
  }))
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="ghost" size="sm" leftIcon={<ArrowLeft size={16} />} onClick={onBack}>Denemeler</Button>
        <h3 className="flex-1 font-black text-(--text-primary)">{exam.title}</h3>
        {data && (
          <ReportButtons build={() => ({
            title: exam.title, subtitle: `${school.name} · ${formatDateTime(exam.starts_at)}`, tables: [{ heading: 'Sonuçlar', rows: [head, ...rows.map((r) => r.cells)] }],
          })} />
        )}
        {exam.can_delete && (
          <ConfirmButton label="Denemeyi sil" confirmLabel="Deneme silinsin mi?" disabled={action.busy}
            onConfirm={() => void action.run(() => schoolApi.deleteExam(exam.id)).then((ok) => { if (ok) onDeleted() })} />
        )}
      </div>
      {(action.error ?? error) && <Notice kind="error">{action.error ?? error}</Notice>}
      {!data && !error && <p className="text-sm text-(--text-muted)">Yükleniyor…</p>}
      {data && <Card><DataTable head={head} numeric={[2, 3, 4, 5, 6]} rows={rows} empty="Bu sınıflarda katılmış öğrenci yok." /></Card>}
    </div>
  )
}
