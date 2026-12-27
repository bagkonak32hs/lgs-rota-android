import { useState } from 'react'
import { ArrowLeft } from 'lucide-react'
import { Card } from '@components/ui/Card'
import { Button } from '@components/ui/Button'
import { MathText } from '@components/ui/MathText'
import { MISTAKE_CATEGORIES } from '@engines/question/MistakeClassifier'
import { schoolApi, type StudentDetailData } from './schoolApi'
import { formatDate, formatDateTime, num, percent, subjectName } from './schoolUtils'
import { studentReport, successRate } from './report'
import { ReportButtons } from './ReportButtons'
import { StudentInsight } from './StudentInsight'
import { DataTable, Heading, Notice, Tabs } from './ui'
import { useAsync } from './useAsync'

const TABS = [['summary', 'Özet'], ['insight', 'Analiz'], ['topics', 'Konular'], ['exams', 'Denemeler'], ['quizzes', 'Testler'], ['mistakes', 'Yanlışlar']] as const
type Tab = (typeof TABS)[number][0]

/** Öğrencinin tüm akademik verisi. E-posta, veli iletişimi ve hesap ayarları sunucudan hiç gelmez. */
export function StudentDetail({ recordId, schoolName, className, canWrite, onBack }: {
  recordId: string
  schoolName: string
  className: string
  canWrite: boolean
  onBack: () => void
}) {
  const { data, error } = useAsync(() => schoolApi.studentDetail(recordId), recordId)
  const [tab, setTab] = useState<Tab>('summary')
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="ghost" size="sm" leftIcon={<ArrowLeft size={16} />} onClick={onBack}>{className}</Button>
        <h2 className="flex-1 text-xl font-black text-(--text-primary)">{data?.full_name}</h2>
        {data && <ReportButtons build={() => studentReport(schoolName, className, data)} />}
      </div>
      {error && <Notice kind="error">{error}</Notice>}
      {!data && !error && <p className="text-sm text-(--text-muted)">Yükleniyor…</p>}
      {data && (
        <>
          <Tabs value={tab} items={TABS} onChange={setTab} />
          {tab === 'summary' && <Summary d={data} />}
          {tab === 'insight' && <StudentInsight recordId={recordId} canWrite={canWrite} />}
          {tab === 'topics' && (
            <Card>
              <Heading>Konu hakimiyeti, zayıftan güçlüye</Heading>
              <DataTable head={['Konu', 'Ders', 'Hakimiyet', 'Doğru', 'Çözülen', 'Son çalışma']} numeric={[2, 3, 4]} empty="Henüz konu verisi yok."
                rows={data.topics.map((t) => ({ key: t.topic_id, cells: [t.topic_name, subjectName(t.subject_code), percent(t.score), num(t.correct_attempts), num(t.total_attempts), formatDate(t.last_studied_at)] }))} />
            </Card>
          )}
          {tab === 'exams' && <Exams d={data} />}
          {tab === 'quizzes' && (
            <Card>
              <Heading>Çözülen testler (son 200)</Heading>
              <DataTable head={['Konu', 'Ders', 'Tarih', 'Çözülen', 'Doğru', 'Başarı']} numeric={[3, 4, 5]} empty="Henüz test çözmedi."
                rows={data.quizzes.map((q) => ({ key: q.id, cells: [q.topic_name ?? 'Karma test', subjectName(q.subject_code), formatDateTime(q.completed_at), num(q.answered), num(q.correct), successRate(q.correct, q.answered)] }))} />
            </Card>
          )}
          {tab === 'mistakes' && <Mistakes d={data} />}
        </>
      )}
    </div>
  )
}

function Summary({ d }: { d: StudentDetailData }) {
  const max = Math.max(1, ...d.daily.map((x) => x.answered))
  const stats: Array<[string, string]> = [
    ['Çözülen soru', num(d.totals.answered)],
    ['Başarı', successRate(d.totals.correct, d.totals.answered)],
    ['Çalışma süresi', `${num(Math.round(d.totals.seconds / 360) / 10)} saat`],
    ['Son giriş', formatDate(d.last_active_at)],
    ['Seri', `${num(d.streak)} gün`],
    ['Seviye', num(d.level)],
    ['XP', num(d.xp)],
    ['Rozet', num(d.achievements)],
  ]
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats.map(([label, value]) => (
          <Card key={label} padding="sm">
            <p className="text-xs text-(--text-muted)">{label}</p>
            <p className="mt-0.5 text-lg font-black tabular-nums text-(--text-primary)">{value}</p>
          </Card>
        ))}
      </div>
      <Card>
        <Heading>Çalıştığı günler (son 30 gün)</Heading>
        {d.daily.length === 0 && <p className="text-sm text-(--text-muted)">Bu dönemde test çözmedi.</p>}
        <ul className="space-y-1.5">
          {d.daily.map((x) => (
            <li key={x.day} className="flex items-center gap-3 text-xs tabular-nums text-(--text-secondary)">
              <span className="w-20 shrink-0">{formatDate(x.day)}</span>
              <span className="flex-1 h-3 rounded bg-(--bg-subtle)">
                <span className="block h-3 rounded bg-indigo-500" style={{ width: `${(100 * x.answered) / max}%` }} />
              </span>
              <span className="w-28 shrink-0 text-right">{num(x.answered)} soru, {num(x.correct)} doğru</span>
            </li>
          ))}
        </ul>
      </Card>
      <Card>
        <Heading>Ödevler</Heading>
        <DataTable head={['Ödev', 'Son tarih', 'Çözülen', 'Doğru', 'Durum']} numeric={[2, 3]} empty="Bu sınıfa ödev verilmedi."
          rows={d.assignments.map((a) => ({ key: a.id, cells: [a.title, formatDate(a.due_at), `${num(a.answered)} / ${num(a.target)}`, num(a.correct), a.done_at ? `Tamamladı, ${formatDate(a.done_at)}` : 'Tamamlamadı'] }))} />
      </Card>
    </div>
  )
}

interface SubjectRow { subjectCode: string; correct: number; wrong: number; empty: number; net: number }

function Exams({ d }: { d: StudentDetailData }) {
  if (d.exams.length === 0) return <Card><p className="text-sm text-(--text-muted)">Henüz deneme sonucu yok.</p></Card>
  return (
    <div className="space-y-4">
      {d.exams.map((e) => {
        const subjects = Array.isArray(e.subject_results) ? (e.subject_results as SubjectRow[]) : []
        return (
          <Card key={e.id}>
            <div className="mb-3 flex items-baseline justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-(--text-primary)">{e.title}</h3>
                <p className="text-xs text-(--text-muted)">{formatDateTime(e.created_at)} · {num(e.correct)} doğru, {num(e.wrong)} yanlış, {num(e.empty)} boş</p>
              </div>
              <p className="shrink-0 text-lg font-black tabular-nums text-(--text-primary)">{num(e.net_score)} net</p>
            </div>
            <DataTable head={['Ders', 'Doğru', 'Yanlış', 'Boş', 'Net']} numeric={[1, 2, 3, 4]} empty="Ders ayrıntısı yok."
              rows={subjects.map((s) => ({ key: s.subjectCode, cells: [subjectName(s.subjectCode), num(s.correct), num(s.wrong), num(s.empty), num(s.net)] }))} />
          </Card>
        )
      })}
    </div>
  )
}

function Mistakes({ d }: { d: StudentDetailData }) {
  const [openOnly, setOpenOnly] = useState(true)
  const list = d.mistakes.filter((m) => !openOnly || !m.is_solved)
  return (
    <Card>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-bold text-(--text-primary)">Yanlış yaptığı sorular ({list.length})</h3>
        <label className="flex items-center gap-2 text-xs text-(--text-secondary)">
          <input type="checkbox" className="w-4 h-4 accent-indigo-500" checked={openOnly} onChange={(e) => setOpenOnly(e.target.checked)} />
          Yalnızca çözülmemiş olanlar
        </label>
      </div>
      {list.length === 0 && <p className="text-sm text-(--text-muted)">Gösterilecek yanlış yok.</p>}
      <ul className="divide-y divide-(--border-subtle)">
        {list.map((m) => (
          <li key={m.id} className="py-3">
            <p className="text-xs text-(--text-muted)">
              {subjectName(m.subject_code)} · {m.topic_name ?? 'Konu yok'} · {num(m.review_count)} kez yanlış · {formatDate(m.last_encountered_at)}
              {m.is_solved && ' · sonradan çözdü'}
            </p>
            <div className="mt-1 text-sm text-(--text-primary) break-words">
              {m.content_text ? <MathText text={m.content_text} /> : `Soru: ${m.question_id}`}
            </div>
            <p className="mt-1 text-xs text-(--text-secondary)">
              {m.correct_answer && <>Doğru cevap: <strong>{m.correct_answer}</strong> · </>}
              Neden: {MISTAKE_CATEGORIES.find((c) => c.type === m.type)?.label ?? 'Belirtilmedi'}
            </p>
          </li>
        ))}
      </ul>
    </Card>
  )
}
