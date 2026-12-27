import { useState } from 'react'
import { Radio } from 'lucide-react'
import { Button } from '@components/ui/Button'
import { Card } from '@components/ui/Card'
import { ROOM_FORMAT_META } from '@engines/exam/StudentRoomService'
import { LiveBoardView } from './LiveBoardView'
import { liveApi, type LiveExam, type LiveFormat } from './liveApi'
import type { SchoolClass, SchoolSummary } from './schoolApi'
import { formatDate, formatDateTime, subjectName } from './schoolUtils'
import { staffApi } from './staffApi'
import { DataTable, Field, Heading, Notice, inputClass } from './ui'
import { useAction, useAsync, usePolling } from './useAsync'

const STATUS: Record<LiveExam['status'], string> = { waiting: 'Başlatılmadı', running: 'Sürüyor', over: 'Bitti' }

/** Canlı sınav: yönetici tüm sınıflara, öğretmen kendi sınıflarına açar, başlatır ve izler. */
export function LiveExamsSection({ school, classes }: { school: SchoolSummary; classes: SchoolClass[] }) {
  const { data, error, reload } = useAsync(() => liveApi.list(school.id), school.id)
  const [openId, setOpenId] = useState<string | null>(null)
  usePolling(() => { if (!openId) reload() }, 30_000)

  if (openId) return <LiveBoardView key={openId} school={school} examId={openId} onBack={() => { setOpenId(null); reload() }} />
  return (
    <div className="space-y-4">
      {error && <Notice kind="error">{error}</Notice>}
      {school.is_writable && <NewLiveExam school={school} classes={classes} onCreated={setOpenId} />}
      <Card>
        <Heading>Canlı sınavlar</Heading>
        {!data && !error && <p className="text-sm text-(--text-muted)">Yükleniyor…</p>}
        {data && (
          <DataTable head={['Sınav', 'Sınıflar', 'Tarih', 'Durum', 'Katılan', '']} numeric={[4]} empty="Henüz canlı sınav yok."
            rows={data.map((e) => ({
              key: e.id,
              cells: [e.title, e.class_names ?? '—', formatDateTime(e.started_at ?? e.planned_at ?? e.created_at), STATUS[e.status], `${e.joined_count} / ${e.student_count}`,
                <Button key="b" size="xs" variant={e.status === 'over' ? 'ghost' : 'primary'} onClick={() => setOpenId(e.id)}>{e.status === 'over' ? 'Sonuçlar' : 'Aç'}</Button>],
            }))} />
        )}
      </Card>
    </div>
  )
}

function NewLiveExam({ school, classes, onCreated }: { school: SchoolSummary; classes: SchoolClass[]; onCreated: (id: string) => void }) {
  const { busy, error, run } = useAction()
  const [title, setTitle] = useState('')
  const [source, setSource] = useState<LiveFormat | 'school'>('mini_karma')
  const [duration, setDuration] = useState(String(ROOM_FORMAT_META.mini_karma.durationMinutes))
  const [planned, setPlanned] = useState('')
  const [shuffle, setShuffle] = useState(true)
  const [classIds, setClassIds] = useState<string[]>([])
  const [picked, setPicked] = useState<string[]>([])
  // LGS bankasında yalnızca 8. sınıf soruları var
  const eligible = source === 'school' ? classes : classes.filter((c) => c.grade === 8)
  const chosen = classIds.filter((id) => eligible.some((c) => c.id === id))

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    await run(async () => {
      if (chosen.length === 0) throw new Error('En az bir sınıf seçin')
      if (source === 'school' && picked.length === 0) throw new Error('En az bir soru seçin')
      onCreated(await liveApi.create({
        school: school.id, classIds: chosen, title, duration: Number(duration), shuffle, plannedAt: planned ? new Date(planned).toISOString() : null,
        format: source === 'school' ? null : source, questionIds: picked,
      }))
    })
  }

  return (
    <Card>
      <Heading>Canlı sınav hazırla</Heading>
      {classes.length === 0 ? <Notice kind="info">Canlı sınav için önce bir sınıf gerekir.</Notice> : (
        <form onSubmit={submit} className="space-y-3.5">
          <p className="text-sm text-(--text-muted)">Hazırladığınız sınav hemen başlamaz. Öğrenciler bekleme ekranına girer, siz “Başlat” deyince herkeste aynı anda açılır.</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Sınav adı"><input className={inputClass} required minLength={3} maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} /></Field>
            <Field label="Sorular">
              <select className={inputClass} value={source} onChange={(e) => {
                const v = e.target.value as LiveFormat | 'school'
                setSource(v)
                if (v !== 'school') setDuration(String(ROOM_FORMAT_META[v].durationMinutes))
              }}>
                {Object.entries(ROOM_FORMAT_META).map(([id, m]) => <option key={id} value={id}>Çıkmış LGS soruları: {m.label}</option>)}
                <option value="school">Okulumuzun kendi soruları</option>
              </select>
            </Field>
            <Field label="Süre (dakika)"><input className={inputClass} type="number" required min={5} max={180} value={duration} onChange={(e) => setDuration(e.target.value)} /></Field>
            <Field label="Planlanan saat (isteğe bağlı, öğrenciye bilgi)"><input className={inputClass} type="datetime-local" value={planned} onChange={(e) => setPlanned(e.target.value)} /></Field>
          </div>
          {source !== 'school' && <p className="text-sm text-(--text-muted)">Sorular 2018–2026 LGS kitapçıklarından rastgele seçilir ve asıl sayfasıyla gösterilir. Öğrenciler bu soruları daha önce görmüş olabilir.</p>}
          {source === 'school' && <QuestionPicker schoolId={school.id} picked={picked} onChange={setPicked} />}
          <fieldset>
            <legend className="mb-1 text-xs font-semibold text-(--text-secondary)">Sınıflar</legend>
            {eligible.length === 0 && <p className="text-sm text-(--text-muted)">LGS soru bankası için 8. sınıf düzeyinde bir sınıf gerekir.</p>}
            <div className="flex flex-wrap gap-x-5">
              {eligible.map((c) => (
                <label key={c.id} className="flex min-h-10 items-center gap-2 text-sm text-(--text-primary)">
                  <input type="checkbox" className="h-4 w-4 accent-indigo-500" checked={classIds.includes(c.id)}
                    onChange={(e) => setClassIds((ids) => (e.target.checked ? [...ids, c.id] : ids.filter((i) => i !== c.id)))} />
                  {c.name}
                </label>
              ))}
            </div>
          </fieldset>
          <label className="flex min-h-10 items-center gap-2 text-sm text-(--text-primary)">
            <input type="checkbox" className="h-4 w-4 accent-indigo-500" checked={shuffle} onChange={(e) => setShuffle(e.target.checked)} />
            Soru ve şık sırası her öğrencide farklı olsun
          </label>
          {error && <Notice kind="error">{error}</Notice>}
          <Button type="submit" loading={busy} leftIcon={<Radio size={16} />}>Sınavı hazırla</Button>
        </form>
      )}
    </Card>
  )
}

function QuestionPicker({ schoolId, picked, onChange }: { schoolId: string; picked: string[]; onChange: (ids: string[]) => void }) {
  const { data, error } = useAsync(() => staffApi.questions(schoolId), schoolId)
  const [subject, setSubject] = useState('')
  const shown = (data ?? []).filter((q) => !subject || q.subject_code === subject)
  if (error) return <Notice kind="error">{error}</Notice>
  if (!data) return <p className="text-sm text-(--text-muted)">Sorular yükleniyor…</p>
  if (data.length === 0) return <Notice kind="info">Okulun soru bankası boş. Önce Sorular bölümünden soru ekleyin.</Notice>
  return (
    <fieldset className="rounded-xl border border-(--border-default) p-3.5">
      <legend className="px-1 text-xs font-semibold text-(--text-secondary)">Sorular ({picked.length} seçildi)</legend>
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <select aria-label="Derse göre süz" className={`${inputClass} w-auto`} value={subject} onChange={(e) => setSubject(e.target.value)}>
          <option value="">Tüm dersler</option>
          {[...new Set(data.map((q) => q.subject_code))].map((c) => <option key={c} value={c}>{subjectName(c)}</option>)}
        </select>
        <Button type="button" size="xs" variant="ghost" onClick={() => onChange([...new Set([...picked, ...shown.map((q) => q.id)])].slice(0, 100))}>Listedekilerin hepsini seç</Button>
        {picked.length > 0 && <Button type="button" size="xs" variant="ghost" onClick={() => onChange([])}>Seçimi kaldır</Button>}
      </div>
      <ul className="max-h-80 divide-y divide-(--border-subtle) overflow-y-auto">
        {shown.map((q) => (
          <li key={q.id}>
            <label className="flex min-h-11 items-start gap-2.5 py-2 text-sm text-(--text-primary)">
              <input type="checkbox" className="mt-0.5 h-4 w-4 shrink-0 accent-indigo-500" checked={picked.includes(q.id)} disabled={!picked.includes(q.id) && picked.length >= 100}
                onChange={(e) => onChange(e.target.checked ? [...picked, q.id] : picked.filter((i) => i !== q.id))} />
              <span className="min-w-0">
                <span className="line-clamp-2 break-words">{q.body}</span>
                <span className="text-xs text-(--text-muted)">{subjectName(q.subject_code)} · {q.grade}. sınıf{q.topic && ` · ${q.topic}`} · {q.author_name}, {formatDate(q.created_at)}</span>
              </span>
            </label>
          </li>
        ))}
      </ul>
    </fieldset>
  )
}
