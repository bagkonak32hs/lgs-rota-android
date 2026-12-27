import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, CheckCircle2, CircleDashed, XCircle } from 'lucide-react'
import { Card } from '@components/ui/Card'
import { Button } from '@components/ui/Button'
import { useStudentStore } from '@app/stores/studentStore'
import { QuestionView, useFileUrls } from './QuestionView'
import { staffApi, type OpenTest } from './staffApi'
import { formatDate, num } from './schoolUtils'
import { Notice, ProgressBar, StatTile } from './ui'
import { useAction, useAsync } from './useAsync'

/** /okulum/test/:testId — öğretmenin hazırladığı testi çözme ve sonucu görme */
export default function SchoolTestPage() {
  const studentId = useStudentStore((s) => s.profile?.id)
  const { testId = '' } = useParams()
  const navigate = useNavigate()
  const { data, error, reload } = useAsync(() => (studentId ? staffApi.openTest(testId, studentId) : new Promise<OpenTest>(() => {})), `${testId}:${studentId}`)
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <Button variant="ghost" size="sm" leftIcon={<ArrowLeft size={16} />} onClick={() => navigate('/okulum')}>Okulum</Button>
      {error && <Notice kind="error">{error}</Notice>}
      {!data && !error && <p className="text-sm text-(--text-muted)">Yükleniyor…</p>}
      {data && studentId && <TestBody key={data.id} test={data} studentId={studentId} onSubmitted={reload} />}
    </div>
  )
}

function readDraft(key: string, count: number): Array<number | null> {
  try {
    const saved = JSON.parse(sessionStorage.getItem(key) ?? 'null') as Array<number | null> | null
    if (Array.isArray(saved) && saved.length === count) return saved
  } catch { /* bozuk taslak yok sayılır */ }
  return Array<number | null>(count).fill(null)
}

function TestBody({ test, studentId, onSubmitted }: { test: OpenTest; studentId: string; onSubmitted: () => void }) {
  // Yalnızca gönderilmemiş işaretler sayfa yenilenince kaybolmasın diye tutulur; sonuç veritabanındadır
  const draftKey = `sk_school_test_${test.id}_${studentId}`
  const [answers, setAnswers] = useState(() => readDraft(draftKey, test.questions.length))
  const [asking, setAsking] = useState(false)
  const { busy, error, run } = useAction()
  const urls = useFileUrls(test.questions.map((q) => q.image_path))
  const filled = answers.filter((a) => a !== null).length
  const empty = test.questions.length - filled

  function choose(i: number, option: number) {
    const next = answers.map((a, j) => (j === i ? (a === option ? null : option) : a))
    setAnswers(next)
    setAsking(false)
    sessionStorage.setItem(draftKey, JSON.stringify(next))
  }

  async function submit() {
    if (empty > 0 && !asking) {
      setAsking(true)
      return
    }
    if (await run(() => staffApi.submitTest(test.id, studentId, answers))) {
      sessionStorage.removeItem(draftKey)
      onSubmitted()
      window.scrollTo({ top: 0 })
    }
  }

  return (
    <>
      <div>
        <h1 className="text-xl font-black break-words text-(--text-primary)">{test.title}</h1>
        <p className="text-sm text-(--text-muted)">{test.questions.length} soru · Son gün {formatDate(test.due_at)}</p>
      </div>
      {test.result ? (
        <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
          <StatTile icon={CheckCircle2} tone="emerald" label="Doğru" value={num(test.result.correct)} />
          <StatTile icon={XCircle} tone="rose" label="Yanlış" value={num(test.result.wrong)} />
          <StatTile icon={CircleDashed} tone="indigo" label="Boş" value={num(test.result.empty)} />
        </div>
      ) : <ProgressBar value={(filled / test.questions.length) * 100} />}
      {test.questions.map((q, i) => (
        <Card key={q.id}>
          <h2 className="mb-3 text-sm font-black text-indigo-500">Soru {i + 1}</h2>
          <QuestionView question={q} imageUrl={urls[q.image_path ?? '']} selected={test.result ? test.result.answers[i] : answers[i]}
            onSelect={test.result ? undefined : (o) => choose(i, o)} correct={q.correct} solution={q.solution} />
        </Card>
      ))}
      {!test.result && (
        <div className="space-y-3">
          {error && <Notice kind="error">{error}</Notice>}
          {asking && <Notice kind="info">{empty} soru boş. Yine de göndermek için tekrar bas.</Notice>}
          <Button fullWidth size="lg" loading={busy} onClick={() => void submit()}>{asking ? 'Boşlarla gönder' : 'Testi bitir ve gönder'}</Button>
          <p className="text-center text-xs text-(--text-muted)">Test bir kez gönderilir. Doğru cevapları gönderdikten sonra görürsün.</p>
        </div>
      )}
    </>
  )
}
