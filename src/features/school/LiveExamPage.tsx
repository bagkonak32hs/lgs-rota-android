import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, CheckCircle2, CircleDashed, CloudOff, Hourglass, Radio, Trophy, XCircle } from 'lucide-react'
import { Card } from '@components/ui/Card'
import { Button } from '@components/ui/Button'
import { cn } from '@utils/cn'
import { useStudentStore } from '@app/stores/studentStore'
import { getPageCrop } from '@utils/lgsPageMap'
import { arrange, clock, isPage, livePhase, type ShownQuestion } from './live'
import { liveApi, type OpenLiveExam } from './liveApi'
import { LiveQuestionView, useLiveImages } from './LiveQuestionView'
import { errorText, formatDateTime, num, subjectName } from './schoolUtils'
import { Notice, StatTile } from './ui'
import { setBackGuard } from '@platform/backGuard'

/** /okulum/sinav/:examId — canlı sınav: bekleme, geri sayım, sınav ve sonuç */
export default function LiveExamPage() {
  const studentId = useStudentStore((s) => s.profile?.id)
  const { examId = '' } = useParams()
  if (!studentId) return null
  return <LiveExam key={`${examId}:${studentId}`} examId={examId} studentId={studentId} />
}

type Answers = Array<number | null>
type UrlOf = (path: string | null) => string | undefined
interface Draft { answers: Answers; left: number }

function readDraft(key: string): Draft | null {
  try {
    const d = JSON.parse(localStorage.getItem(key) ?? 'null') as Draft | null
    return d && Array.isArray(d.answers) ? d : null
  } catch {
    return null
  }
}

/**
 * Sınavın sunucuyla eşitlenmesi. Her cevap hemen gönderilir; bağlantı yoksa cihazda bekler ve bağlantı gelince gider.
 * Aynı anda tek istek çalışır; böylece eski cevap yenisinin üzerine yazılamaz.
 */
function useLiveExam(examId: string, studentId: string) {
  const draftKey = `sk_school_live_${examId}_${studentId}`
  const [exam, setExam] = useState<OpenLiveExam | null>(null)
  const [answers, setAnswers] = useState<Answers>([])
  const [error, setError] = useState<string | null>(null)
  const [unsaved, setUnsaved] = useState(false)
  const [offset, setOffset] = useState(0)
  const [now, setNow] = useState(() => Date.now())
  const live = useRef({ answers: [] as Answers, dirty: false, left: 0, pos: null as number | null, busy: false, again: false, submit: false, opened: false, gone: false })

  const open = useCallback(async () => {
    const e = await liveApi.open(examId, studentId)
    const l = live.current
    if (l.gone) return
    if (!l.opened) {
      // Gönderilememiş cevaplar cihazda kaldıysa onlardan devam edilir
      const draft = e.over || e.submitted ? null : readDraft(draftKey)
      const fits = draft?.answers.length === e.question_count
      l.answers = fits ? draft!.answers : e.answers ?? Array<number | null>(e.question_count).fill(null)
      l.left = Math.max(e.left_count, draft?.left ?? 0)
      l.dirty = fits
      l.opened = true
      setUnsaved(fits)
    } else if (e.over && e.answers) {
      l.answers = e.answers
    }
    if (e.over) localStorage.removeItem(draftKey)
    setAnswers(l.answers)
    setOffset(e.now - Date.now())
    setExam(e)
  }, [examId, studentId, draftKey])

  const sync = useCallback(async (): Promise<void> => {
    const l = live.current
    if (l.busy) {
      l.again = true
      return
    }
    l.busy = true
    try {
      if (!l.opened) {
        await open()
      } else {
        const sent = l.dirty ? l.answers : null
        const submit = l.submit
        const s = await liveApi.ping(examId, studentId, { answers: sent, pos: l.pos, left: l.left, submit })
        // Gönderilirken yeni cevap işaretlendiyse o hâlâ bekliyor
        if (sent && (s.saved || s.submitted || s.over) && l.answers === sent) {
          l.dirty = false
          localStorage.removeItem(draftKey)
        }
        if (submit) l.submit = false
        if (l.gone) return
        setOffset(s.now - Date.now())
        setUnsaved(l.dirty)
        setExam((old) => old && { ...old, ...s })
      }
      if (!l.gone) setError(null)
    } catch (e) {
      if (!l.gone) setError(errorText(e))
    } finally {
      l.busy = false
      if (l.again) {
        l.again = false
        void sync()
      }
    }
  }, [examId, studentId, draftKey, open])

  const phase = exam ? livePhase(exam, now + offset) : null
  const needsOpen = exam !== null && ((phase === 'running' && !exam.questions) || (phase === 'over' && exam.joined && !exam.result))

  useEffect(() => {
    const l = live.current
    l.gone = false
    void sync()
    const timer = setInterval(() => setNow(Date.now()), 500)
    return () => {
      clearInterval(timer)
      if (l.dirty) void sync()
      l.gone = true
    }
  }, [sync])

  // Sorular başlama anında, sonuçlar herkes bitince ayrıca istenir
  useEffect(() => {
    if (!needsOpen) return
    const load = () => void open().catch((e: unknown) => setError(errorText(e)))
    load()
    const timer = setInterval(load, 4000)
    return () => clearInterval(timer)
  }, [needsOpen, open])

  const every = phase === 'over' ? null : error || unsaved ? 3000 : phase === 'waiting' || phase === null ? 4000 : phase === 'running' ? 20_000 : 6000
  useEffect(() => {
    if (every === null) return
    const timer = setInterval(() => void sync(), every)
    const wake = () => { if (!document.hidden) void sync() }
    document.addEventListener('visibilitychange', wake)
    window.addEventListener('online', wake)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', wake)
      window.removeEventListener('online', wake)
    }
  }, [every, sync])

  // Süre dolduğu an bekleyen son cevap gönderilir (sunucu 15 saniye daha kabul eder)
  useEffect(() => {
    if (phase === 'closed') void sync()
  }, [phase, sync])

  useEffect(() => {
    if (phase !== 'running') return
    const count = () => {
      if (!document.hidden) return
      live.current.left += 1
      void sync()
    }
    document.addEventListener('visibilitychange', count)
    return () => document.removeEventListener('visibilitychange', count)
  }, [phase, sync])

  useEffect(() => {
    if (phase !== 'running') return
    setBackGuard('Sınavdan çıkmak için tekrar basın')
    return () => setBackGuard(null)
  }, [phase])

  const choose = useCallback((pos: number, option: number | null) => {
    const l = live.current
    l.answers = l.answers.map((a, i) => (i === pos - 1 ? option : a))
    l.pos = pos
    l.dirty = true
    localStorage.setItem(draftKey, JSON.stringify({ answers: l.answers, left: l.left } satisfies Draft))
    setAnswers(l.answers)
    setUnsaved(true)
    void sync()
  }, [draftKey, sync])

  const visit = useCallback((pos: number) => { live.current.pos = pos }, [])
  const submit = useCallback(() => {
    live.current.submit = true
    return sync()
  }, [sync])

  return { exam, answers, error, unsaved, phase, now: now + offset, choose, visit, submit }
}

function LiveExam({ examId, studentId }: { examId: string; studentId: string }) {
  const navigate = useNavigate()
  const { exam, answers, error, unsaved, phase, now, choose, visit, submit } = useLiveExam(examId, studentId)
  const questions = exam?.questions
  const shuffle = exam?.shuffle ?? false
  const shown = useMemo(() => arrange(questions ?? [], shuffle, `${examId}:${studentId}`), [questions, shuffle, examId, studentId])
  const urlOf = useLiveImages(shown.map((s) => s.question.image_path))

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      {phase !== 'running' && <Button variant="ghost" size="sm" leftIcon={<ArrowLeft size={16} />} onClick={() => navigate('/okulum')}>Okulum</Button>}
      {!exam && (error ? <Notice kind="error">{error}</Notice> : <p className="text-sm text-(--text-muted)">Yükleniyor…</p>)}
      {exam && phase === 'waiting' && (
        <Center icon={Radio} title={exam.title}>
          <p className="text-(--text-primary)">Hazırsın. Öğretmenin başlatınca sınav burada kendiliğinden açılacak.</p>
          <p>{exam.question_count} soru · {exam.duration_minutes} dakika{exam.planned_at && ` · Planlanan saat ${formatDateTime(exam.planned_at)}`}</p>
          <p>Bu sayfayı açık tut. Sınav sırasında sayfadan ayrıldığında öğretmenin bunu görür.</p>
          {error && <Notice kind="error">{error}</Notice>}
        </Center>
      )}
      {exam && phase === 'countdown' && (
        <Center icon={Hourglass} title={exam.title}>
          <p>Sınav başlıyor</p>
          <p className="text-6xl font-black tabular-nums text-indigo-500" role="timer">{Math.ceil((exam.starts_at! - now) / 1000)}</p>
        </Center>
      )}
      {exam && phase === 'running' && (shown.length > 0
        ? <Paper exam={exam} shown={shown} urlOf={urlOf} answers={answers} left={exam.ends_at! - now} error={error} unsaved={unsaved} onChoose={choose} onVisit={visit} onSubmit={submit} />
        : <Center icon={Hourglass} title={exam.title}><p>Sorular geliyor…</p>{error && <Notice kind="error">{error}</Notice>}</Center>)}
      {exam && (phase === 'submitted' || phase === 'closed') && (
        <Center icon={CheckCircle2} title={phase === 'submitted' ? 'Sınavını bitirdin' : exam.finished ? 'Öğretmenin sınavı bitirdi' : 'Süre doldu'}>
          {unsaved
            ? <Notice kind="error">Son cevapların gönderilemedi. İnternetini kontrol et, sayfayı kapatma.</Notice>
            : <p className="text-(--text-primary)">Cevapların kaydedildi.</p>}
          <p>Sonuçlar ve doğru cevaplar, sınav herkes için bitince burada açılacak.</p>
        </Center>
      )}
      {exam && phase === 'over' && <Result exam={exam} shown={shown} urlOf={urlOf} answers={answers} />}
    </div>
  )
}

function Center({ icon: Icon, title, children }: { icon: typeof Radio; title: string; children: React.ReactNode }) {
  return (
    <Card>
      <div className="flex flex-col items-center gap-3 py-8 text-center text-sm text-(--text-muted)">
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-500/15 text-indigo-500"><Icon size={26} /></span>
        <h1 className="text-xl font-black break-words text-(--text-primary)">{title}</h1>
        <div className="max-w-sm space-y-3">{children}</div>
      </div>
    </Card>
  )
}

/** Şıkları öğrencinin sırasıyla gösterir, seçimi asıl şıkka çevirir. */
function Shown({ item, url, answer, onChoose, reveal }: {
  item: ShownQuestion
  url: string | undefined
  answer: number | null
  onChoose?: (option: number | null) => void
  reveal?: boolean
}) {
  const { question, order } = item
  return (
    <LiveQuestionView question={{ ...question, options: order.map((i) => question.options[i]) }} imageUrl={url}
      selected={answer === null ? null : order.indexOf(answer)}
      onSelect={onChoose && ((i) => onChoose(order[i] === answer ? null : order[i]))}
      correct={reveal && question.correct !== undefined ? order.indexOf(question.correct) : undefined} solution={reveal ? question.solution : undefined} />
  )
}

function Paper({ exam, shown, urlOf, answers, left, error, unsaved, onChoose, onVisit, onSubmit }: {
  exam: OpenLiveExam
  shown: ShownQuestion[]
  urlOf: UrlOf
  answers: Answers
  left: number
  error: string | null
  unsaved: boolean
  onChoose: (pos: number, option: number | null) => void
  onVisit: (pos: number) => void
  onSubmit: () => Promise<void>
}) {
  const [index, setIndex] = useState(0)
  const [asking, setAsking] = useState(false)
  const [sending, setSending] = useState(false)
  const item = shown[index]
  const pos = item.question.pos
  const empty = answers.filter((a) => a === null).length
  const offline = unsaved && error !== null
  // Okul görsellerinin geçici adresi uzun sınavda dolmasın diye hepsi, büyük LGS sayfalarından yalnızca sıradakiler önceden indirilir
  const ahead = shown.filter((s, i) => (isPage(s.question.image_path) ? i > index && i <= index + 3 : s.question.image_path !== null)).map((s) => getPageCrop(s.question)?.url ?? urlOf(s.question.image_path)).filter(Boolean).join('|')
  useEffect(() => { for (const u of ahead.split('|')) if (u) new Image().src = u }, [ahead])

  function go(i: number) {
    setIndex(i)
    setAsking(false)
    onVisit(shown[i].question.pos)
    window.scrollTo({ top: 0 })
  }

  return (
    <>
      <div className="sticky top-2 z-10 rounded-2xl border border-(--border-default) bg-(--bg-surface) p-3 shadow-lg sm:p-4">
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <h1 className="truncate font-black text-(--text-primary)">{exam.title}</h1>
            <p className="text-xs text-(--text-muted)">{shown.length - empty} / {shown.length} cevaplandı{exam.extra_minutes > 0 && ` · +${exam.extra_minutes} dk ek süre`}</p>
          </div>
          <span role="timer" aria-label="Kalan süre" className={cn('rounded-xl px-3 py-1.5 text-lg font-black tabular-nums', left < 300_000 ? 'bg-rose-600 text-white' : 'bg-indigo-600 text-white')}>{clock(left)}</span>
        </div>
      </div>
      {offline && (
        <p role="alert" className="flex items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3.5 py-2.5 text-sm text-(--text-primary)">
          <CloudOff size={17} className="shrink-0 text-amber-500" />Bağlantı yok. Cevapların cihazında duruyor, bağlantı gelince gönderilecek. Devam edebilirsin.
        </p>
      )}
      <Card>
        <h2 className="mb-3 text-sm font-black text-indigo-500">Soru {index + 1} · {subjectName(item.question.subject_code)}</h2>
        <Shown key={pos} item={item} url={urlOf(item.question.image_path)} answer={answers[pos - 1]} onChoose={(o) => { setAsking(false); onChoose(pos, o) }} />
      </Card>
      <div className="grid grid-cols-2 gap-3">
        <Button variant="secondary" disabled={index === 0} leftIcon={<ArrowLeft size={16} />} onClick={() => go(index - 1)}>Önceki</Button>
        <Button disabled={index === shown.length - 1} rightIcon={<ArrowRight size={16} />} onClick={() => go(index + 1)}>Sonraki</Button>
      </div>
      <Card>
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(2.75rem,1fr))] gap-1.5" aria-label="Sorular">
          {shown.map((s, i) => {
            const done = answers[s.question.pos - 1] !== null
            return (
              <li key={s.question.pos}>
                <button type="button" aria-label={`Soru ${i + 1}, ${done ? 'cevaplandı' : 'boş'}`} aria-current={i === index || undefined} onClick={() => go(i)}
                  className={cn('h-11 w-full rounded-xl border text-sm font-bold tabular-nums', done ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-(--border-default) text-(--text-primary)', i === index && 'ring-2 ring-indigo-400 ring-offset-2 ring-offset-(--bg-surface)')}>
                  {i + 1}
                </button>
              </li>
            )
          })}
        </ul>
        <div className="mt-4 space-y-3">
          {asking && <Notice kind="info">{empty > 0 ? `${empty} soru boş. ` : ''}Bitirdikten sonra geri dönemezsin. Emin misin?</Notice>}
          <Button fullWidth variant={asking ? 'primary' : 'secondary'} loading={sending} onClick={() => {
            if (!asking) { setAsking(true); return }
            setSending(true)
            void onSubmit().finally(() => setSending(false))
          }}>{asking ? 'Evet, sınavı bitir' : 'Sınavı bitir'}</Button>
          {error && !offline && <Notice kind="error">{error}</Notice>}
        </div>
      </Card>
    </>
  )
}

function Result({ exam, shown, urlOf, answers }: { exam: OpenLiveExam; shown: ShownQuestion[]; urlOf: UrlOf; answers: Answers }) {
  return (
    <>
      <h1 className="text-xl font-black break-words text-(--text-primary)">{exam.title}</h1>
      {!exam.joined && <Notice kind="info">Bu sınava katılmadın. Soruları ve çözümleri yine de inceleyebilirsin.</Notice>}
      {exam.result && (
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-4">
          <StatTile icon={Trophy} tone="amber" label="Net" value={num(exam.result.net)} />
          <StatTile icon={CheckCircle2} tone="emerald" label="Doğru" value={num(exam.result.correct)} />
          <StatTile icon={XCircle} tone="rose" label="Yanlış" value={num(exam.result.wrong)} />
          <StatTile icon={CircleDashed} tone="indigo" label="Boş" value={num(exam.result.empty)} />
        </div>
      )}
      <p className="text-xs text-(--text-muted)">Nette 3 yanlış 1 doğruyu götürür.</p>
      {shown.map((s, i) => (
        <Card key={s.question.pos}>
          <h2 className="mb-3 text-sm font-black text-indigo-500">Soru {i + 1} · {subjectName(s.question.subject_code)}</h2>
          <Shown item={s} url={urlOf(s.question.image_path)} answer={exam.joined ? answers[s.question.pos - 1] ?? null : null} reveal />
        </Card>
      ))}
    </>
  )
}
