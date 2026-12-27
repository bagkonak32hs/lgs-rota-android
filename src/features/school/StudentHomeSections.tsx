import { useNavigate } from 'react-router-dom'
import { ClipboardList, FileQuestion, Megaphone, Target, Trophy, type LucideIcon } from 'lucide-react'
import { Card } from '@components/ui/Card'
import { Button } from '@components/ui/Button'
import { cn } from '@utils/cn'
import { ROOM_FORMAT_META, type StudentRoom } from '@engines/exam/StudentRoomService'
import { schoolApi, type StudentHome } from './schoolApi'
import type { StudentTask } from './insightApi'
import type { StudentTest } from './staffApi'
import { formatDate, formatDateTime, num } from './schoolUtils'
import { EmptyState, Notice, ProgressBar } from './ui'
import { useAction } from './useAsync'

type Assignment = StudentHome['assignments'][number]
type Exam = StudentHome['exams'][number]

function assignmentUrl(a: Assignment): string {
  return a.question_ids
    ? `/quiz/assignment?mode=assignment&questionIds=${a.question_ids.map(encodeURIComponent).join(',')}`
    : `/quiz/topic?topicId=${encodeURIComponent(a.topic_id ?? '')}`
}

const TAG = {
  done: 'bg-emerald-500/15 text-(--text-primary)',
  late: 'bg-rose-500/15 text-(--text-primary)',
  open: 'bg-indigo-500/15 text-(--text-primary)',
  idle: 'bg-(--bg-muted) text-(--text-secondary)',
}

function Tag({ tone, children }: { tone: keyof typeof TAG; children: React.ReactNode }) {
  return <span className={cn('inline-block rounded-full px-2.5 py-0.5 text-xs font-bold', TAG[tone])}>{children}</span>
}

function Section({ icon: Icon, title, empty, children }: { icon: LucideIcon; title: string; empty: string | null; children: React.ReactNode }) {
  return (
    <Card padding="none" className="p-4 sm:p-5">
      <h3 className="mb-3 flex items-center gap-2 font-black text-(--text-primary)"><Icon size={18} className="text-indigo-500" />{title}</h3>
      {empty ? <EmptyState icon={Icon}>{empty}</EmptyState> : <ul className="space-y-2.5">{children}</ul>}
    </Card>
  )
}

function Item({ id, isNew, isTarget, children }: { id: string; isNew: boolean; isTarget: boolean; children: React.ReactNode }) {
  return (
    <li id={`okul-${id}`} aria-current={isTarget || undefined}
      className={cn('rounded-2xl border bg-(--bg-subtle) p-3.5 sm:p-4', isTarget ? 'border-indigo-500 ring-2 ring-indigo-500/40' : 'border-(--border-default)')}>
      {isNew && <span className="mb-1.5 inline-block rounded-full bg-rose-500 px-2 py-0.5 text-[11px] font-black text-white">Yeni</span>}
      {children}
    </li>
  )
}

export function StudentHomeSections({ studentId, home, tests, tasks, fresh, targetId }: {
  studentId: string
  home: StudentHome
  tests: StudentTest[]
  tasks: StudentTask[]
  fresh: ReadonlySet<string>
  targetId: string | null
}) {
  const navigate = useNavigate()
  const { busy, error, run } = useAction()

  function startExam(exam: Exam) {
    void run(async () => {
      const e = await schoolApi.startExam(exam.id, studentId)
      const meta = ROOM_FORMAT_META[e.format]
      const room: StudentRoom = {
        id: e.id, title: e.title, format: e.format, visibility: 'code', inviteCode: '', scheduledAt: exam.starts_at,
        // tam denemede ilk oturum 75 dk; ikinci oturumun süresini LGS Arena kendisi başlatır
        durationMinutes: e.format === 'tam_lgs' ? 75 : meta.durationMinutes,
        questionCount: meta.questionCount, creatorId: '', creatorName: '', createdAt: exam.starts_at, participantCount: 0,
      }
      navigate('/lgs-arena', { state: { schoolExam: room } })
    })
  }

  const now = new Date()
  // Önce yapılacaklar (son günü yakın olan üstte), sonra tamamlananlar
  const assignments = [...home.assignments].sort((a, b) =>
    Number(Boolean(a.done_at)) - Number(Boolean(b.done_at)) || a.due_at.localeCompare(b.due_at))
  const mark = (id: string) => ({ id, isNew: fresh.has(id), isTarget: targetId === id })

  return (
    <>
      {error && <Notice kind="error">{error}</Notice>}
      <div className="grid items-start gap-5 lg:grid-cols-5">
        <div className="min-w-0 space-y-5 lg:col-span-3">
          <Section icon={ClipboardList} title="Ödevlerim" empty={assignments.length === 0 ? 'Şu an ödevin yok.' : null}>
            {assignments.map((a) => {
              const isLate = !a.done_at && new Date(a.due_at) < now
              return (
                <Item key={a.id} {...mark(a.id)}>
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                    <div className="min-w-0 flex-1">
                      <p className="font-bold break-words text-(--text-primary)">{a.title}</p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-(--text-muted)">
                        {a.done_at ? <Tag tone="done">Tamamladın</Tag> : isLate ? <Tag tone="late">Süresi geçti</Tag> : <Tag tone="open">Son gün {formatDate(a.due_at)}</Tag>}
                        <span>{a.done_at ? `${num(a.correct)} doğru` : `${num(a.answered)} / ${num(a.target)} soru`}</span>
                      </div>
                      {!a.done_at && <ProgressBar className="mt-2.5" value={(a.answered / Math.max(1, a.target)) * 100} />}
                    </div>
                    {!a.done_at && <Button size="sm" className="max-sm:w-full" onClick={() => navigate(assignmentUrl(a))}>{a.answered > 0 ? 'Devam et' : 'Başla'}</Button>}
                  </div>
                </Item>
              )
            })}
          </Section>

          {tasks.length > 0 && (
            <Section icon={Target} title="Sana özel görevler" empty={null}>
              {tasks.map((t) => {
                const isDone = t.answered >= t.target
                return (
                  <Item key={t.id} {...mark(t.id)}>
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                      <div className="min-w-0 flex-1">
                        <p className="font-bold break-words text-(--text-primary)">{t.topic_name}</p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-(--text-muted)">
                          {isDone ? <Tag tone="done">Tamamladın</Tag> : new Date(t.due_at) < now ? <Tag tone="late">Süresi geçti</Tag> : <Tag tone="open">Son gün {formatDate(t.due_at)}</Tag>}
                          <span>{num(t.answered)} / {num(t.target)} soru · {t.author_name}</span>
                        </div>
                        {!isDone && <ProgressBar className="mt-2.5" value={(100 * t.answered) / t.target} />}
                      </div>
                      {!isDone && <Button size="sm" className="max-sm:w-full" onClick={() => navigate(`/quiz/topic?topicId=${encodeURIComponent(t.topic_id)}`)}>{t.answered > 0 ? 'Devam et' : 'Başla'}</Button>}
                    </div>
                  </Item>
                )
              })}
            </Section>
          )}

          {tests.length > 0 && (
            <Section icon={FileQuestion} title="Öğretmenimin testleri" empty={null}>
              {[...tests].sort((a, b) => Number(Boolean(a.submitted_at)) - Number(Boolean(b.submitted_at)) || a.due_at.localeCompare(b.due_at)).map((t) => (
                <Item key={t.id} {...mark(t.id)}>
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                    <div className="min-w-0 flex-1">
                      <p className="font-bold break-words text-(--text-primary)">{t.title}</p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-(--text-muted)">
                        {t.submitted_at ? <Tag tone="done">Gönderdin</Tag> : new Date(t.due_at) < now ? <Tag tone="late">Süresi geçti</Tag> : <Tag tone="open">Son gün {formatDate(t.due_at)}</Tag>}
                        <span>{t.submitted_at ? `${num(t.correct)} doğru, ${num(t.wrong)} yanlış, ${num(t.empty)} boş` : `${num(t.question_count)} soru`}</span>
                      </div>
                    </div>
                    <Button size="sm" variant={t.submitted_at ? 'secondary' : 'primary'} className="max-sm:w-full" onClick={() => navigate(`/okulum/test/${t.id}`)}>{t.submitted_at ? 'Sonucum' : 'Çöz'}</Button>
                  </div>
                </Item>
              ))}
            </Section>
          )}

          <Section icon={Trophy} title="Okul denemeleri" empty={home.exams.length === 0 ? 'Planlanmış deneme yok.' : null}>
            {home.exams.map((e) => {
              const isOpen = now >= new Date(e.starts_at) && now <= new Date(e.ends_at)
              const info = e.attempt_id
                ? `${num(e.net)} net${e.rank ? ` · ${num(e.participants)} kişi içinde ${num(e.rank)}. sıra` : ' · sıralama süre bitince açıklanır'}`
                : isOpen ? `En geç başlama: ${formatDateTime(e.ends_at)}`
                : now < new Date(e.starts_at) ? `Başlangıç: ${formatDateTime(e.starts_at)}` : ''
              return (
                <Item key={e.id} {...mark(e.id)}>
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                    <div className="min-w-0 flex-1">
                      <p className="font-bold break-words text-(--text-primary)">{e.title}</p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-(--text-muted)">
                        {e.attempt_id ? <Tag tone="done">Girdin</Tag> : isOpen ? <Tag tone="open">Şimdi açık</Tag> : now < new Date(e.starts_at) ? <Tag tone="idle">Yaklaşıyor</Tag> : <Tag tone="idle">Katılmadın</Tag>}
                        <span>{ROOM_FORMAT_META[e.format].label}</span>
                        {info && <span>{info}</span>}
                      </div>
                    </div>
                    {e.attempt_id
                      ? <Button size="sm" variant="secondary" className="max-sm:w-full" onClick={() => navigate(`/exam/result/${e.attempt_id}`)}>Sonucum</Button>
                      : isOpen && <Button size="sm" className="max-sm:w-full" loading={busy} onClick={() => startExam(e)}>Sınava gir</Button>}
                  </div>
                </Item>
              )
            })}
          </Section>
        </div>

        <div className="min-w-0 lg:col-span-2">
          <Section icon={Megaphone} title="Duyurular" empty={home.announcements.length === 0 ? 'Henüz duyuru yok.' : null}>
            {home.announcements.map((n) => (
              <Item key={n.id} {...mark(n.id)}>
                <p className="font-bold break-words text-(--text-primary)">{n.title}</p>
                <p className="mt-1 text-sm whitespace-pre-wrap break-words text-(--text-secondary)">{n.body}</p>
                <p className="mt-2 text-xs text-(--text-muted)">{n.author_name} · {formatDateTime(n.created_at)}</p>
              </Item>
            ))}
          </Section>
        </div>
      </div>
    </>
  )
}
