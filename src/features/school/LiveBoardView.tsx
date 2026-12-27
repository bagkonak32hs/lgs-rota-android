import { useEffect, useState } from 'react'
import { ArrowLeft, CheckCircle2, Hourglass, Play, UserCheck, Wifi } from 'lucide-react'
import { Button } from '@components/ui/Button'
import { Card } from '@components/ui/Card'
import { cn } from '@utils/cn'
import { clock, livePhase } from './live'
import { liveApi, type LiveBoard, type LiveBoardRow } from './liveApi'
import { LiveQuestionView, useLiveImages } from './LiveQuestionView'
import { ReportButtons } from './ReportButtons'
import type { SchoolSummary } from './schoolApi'
import { formatDateTime, num, percent, subjectName } from './schoolUtils'
import { discard } from './staffApi'
import { ConfirmButton, DataTable, Heading, Notice, StatTile } from './ui'
import { useAction, useAsync, usePolling } from './useAsync'

/** Sınavı yöneten ekran: bekleyenler, canlı takip, bitince sonuçlar. */
export function LiveBoardView({ school, examId, onBack }: { school: SchoolSummary; examId: string; onBack: () => void }) {
  const { data, error, reload } = useAsync(async () => {
    const board = await liveApi.board(examId)
    return { board, offset: board.now - Date.now() }
  }, examId)
  const action = useAction()
  const over = data?.board.over ?? false
  usePolling(() => { if (!over) reload() }, 4000)
  const act = (fn: () => Promise<unknown>) => void action.run(fn).then((ok) => { if (ok) reload() })

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="ghost" size="sm" leftIcon={<ArrowLeft size={16} />} onClick={onBack}>Canlı sınavlar</Button>
        <h3 className="min-w-0 flex-1 font-black break-words text-(--text-primary)">{data?.board.title}</h3>
        {data?.board.can_control && (over || data.board.starts_at === null) && (
          <ConfirmButton label="Sınavı sil" confirmLabel="Sınav ve sonuçları silinsin mi?" disabled={action.busy}
            onConfirm={() => void action.run(async () => { for (const p of await liveApi.remove(examId)) await discard(p) }).then((ok) => { if (ok) onBack() })} />
        )}
      </div>
      {(action.error ?? error) && <Notice kind="error">{action.error ?? error}</Notice>}
      {!data && !error && <p className="text-sm text-(--text-muted)">Yükleniyor…</p>}
      {data && (over ? <Results school={school} board={data.board} /> : <Control board={data.board} offset={data.offset} busy={action.busy} act={act} />)}
    </div>
  )
}

function useNow(offset: number): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 500)
    return () => clearInterval(timer)
  }, [])
  return now + offset
}

function rowStatus(r: LiveBoardRow, started: boolean): string {
  if (!r.joined) return 'Girmedi'
  if (r.submitted) return 'Bitirdi'
  if (!r.online) return 'Bağlantısı yok'
  return started ? 'Çözüyor' : 'Hazır'
}

function Control({ board, offset, busy, act }: { board: LiveBoard; offset: number; busy: boolean; act: (fn: () => Promise<unknown>) => void }) {
  const now = useNow(offset)
  const [asking, setAsking] = useState(false)
  const phase = livePhase({ ...board, submitted: false }, now)
  const joined = board.rows.filter((r) => r.joined)
  const started = phase !== 'waiting' && phase !== 'countdown'
  const running = phase === 'running' || phase === 'countdown'
  const allDone = started && joined.length > 0 && joined.every((r) => r.submitted)
  return (
    <>
      <Card>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <div className="min-w-0 flex-1">
            <p className="text-sm text-(--text-muted)">
              {phase === 'waiting' ? `${board.question_count} soru · ${board.duration_minutes} dakika${board.planned_at ? ` · Planlanan ${formatDateTime(board.planned_at)}` : ''}`
                : phase === 'countdown' ? 'Başlamasına' : phase === 'running' ? 'Kalan süre' : 'Süre doldu'}
            </p>
            <p role="timer" className="text-3xl font-black tabular-nums text-(--text-primary)">
              {phase === 'waiting' ? 'Öğrenciler bekleniyor' : phase === 'countdown' ? clock(board.starts_at! - now) : phase === 'running' ? clock(board.ends_at! - now) : 'Sonuçlar hazırlanıyor…'}
            </p>
          </div>
          {board.can_control && phase === 'waiting' && (
            <Button size="lg" loading={busy} leftIcon={<Play size={18} />} onClick={() => {
              if (!asking) { setAsking(true); return }
              setAsking(false)
              act(() => liveApi.start(board.id))
            }}>{asking ? 'Evet, herkes için başlat' : 'Başlat'}</Button>
          )}
          {board.can_control && running && (
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="secondary" disabled={busy} onClick={() => act(() => liveApi.extra(board.id, null, 5))}>Herkese +5 dk</Button>
              <ConfirmButton label="Sınavı bitir" confirmLabel="Herkes için bitsin mi?" disabled={busy} onConfirm={() => act(() => liveApi.finish(board.id))} />
            </div>
          )}
        </div>
        {asking && <div className="mt-3"><Notice kind="info">{joined.length} / {board.rows.length} öğrenci hazır. Başlayınca 10 saniyelik geri sayım olur; sonradan girenler kalan süreyi kullanır.</Notice></div>}
        {allDone && running && board.can_control && <div className="mt-3"><Notice kind="success">Giren herkes bitirdi. Sonuçları hemen açmak için sınavı bitirebilirsiniz.</Notice></div>}
      </Card>
      <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
        <StatTile icon={UserCheck} tone="indigo" label="Giren" value={`${joined.length} / ${board.rows.length}`} />
        <StatTile icon={Wifi} tone="amber" label="Bağlı" value={num(joined.filter((r) => r.online).length)} />
        <StatTile icon={CheckCircle2} tone="emerald" label="Bitiren" value={num(joined.filter((r) => r.submitted).length)} />
      </div>
      <Card>
        <Heading>Canlı takip</Heading>
        <DataTable head={['Öğrenci', 'Sınıf', 'Durum', 'Cevapladığı', 'Ekrandan çıkma', 'Ek süre', '']} numeric={[3, 4, 5]} empty="Bu sınıflarda katılmış öğrenci yok."
          rows={board.rows.map((r) => {
            const status = rowStatus(r, started)
            return {
              key: r.record_id,
              cells: [
                r.full_name, r.class_name,
                <span key="d" className="inline-flex items-center gap-2"><span aria-hidden className={cn('h-2 w-2 rounded-full', r.submitted ? 'bg-emerald-500' : !r.joined ? 'bg-(--border-strong)' : r.online ? 'bg-indigo-500' : 'bg-rose-500')} />{status}</span>,
                r.joined ? `${num(r.answered ?? 0)} / ${num(board.question_count)}` : '—', r.joined ? num(r.left_count) : '—', r.extra_minutes > 0 ? `+${r.extra_minutes} dk` : '—',
                board.can_control && !r.submitted && phase !== 'closed'
                  ? <Button key="e" size="xs" variant="ghost" disabled={busy} aria-label={`${r.full_name} için 5 dakika ek süre`} onClick={() => act(() => liveApi.extra(board.id, r.record_id, 5))}>+5 dk</Button> : '',
              ],
            }
          })} />
        <p className="mt-3 flex items-start gap-2 text-xs text-(--text-muted)"><Hourglass size={14} className="mt-0.5 shrink-0" />Ekrandan çıkma sayısı tek başına kopya kanıtı değildir; telefon araması veya bildirim de sayıyı artırır.</p>
      </Card>
    </>
  )
}

function Results({ school, board }: { school: SchoolSummary; board: LiveBoard }) {
  const { data, error } = useAsync(() => liveApi.results(board.id), board.id)
  const [openPos, setOpenPos] = useState<number | null>(null)
  const urlOf = useLiveImages(data?.questions.map((q) => q.image_path) ?? [])
  if (error) return <Notice kind="error">{error}</Notice>
  if (!data) return <p className="text-sm text-(--text-muted)">Sonuçlar yükleniyor…</p>

  const took = data.rows.filter((r) => r.net !== null)
  const average = took.length ? Math.round((100 * took.reduce((s, r) => s + Number(r.net), 0)) / took.length) / 100 : null
  const subjects = [...new Set(data.questions.map((q) => q.subject_code))]
  const perSubject = subjects.length > 1
  const head = ['Sıra', 'Öğrenci', 'Sınıf', 'Doğru', 'Yanlış', 'Boş', 'Net', ...(perSubject ? subjects.map((s) => `${subjectName(s)} net`) : [])]
  const table = data.rows.map((r) => [
    r.net === null ? 'Girmedi' : num(r.rank), r.full_name, r.class_name, num(r.correct), num(r.wrong), num(r.empty), num(r.net),
    ...(perSubject ? subjects.map((s) => num(r.subjects?.[s])) : []),
  ])
  const rate = (q: (typeof data.questions)[number]) => (took.length ? Math.round((100 * q.right_count) / took.length) : null)
  const hardest = [...data.questions].sort((a, b) => a.right_count - b.right_count || a.pos - b.pos)
  const questionHead = ['Soru', 'Ders', 'Konu', 'Doğru', 'Yanlış', 'Boş', 'Başarı']
  const questionRow = (q: (typeof data.questions)[number]) => [`${q.pos}. soru`, subjectName(q.subject_code), q.topic ?? '—', num(q.right_count), num(q.wrong_count), num(q.empty_count), percent(rate(q))]

  return (
    <>
      <div className="flex justify-end">
        <ReportButtons build={() => ({
          title: board.title, subtitle: `${school.name} · ${formatDateTime(new Date(board.starts_at!).toISOString())}`,
          tables: [{ heading: 'Sonuçlar', rows: [head, ...table] }, { heading: 'Sorular, en zordan kolaya', rows: [questionHead, ...hardest.map(questionRow)] }],
        })} />
      </div>
      <div className="grid grid-cols-2 gap-2.5 sm:gap-4">
        <StatTile icon={UserCheck} tone="indigo" label="Katılan" value={`${took.length} / ${data.rows.length}`} />
        <StatTile icon={CheckCircle2} tone="emerald" label="Ortalama net" value={num(average)} />
      </div>
      <Card>
        <Heading>Sonuçlar</Heading>
        <DataTable head={['Öğrenci', 'Sıra', ...head.slice(2)]} numeric={head.map((_, i) => i).filter((i) => i > 2)} empty="Bu sınıflarda katılmış öğrenci yok."
          rows={data.rows.map((r, i) => ({ key: r.record_id, cells: [table[i][1], table[i][0], ...table[i].slice(2)] }))} />
        <p className="mt-3 text-xs text-(--text-muted)">Nette 3 yanlış 1 doğruyu götürür.</p>
      </Card>
      {took.length > 0 && (
        <Card>
          <Heading>Sorular, en zordan kolaya</Heading>
          <ul className="divide-y divide-(--border-subtle)">
            {hardest.map((q) => (
              <li key={q.pos}>
                <button type="button" aria-expanded={openPos === q.pos} onClick={() => setOpenPos(openPos === q.pos ? null : q.pos)} className="flex w-full items-center gap-3 py-3 text-left">
                  <span className="min-w-0 flex-1">
                    <span className="line-clamp-1 text-sm font-semibold break-words text-(--text-primary)">{q.pos}. {q.body}</span>
                    <span className="block text-xs text-(--text-muted)">{subjectName(q.subject_code)}{q.topic && ` · ${q.topic}`} · {q.right_count} doğru, {q.wrong_count} yanlış, {q.empty_count} boş</span>
                  </span>
                  <span className="shrink-0 text-sm font-black tabular-nums text-(--text-primary)">{percent(rate(q))}</span>
                </button>
                {openPos === q.pos && <div className="pb-4"><LiveQuestionView question={q} imageUrl={urlOf(q.image_path)} correct={q.correct} solution={q.solution} /></div>}
              </li>
            ))}
          </ul>
        </Card>
      )}
    </>
  )
}
