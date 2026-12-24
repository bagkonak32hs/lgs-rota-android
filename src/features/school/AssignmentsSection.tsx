import { useState } from 'react'
import { ArrowLeft, ClipboardList } from 'lucide-react'
import { Card } from '@components/ui/Card'
import { Button } from '@components/ui/Button'
import { questionRepository } from '@storage/supabase/SupabaseQuestionRepository'
import { schoolApi, type AssignmentSummary, type SchoolClass } from './schoolApi'
import { dateInputValue, endOfDayIso, formatDate, num, subjectName } from './schoolUtils'
import { ConfirmButton, DataTable, Field, Heading, Notice, inputClass } from './ui'
import { useAction, useAsync } from './useAsync'

export function AssignmentsSection({ cls, canWrite }: { cls: SchoolClass; canWrite: boolean }) {
  const { data, error, reload } = useAsync(() => schoolApi.assignments(cls.id), cls.id)
  const [openId, setOpenId] = useState<string | null>(null)
  const open = data?.find((a) => a.id === openId)

  if (open) return <Progress assignment={open} onBack={() => setOpenId(null)} onDeleted={() => { setOpenId(null); reload() }} />
  return (
    <div className="space-y-4">
      {error && <Notice kind="error">{error}</Notice>}
      {canWrite && <NewAssignment cls={cls} onCreated={reload} />}
      <Card>
        <Heading>Ödevler</Heading>
        {!data && !error && <p className="text-sm text-(--text-muted)">Yükleniyor…</p>}
        {data && (
          <DataTable
            head={['Ödev', 'İçerik', 'Son tarih', 'Tamamlayan', '']} numeric={[3]} empty="Bu sınıfa henüz ödev verilmedi."
            rows={data.map((a) => ({
              key: a.id,
              cells: [
                a.title, a.is_test ? `Ortak test, ${a.target} soru` : `${a.topic_name ?? 'Konu'}, ${a.target} soru`,
                formatDate(a.due_at), `${a.done_count} / ${a.student_count}`,
                <Button key="b" size="xs" variant="ghost" onClick={() => setOpenId(a.id)}>Kim yaptı?</Button>,
              ],
            }))}
          />
        )}
      </Card>
    </div>
  )
}

function NewAssignment({ cls, onCreated }: { cls: SchoolClass; onCreated: () => void }) {
  const { data: topics, error } = useAsync(() => schoolApi.topicOptions(cls.grade), String(cls.grade))
  const { busy, error: saveError, run } = useAction()
  const [kind, setKind] = useState<'topic' | 'test'>('topic')
  const [topicId, setTopicId] = useState('')
  const [title, setTitle] = useState('')
  const [count, setCount] = useState('10')
  const [due, setDue] = useState(() => dateInputValue(new Date(Date.now() + 7 * 86_400_000).toISOString()))
  const topic = topics?.find((t) => t.topic_id === topicId)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    const ok = await run(async () => {
      let questionIds: string[] | null = null
      if (kind === 'test') {
        // Karantinadaki sorular bu katmanda elenir.
        const pool = await questionRepository.getByTopic(topicId as never, 200)
        const wanted = Number(count)
        if (pool.length < wanted) throw new Error(`Bu konuda kullanılabilir ${pool.length} soru var. Soru sayısını azaltın.`)
        questionIds = pool.map((q) => ({ id: q.id, r: Math.random() })).sort((a, b) => a.r - b.r).slice(0, wanted).map((q) => q.id)
      }
      await schoolApi.createAssignment({
        classId: cls.id, title: title.trim() || topic!.topic_name, topicId, questionIds, target: Number(count), dueAt: endOfDayIso(due),
      })
    })
    if (ok) { setTitle(''); onCreated() }
  }

  const groups = [...new Set(topics?.map((t) => t.subject_code))]
  return (
    <Card>
      <Heading>Ödev ver</Heading>
      {error && <Notice kind="error">{error}</Notice>}
      {topics?.length === 0 ? (
        <Notice kind="info">Soru bankasında {cls.grade}. sınıf konularına bağlı soru yok.</Notice>
      ) : (
        <form onSubmit={submit} className="space-y-3.5">
          {saveError && <Notice kind="error">{saveError}</Notice>}
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Ödev türü">
              <select className={inputClass} value={kind} onChange={(e) => setKind(e.target.value as 'topic' | 'test')}>
                <option value="topic">Konu çalışması (sorular öğrenciye göre değişir)</option>
                <option value="test">Ortak test (herkese aynı sorular)</option>
              </select>
            </Field>
            <Field label="Konu">
              <select className={inputClass} required value={topicId} onChange={(e) => setTopicId(e.target.value)}>
                <option value="">Konu seçin</option>
                {groups.map((g) => (
                  <optgroup key={g} label={subjectName(g)}>
                    {topics?.filter((t) => t.subject_code === g).map((t) => (
                      <option key={t.topic_id} value={t.topic_id}>{t.topic_name} ({t.question_count} soru)</option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </Field>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Başlık (boşsa konu adı)">
              <input className={inputClass} maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} />
            </Field>
            <Field label="Soru sayısı">
              <input className={inputClass} type="number" required min={1} max={kind === 'test' ? 40 : 200} value={count} onChange={(e) => setCount(e.target.value)} />
            </Field>
            <Field label="Son gün">
              <input className={inputClass} type="date" required value={due} onChange={(e) => setDue(e.target.value)} />
            </Field>
          </div>
          <Button type="submit" loading={busy} leftIcon={<ClipboardList size={16} />}>Ödevi ver</Button>
        </form>
      )}
    </Card>
  )
}

function Progress({ assignment, onBack, onDeleted }: { assignment: AssignmentSummary; onBack: () => void; onDeleted: () => void }) {
  const { data, error } = useAsync(() => schoolApi.assignmentProgress(assignment.id), assignment.id)
  const action = useAction()
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="ghost" size="sm" leftIcon={<ArrowLeft size={16} />} onClick={onBack}>Ödevler</Button>
        <h3 className="flex-1 font-black text-(--text-primary)">{assignment.title}</h3>
        <ConfirmButton label="Ödevi sil" confirmLabel="Ödev silinsin mi?" disabled={action.busy}
          onConfirm={() => void action.run(() => schoolApi.deleteAssignment(assignment.id)).then((ok) => { if (ok) onDeleted() })} />
      </div>
      {(action.error ?? error) && <Notice kind="error">{action.error ?? error}</Notice>}
      {!data && !error && <p className="text-sm text-(--text-muted)">Yükleniyor…</p>}
      {data && (
        <Card>
          <DataTable
            head={['Öğrenci', 'Durum', 'Çözülen', 'Doğru']} numeric={[2, 3]} empty="Sınıfa katılmış öğrenci yok."
            rows={data.map((p) => ({
              key: p.record_id,
              cells: [
                p.full_name,
                p.done_at ? `${p.is_late ? 'Geç tamamladı' : 'Tamamladı'}, ${formatDate(p.done_at)}` : p.answered > 0 ? 'Devam ediyor' : 'Başlamadı',
                `${num(p.answered)} / ${assignment.target}`, num(p.correct),
              ],
            }))}
          />
        </Card>
      )}
    </div>
  )
}
