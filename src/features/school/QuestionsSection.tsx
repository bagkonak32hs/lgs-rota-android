import { useState } from 'react'
import { ArrowLeft, ClipboardList, FileQuestion, Plus } from 'lucide-react'
import { Card } from '@components/ui/Card'
import { Button } from '@components/ui/Button'
import type { SchoolClass, SchoolSummary } from './schoolApi'
import { QuestionEditor } from './QuestionEditor'
import { QuestionView, useFileUrls } from './QuestionView'
import { staffApi, type SchoolQuestion, type SchoolTest } from './staffApi'
import { dateInputValue, endOfDayIso, formatDate, num, subjectName } from './schoolUtils'
import { ConfirmButton, DataTable, EmptyState, Field, Heading, Notice, Tabs, inputClass } from './ui'
import { useAction, useAsync } from './useAsync'

const PAGE = 20

export function QuestionsSection({ school, classes }: { school: SchoolSummary; classes: SchoolClass[] }) {
  const [tab, setTab] = useState<'questions' | 'tests'>('questions')
  return (
    <div className="space-y-4">
      <Tabs value={tab} items={[['questions', 'Sorular'], ['tests', 'Testler']]} onChange={setTab} />
      {tab === 'questions' ? <Questions school={school} classes={classes} onTestCreated={() => setTab('tests')} /> : <Tests school={school} />}
    </div>
  )
}

function Questions({ school, classes, onTestCreated }: { school: SchoolSummary; classes: SchoolClass[]; onTestCreated: () => void }) {
  const { data, error, reload } = useAsync(() => staffApi.questions(school.id), school.id)
  const action = useAction()
  const [editing, setEditing] = useState<SchoolQuestion | 'new' | null>(null)
  const [picked, setPicked] = useState<string[]>([])
  const [subject, setSubject] = useState('')
  const [grade, setGrade] = useState('')
  const [search, setSearch] = useState('')
  const [limit, setLimit] = useState(PAGE)

  const needle = search.trim().toLocaleLowerCase('tr')
  const shown = (data ?? []).filter((q) => (!subject || q.subject_code === subject) && (!grade || String(q.grade) === grade)
    && (!needle || `${q.body} ${q.topic ?? ''} ${q.author_name}`.toLocaleLowerCase('tr').includes(needle)))
  const page = shown.slice(0, limit)
  const urls = useFileUrls(page.map((q) => q.image_path))
  const canWrite = school.is_writable

  if (editing) {
    return <QuestionEditor schoolId={school.id} question={editing === 'new' ? null : editing} onClose={() => setEditing(null)}
      onSaved={() => { setEditing(null); reload() }} />
  }
  return (
    <div className="space-y-4">
      {(action.error ?? error) && <Notice kind="error">{action.error ?? error}</Notice>}
      <Card>
        <div className="flex flex-wrap items-end gap-3">
          <Field label="Ara" className="min-w-44 flex-1 max-sm:basis-full">
            <input className={inputClass} type="search" placeholder="Metin, konu veya hazırlayan" value={search} onChange={(e) => { setSearch(e.target.value); setLimit(PAGE) }} />
          </Field>
          <Field label="Ders" className="max-sm:flex-1">
            <select className={inputClass} value={subject} onChange={(e) => { setSubject(e.target.value); setLimit(PAGE) }}>
              <option value="">Tümü</option>
              {[...new Set(data?.map((q) => q.subject_code))].map((c) => <option key={c} value={c}>{subjectName(c)}</option>)}
            </select>
          </Field>
          <Field label="Düzey" className="max-sm:flex-1">
            <select className={inputClass} value={grade} onChange={(e) => { setGrade(e.target.value); setLimit(PAGE) }}>
              <option value="">Tümü</option>
              <option value="7">7. sınıf</option>
              <option value="8">8. sınıf</option>
            </select>
          </Field>
          {canWrite && <Button className="max-sm:w-full" leftIcon={<Plus size={16} />} onClick={() => setEditing('new')}>Soru ekle</Button>}
        </div>
      </Card>

      {picked.length > 0 && (
        <NewTest classes={classes} questionIds={picked} onClear={() => setPicked([])} onCreated={() => { setPicked([]); onTestCreated() }} />
      )}

      {!data && !error && <p className="text-sm text-(--text-muted)">Yükleniyor…</p>}
      {data && shown.length === 0 && (
        <EmptyState icon={FileQuestion}>{data.length === 0 ? 'Henüz soru yok. İlk soruyu ekleyin; görsel ve tabloyla destekleyebilirsiniz.' : 'Aramaya uyan soru yok.'}</EmptyState>
      )}
      {canWrite && page.length > 0 && picked.length === 0 && <p className="text-sm text-(--text-muted)">Test hazırlamak için soruları “Teste ekle” ile seçin.</p>}
      <ul className="grid items-start gap-4 lg:grid-cols-2">
        {page.map((q) => (
          <li key={q.id} className="min-w-0">
            <Card>
              <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 border-b border-(--border-subtle) pb-3">
                <p className="min-w-0 flex-1 text-xs text-(--text-muted)">
                  <span className="font-bold text-(--text-primary)">{subjectName(q.subject_code)}</span> · {q.grade}. sınıf{q.topic && ` · ${q.topic}`}
                  <span className="block">{q.author_name} · {formatDate(q.created_at)}{q.test_count > 0 && ` · ${q.test_count} testte`}</span>
                </p>
                {canWrite && (
                  <label className="flex min-h-9 items-center gap-2 text-sm font-semibold text-(--text-primary)">
                    <input type="checkbox" className="h-4 w-4 accent-indigo-500" checked={picked.includes(q.id)}
                      disabled={!picked.includes(q.id) && picked.length >= 40}
                      onChange={(e) => setPicked((old) => (e.target.checked ? [...old, q.id] : old.filter((x) => x !== q.id)))} />
                    Teste ekle
                  </label>
                )}
              </div>
              <QuestionView question={q} imageUrl={urls[q.image_path ?? '']} correct={q.correct} solution={q.solution} />
              {q.can_edit && (
                <div className="mt-3 flex justify-end gap-1.5">
                  {canWrite && <Button size="xs" variant="secondary" onClick={() => setEditing(q)}>Düzenle</Button>}
                  <ConfirmButton label="Sil" confirmLabel="Soru silinsin mi?" disabled={action.busy}
                    onConfirm={() => void action.run(() => staffApi.deleteQuestion(q.id)).then((ok) => {
                      if (ok) { setPicked((old) => old.filter((x) => x !== q.id)); reload() }
                    })} />
                </div>
              )}
            </Card>
          </li>
        ))}
      </ul>
      {shown.length > limit && <Button variant="secondary" fullWidth onClick={() => setLimit(limit + PAGE)}>Daha fazla göster ({shown.length - limit})</Button>}
    </div>
  )
}

function NewTest({ classes, questionIds, onClear, onCreated }: { classes: SchoolClass[]; questionIds: string[]; onClear: () => void; onCreated: () => void }) {
  const { busy, error, run } = useAction()
  const [title, setTitle] = useState('')
  const [classId, setClassId] = useState('')
  const [due, setDue] = useState(() => dateInputValue(new Date(Date.now() + 7 * 86_400_000).toISOString()))

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (await run(() => staffApi.createTest({ classId, title, questionIds, dueAt: endOfDayIso(due) }))) onCreated()
  }
  return (
    <Card className="border-indigo-500/50">
      <Heading>{questionIds.length} soru seçildi</Heading>
      {classes.length === 0 ? <Notice kind="info">Test göndermek için önce bir sınıfınız olmalı.</Notice> : (
        <form onSubmit={submit} className="space-y-3.5">
          {error && <Notice kind="error">{error}</Notice>}
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Test adı">
              <input className={inputClass} required minLength={2} maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} />
            </Field>
            <Field label="Sınıf">
              <select className={inputClass} required value={classId} onChange={(e) => setClassId(e.target.value)}>
                <option value="">Sınıf seçin</option>
                {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </Field>
            <Field label="Son gün">
              <input className={inputClass} type="date" required value={due} onChange={(e) => setDue(e.target.value)} />
            </Field>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="submit" loading={busy} leftIcon={<ClipboardList size={16} />}>Testi gönder</Button>
            <Button type="button" variant="ghost" onClick={onClear}>Seçimi temizle</Button>
          </div>
        </form>
      )}
    </Card>
  )
}

function Tests({ school }: { school: SchoolSummary }) {
  const { data, error, reload } = useAsync(() => staffApi.tests(school.id), school.id)
  const [openId, setOpenId] = useState<string | null>(null)
  const open = data?.find((t) => t.id === openId)
  if (open) return <Report test={open} onBack={() => setOpenId(null)} onDeleted={() => { setOpenId(null); reload() }} />
  return (
    <Card>
      <Heading>Testler</Heading>
      {error && <Notice kind="error">{error}</Notice>}
      {!data && !error && <p className="text-sm text-(--text-muted)">Yükleniyor…</p>}
      {data && (
        <DataTable head={['Test', 'Sınıf', 'Soru', 'Son gün', 'Çözen', '']} numeric={[2, 4]}
          empty="Henüz test yok. Sorular sekmesinden soru seçip test gönderin."
          rows={data.map((t) => ({
            key: t.id,
            cells: [t.title, t.class_name, num(t.question_count), formatDate(t.due_at), `${t.done_count} / ${t.student_count}`,
              <Button key="b" size="xs" variant="ghost" onClick={() => setOpenId(t.id)}>Sonuçlar</Button>],
          }))} />
      )}
    </Card>
  )
}

function Report({ test, onBack, onDeleted }: { test: SchoolTest; onBack: () => void; onDeleted: () => void }) {
  const { data, error } = useAsync(() => staffApi.testReport(test.id), test.id)
  const action = useAction()
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="ghost" size="sm" leftIcon={<ArrowLeft size={16} />} onClick={onBack}>Testler</Button>
        <h3 className="min-w-0 flex-1 font-black break-words text-(--text-primary)">{test.title} · {test.class_name}</h3>
        <ConfirmButton label="Testi sil" confirmLabel="Test ve sonuçları silinsin mi?" disabled={action.busy}
          onConfirm={() => void action.run(() => staffApi.deleteTest(test.id)).then((ok) => { if (ok) onDeleted() })} />
      </div>
      {(action.error ?? error) && <Notice kind="error">{action.error ?? error}</Notice>}
      {!data && !error && <p className="text-sm text-(--text-muted)">Yükleniyor…</p>}
      {data && (
        <Card>
          <DataTable head={['Öğrenci', 'Durum', 'Doğru', 'Yanlış', 'Boş']} numeric={[2, 3, 4]} empty="Sınıfa katılmış öğrenci yok."
            rows={data.map((r) => ({
              key: r.record_id,
              cells: [r.full_name, r.submitted_at ? `${r.is_late ? 'Geç gönderdi' : 'Gönderdi'}, ${formatDate(r.submitted_at)}` : 'Çözmedi',
                num(r.correct), num(r.wrong), num(r.empty)],
            }))} />
        </Card>
      )}
    </div>
  )
}
