import { useEffect, useState } from 'react'
import { ArrowLeft, ImagePlus, Minus, Plus, Table2, Trash2 } from 'lucide-react'
import { Card } from '@components/ui/Card'
import { Button } from '@components/ui/Button'
import { SUBJECTS } from '@core/constants/subjects'
import { LETTERS, QuestionView, useFileUrls } from './QuestionView'
import { shrinkImage, staffApi, type QuestionInput, type SchoolQuestion } from './staffApi'
import { Field, Heading, Notice, inputClass } from './ui'
import { useAction } from './useAsync'

const EMPTY: QuestionInput = {
  grade: 8, subject_code: 'matematik', topic: '', body: '', image_path: null, image_width: 100, image_position: 'bottom',
  table_data: null, options: ['', '', '', ''], correct: 0, solution: '',
}

function toInput(q: SchoolQuestion): QuestionInput {
  return {
    grade: q.grade, subject_code: q.subject_code, topic: q.topic ?? '', body: q.body, image_path: q.image_path, image_width: q.image_width,
    image_position: q.image_position, table_data: q.table_data, options: q.options, correct: q.correct, solution: q.solution ?? '',
  }
}

export function QuestionEditor({ schoolId, question, onClose, onSaved }: {
  schoolId: string
  question: SchoolQuestion | null
  onClose: () => void
  onSaved: () => void
}) {
  const [q, setQ] = useState<QuestionInput>(() => (question ? toInput(question) : EMPTY))
  const [image, setImage] = useState<{ blob: Blob; url: string } | null>(null)
  const { busy, error, run } = useAction()
  const savedUrl = useFileUrls([q.image_path])[q.image_path ?? '']
  const set = (patch: Partial<QuestionInput>) => setQ((old) => ({ ...old, ...patch }))
  const imageUrl = image?.url ?? savedUrl
  const hasImage = Boolean(image ?? q.image_path)

  const url = image?.url
  useEffect(() => () => { if (url) URL.revokeObjectURL(url) }, [url])

  function pickImage(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (file) void run(async () => {
      const blob = await shrinkImage(file)
      setImage({ blob, url: URL.createObjectURL(blob) })
    })
  }

  async function save(e: React.FormEvent) {
    e.preventDefault()
    if (await run(() => staffApi.saveQuestion(schoolId, question, q, image?.blob ?? null))) onSaved()
  }

  function removeOption(i: number) {
    set({ options: q.options.filter((_, j) => j !== i), correct: q.correct === i ? 0 : q.correct > i ? q.correct - 1 : q.correct })
  }

  return (
    <div className="space-y-4">
      <Button variant="ghost" size="sm" leftIcon={<ArrowLeft size={16} />} onClick={onClose}>Sorular</Button>
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Card className="min-w-0">
          <Heading>{question ? 'Soruyu düzenle' : 'Yeni soru'}</Heading>
          <form onSubmit={save} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="Düzey">
                <select className={inputClass} value={q.grade} onChange={(e) => set({ grade: Number(e.target.value) })}>
                  <option value={7}>7. sınıf</option>
                  <option value={8}>8. sınıf</option>
                </select>
              </Field>
              <Field label="Ders">
                <select className={inputClass} value={q.subject_code} onChange={(e) => set({ subject_code: e.target.value })}>
                  {Object.values(SUBJECTS).map((s) => <option key={s.code} value={s.code}>{s.name}</option>)}
                </select>
              </Field>
              <Field label="Konu (isteğe bağlı)">
                <input className={inputClass} maxLength={120} value={q.topic} onChange={(e) => set({ topic: e.target.value })} />
              </Field>
            </div>
            <Field label="Soru metni">
              <textarea className={inputClass} required rows={5} maxLength={8000} value={q.body} onChange={(e) => set({ body: e.target.value })} />
            </Field>
            <p className="-mt-2 text-xs text-(--text-muted)">Matematik ifadesini dolar işaretleri arasına yazın: $\frac&#123;1&#125;&#123;2&#125;$, $x^2$, $\sqrt&#123;5&#125;$</p>

            <fieldset className="space-y-3 rounded-xl border border-(--border-default) p-3.5">
              <legend className="px-1 text-xs font-semibold text-(--text-secondary)">Görsel</legend>
              <div className="flex flex-wrap gap-2">
                <label className="inline-flex min-h-9 cursor-pointer items-center gap-2 rounded-xl border border-(--border-default) bg-(--bg-subtle) px-4 text-sm font-semibold text-(--text-primary) focus-within:outline-2 focus-within:outline-indigo-500">
                  <ImagePlus size={16} />{hasImage ? 'Görseli değiştir' : 'Görsel ekle'}
                  <input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={pickImage} />
                </label>
                {hasImage && <Button type="button" size="sm" variant="ghost" leftIcon={<Trash2 size={15} />} onClick={() => { setImage(null); set({ image_path: null }) }}>Kaldır</Button>}
              </div>
              {hasImage && (
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label={`Genişlik: %${q.image_width}`}>
                    <input type="range" min={20} max={100} step={5} className="h-11 w-full accent-indigo-500" value={q.image_width} onChange={(e) => set({ image_width: Number(e.target.value) })} />
                  </Field>
                  <Field label="Konum">
                    <select className={inputClass} value={q.image_position} onChange={(e) => set({ image_position: e.target.value as 'top' | 'bottom' })}>
                      <option value="top">Metnin üstünde</option>
                      <option value="bottom">Metnin altında</option>
                    </select>
                  </Field>
                </div>
              )}
            </fieldset>

            <fieldset className="min-w-0 space-y-3 rounded-xl border border-(--border-default) p-3.5">
              <legend className="px-1 text-xs font-semibold text-(--text-secondary)">Tablo</legend>
              {q.table_data
                ? <TableEditor rows={q.table_data} onChange={(table_data) => set({ table_data })} />
                : <Button type="button" size="sm" variant="secondary" leftIcon={<Table2 size={16} />} onClick={() => set({ table_data: [['', ''], ['', '']] })}>Tablo ekle</Button>}
            </fieldset>

            <fieldset className="space-y-2">
              <legend className="mb-1.5 text-xs font-semibold text-(--text-secondary)">Şıklar (doğru olanı işaretleyin)</legend>
              {q.options.map((o, i) => (
                <div key={i} className="flex items-center gap-2">
                  <label className="flex min-h-11 shrink-0 items-center gap-2 text-sm font-black text-(--text-primary)">
                    <input type="radio" name="dogru" className="h-4 w-4 accent-emerald-500" checked={q.correct === i} onChange={() => set({ correct: i })} aria-label={`${LETTERS[i]} şıkkı doğru`} />
                    {LETTERS[i]}
                  </label>
                  <input className={inputClass} required maxLength={1000} aria-label={`${LETTERS[i]} şıkkı`} value={o}
                    onChange={(e) => set({ options: q.options.map((x, j) => (j === i ? e.target.value : x)) })} />
                  {q.options.length > 2 && (
                    <button type="button" aria-label={`${LETTERS[i]} şıkkını kaldır`} onClick={() => removeOption(i)}
                      className="shrink-0 rounded-lg p-2 text-(--text-muted) hover:bg-(--bg-subtle)"><Trash2 size={15} /></button>
                  )}
                </div>
              ))}
              {q.options.length < 5 && <Button type="button" size="xs" variant="ghost" leftIcon={<Plus size={14} />} onClick={() => set({ options: [...q.options, ''] })}>Şık ekle</Button>}
            </fieldset>

            <Field label="Çözüm (isteğe bağlı, öğrenci testi bitirince görür)">
              <textarea className={inputClass} rows={3} maxLength={4000} value={q.solution} onChange={(e) => set({ solution: e.target.value })} />
            </Field>
            {error && <Notice kind="error">{error}</Notice>}
            <Button type="submit" loading={busy}>{question ? 'Değişiklikleri kaydet' : 'Soruyu kaydet'}</Button>
          </form>
        </Card>
        <Card className="min-w-0 lg:sticky lg:top-4">
          <Heading>Öğrencinin göreceği hali</Heading>
          <QuestionView question={{ ...q, body: q.body || 'Soru metni burada görünür.' }} imageUrl={hasImage ? imageUrl : undefined} correct={q.correct} solution={q.solution} />
        </Card>
      </div>
    </div>
  )
}

function TableEditor({ rows, onChange }: { rows: string[][]; onChange: (rows: string[][] | null) => void }) {
  const cols = rows[0].length
  const step = 'xs' as const
  return (
    <div className="space-y-2.5">
      <div className="overflow-x-auto">
        <table>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i}>
                {r.map((c, j) => (
                  <td key={j} className="p-0.5">
                    <input maxLength={300} value={c} aria-label={`Tablo ${i + 1}. satır ${j + 1}. sütun`} placeholder={i === 0 ? 'Başlık' : ''}
                      className={`min-h-9 w-28 rounded-lg border border-(--border-default) bg-(--bg-subtle) px-2 text-sm text-(--text-primary) outline-none focus:border-indigo-400 ${i === 0 ? 'font-bold' : ''}`}
                      onChange={(e) => onChange(rows.map((x, a) => (a === i ? x.map((y, b) => (b === j ? e.target.value : y)) : x)))} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap gap-1.5">
        <Button type="button" size={step} variant="secondary" leftIcon={<Plus size={13} />} disabled={rows.length >= 20} onClick={() => onChange([...rows, Array<string>(cols).fill('')])}>Satır</Button>
        <Button type="button" size={step} variant="secondary" leftIcon={<Minus size={13} />} disabled={rows.length <= 1} onClick={() => onChange(rows.slice(0, -1))}>Satır</Button>
        <Button type="button" size={step} variant="secondary" leftIcon={<Plus size={13} />} disabled={cols >= 8} onClick={() => onChange(rows.map((r) => [...r, '']))}>Sütun</Button>
        <Button type="button" size={step} variant="secondary" leftIcon={<Minus size={13} />} disabled={cols <= 1} onClick={() => onChange(rows.map((r) => r.slice(0, -1)))}>Sütun</Button>
        <Button type="button" size={step} variant="ghost" onClick={() => onChange(null)}>Tabloyu kaldır</Button>
      </div>
    </div>
  )
}
