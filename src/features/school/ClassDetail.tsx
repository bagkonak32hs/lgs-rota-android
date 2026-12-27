import { useState } from 'react'
import { ArrowLeft, Download, RefreshCw, UserPlus } from 'lucide-react'
import { Card } from '@components/ui/Card'
import { Button } from '@components/ui/Button'
import { cn } from '@utils/cn'
import { schoolApi, type AddedStudent, type SchoolClass, type SchoolSummary } from './schoolApi'
import { downloadCsv, formatDate, num, parseStudentNames } from './schoolUtils'
import { AssignmentsSection } from './AssignmentsSection'
import { ReportButtons } from './ReportButtons'
import { SendReport } from './SendReport'
import { StudentDetail } from './StudentDetail'
import { classReport } from './report'
import { ConfirmButton, CopyCode, Field, Notice, Tabs, inputClass, responsiveTable } from './ui'
import { useAction, useAsync } from './useAsync'

export function ClassDetail({ school, cls, classes, onBack, onChanged }: {
  school: SchoolSummary
  cls: SchoolClass
  classes: SchoolClass[]
  onBack: () => void
  onChanged: () => void
}) {
  const canManage = school.my_role !== 'teacher'
  const canWrite = canManage && school.is_writable
  const { data, error, reload } = useAsync(async () => {
    const [report, weak, assignments, roster, members, teacherIds] = await Promise.all([
      schoolApi.classReport(cls.id),
      schoolApi.weakTopics(cls.id),
      schoolApi.assignments(cls.id),
      canManage ? schoolApi.roster(cls.id) : [],
      canManage ? schoolApi.members(school.id) : [],
      canManage ? schoolApi.classTeacherIds(cls.id) : ([] as string[]),
    ])
    return { report, weak, assignments, roster: new Map(roster.map((r) => [r.id, r])), members, teacherIds }
  }, cls.id)
  const action = useAction()
  const [namesText, setNamesText] = useState('')
  const [tab, setTab] = useState<'students' | 'assignments'>('students')
  const [studentId, setStudentId] = useState<string | null>(null)
  const [added, setAdded] = useState<AddedStudent[]>([])
  const names = parseStudentNames(namesText)
  const seatsLeft = school.student_quota - school.students_used

  const act = async (fn: () => Promise<unknown>) => {
    if (await action.run(fn)) { reload(); onChanged() }
  }

  async function addStudents(e: React.FormEvent) {
    e.preventDefault()
    await act(async () => {
      setAdded(await schoolApi.addStudents(cls.id, names))
      setNamesText('')
    })
  }

  async function removeClass() {
    if (await action.run(() => schoolApi.deleteClass(cls.id))) { onChanged(); onBack() }
  }

  if (studentId) {
    return <StudentDetail recordId={studentId} schoolName={school.name} className={cls.name} canWrite={school.is_writable} onBack={() => setStudentId(null)} />
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="ghost" size="sm" leftIcon={<ArrowLeft size={16} />} onClick={onBack}>Sınıflar</Button>
        <h2 className="flex-1 text-xl font-black text-(--text-primary)">{cls.name}</h2>
        {data && data.report.length > 0 && (
          <ReportButtons build={() => classReport(school.name, cls.name, new Date().toISOString(), { students: data.report, weak_topics: data.weak, assignments: data.assignments })} />
        )}
        {canWrite && data?.report.length === 0 && (
          <ConfirmButton label="Sınıfı sil" confirmLabel="Sınıf silinsin mi?" disabled={action.busy} onConfirm={() => void removeClass()} />
        )}
      </div>

      <Tabs value={tab} onChange={(v) => { setTab(v); reload() }} items={[['students', 'Öğrenciler'], ['assignments', 'Ödevler']]} />
      {tab === 'assignments' && <AssignmentsSection cls={cls} canWrite={school.is_writable} />}

      {tab === 'students' && <>
      {(action.error ?? error) && <Notice kind="error">{action.error ?? error}</Notice>}
      {!data && !error && <p className="text-sm text-(--text-muted)">Yükleniyor…</p>}

      {canWrite && (
        <Card>
          <h3 className="text-sm font-bold text-(--text-primary)">Öğrenci kaydet</h3>
          <p className="mt-1 mb-3 text-xs text-(--text-muted)">
            Her satıra bir ad soyad yazın ya da listeyi yapıştırın. Kalan kota: <strong>{seatsLeft}</strong>
          </p>
          <form onSubmit={addStudents} className="space-y-3">
            <Field label="Öğrenci listesi">
              <textarea className={inputClass} rows={4} value={namesText} onChange={(e) => setNamesText(e.target.value)} placeholder={'Ayşe Yılmaz\nMehmet Demir'} />
            </Field>
            {names.length > seatsLeft && <Notice kind="error">{names.length} isim var, kotada {seatsLeft} yer kaldı.</Notice>}
            <Button type="submit" loading={action.busy} disabled={names.length === 0 || names.length > seatsLeft} leftIcon={<UserPlus size={16} />}>
              {names.length > 0 ? `${names.length} öğrenci kaydet` : 'Öğrenci kaydet'}
            </Button>
          </form>
          {added.length > 0 && (
            <div className="mt-3">
              <Notice kind="success">
                <p>{added.length} öğrenci kaydedildi. Kodları öğrencilere dağıtın; öğrenci menüdeki Okulum sayfasından girer. Kodlar 30 gün geçerlidir.</p>
                <Button size="xs" variant="secondary" className="mt-2" leftIcon={<Download size={13} />}
                  onClick={() => downloadCsv(`${cls.name}-ogrenci-kodlari.csv`, [['Ad Soyad', 'Sınıf', 'Kod'], ...added.map((a) => [a.student_name, cls.name, a.code])])}>
                  Kod listesini indir
                </Button>
              </Notice>
            </div>
          )}
        </Card>
      )}

      {data && (
        <Card padding="none">
          <h3 className="px-5 pt-5 pb-2 text-sm font-bold text-(--text-primary)">Öğrenciler ({data.report.length})</h3>
          {data.report.length === 0 ? (
            <p className="px-5 pb-5 text-sm text-(--text-muted)">Bu sınıfta henüz öğrenci yok.</p>
          ) : (
            <div className="overflow-x-auto max-sm:px-4 max-sm:pb-4">
              <table className="w-full text-sm max-sm:block">
                <thead className={responsiveTable.head}>
                  <tr className="text-left text-xs text-(--text-muted) border-b border-(--border-subtle)">
                    <th className="px-5 py-2 font-semibold">Ad soyad</th>
                    <th className="px-3 py-2 font-semibold">Son giriş</th>
                    <th className="px-3 py-2 font-semibold text-right">Test (30 gün)</th>
                    <th className="px-3 py-2 font-semibold text-right">Deneme</th>
                    <th className="px-3 py-2 font-semibold text-right">Ort. net</th>
                    <th className="px-3 py-2 font-semibold text-right">Son net</th>
                    <th className="px-3 py-2 font-semibold text-right">Hakimiyet</th>
                    {canManage && <th className="px-5 py-2 font-semibold">İşlem</th>}
                  </tr>
                </thead>
                <tbody className={responsiveTable.body}>
                  {data.report.map((r) => {
                    const pending = data.roster.get(r.record_id)
                    const expired = pending?.code_expires_at && new Date(pending.code_expires_at) <= new Date()
                    return (
                      <tr key={r.record_id} className={responsiveTable.row}>
                        <td className={cn('px-5 py-2.5', responsiveTable.title)}>
                          {r.joined
                            ? <button type="button" className="text-left underline decoration-indigo-400 underline-offset-4" onClick={() => setStudentId(r.record_id)}>{r.full_name}</button>
                            : r.full_name}
                        </td>
                        {r.joined ? (
                          <>
                            <td data-label="Son giriş" className={cn('px-3 py-2.5 whitespace-nowrap', responsiveTable.cell)}>{formatDate(r.last_active_at)}</td>
                            <td data-label="Test (30 gün)" className={cn('px-3 py-2.5 text-right', responsiveTable.cell)}>{r.quizzes_30d}</td>
                            <td data-label="Deneme" className={cn('px-3 py-2.5 text-right', responsiveTable.cell)}>{r.exam_count}</td>
                            <td data-label="Ort. net" className={cn('px-3 py-2.5 text-right', responsiveTable.cell)}>{num(r.avg_net)}</td>
                            <td data-label="Son net" className={cn('px-3 py-2.5 text-right', responsiveTable.cell)}>{num(r.last_net)}</td>
                            <td data-label="Hakimiyet" className={cn('px-3 py-2.5 text-right', responsiveTable.cell)}>{r.mastery_avg === null ? '—' : `%${num(r.mastery_avg)}`}</td>
                          </>
                        ) : (
                          <td colSpan={6} className="px-3 py-2.5 text-(--text-muted) max-sm:block max-sm:px-0 max-sm:py-1">
                            <span className="inline-flex flex-wrap items-center gap-x-3">
                              {expired ? 'Kodun süresi doldu' : 'Katılım bekleniyor'}
                              {pending?.join_code && !expired && <CopyCode code={pending.join_code} />}
                              {canWrite && (
                                <Button size="xs" variant="ghost" disabled={action.busy} leftIcon={<RefreshCw size={12} />}
                                  onClick={() => void act(() => schoolApi.renewCode(r.record_id))}>Kodu yenile</Button>
                              )}
                            </span>
                          </td>
                        )}
                        {canManage && (
                          <td className="px-5 py-2.5 max-sm:block max-sm:px-0 max-sm:pt-2.5 max-sm:pb-0">
                            <span className="flex items-center gap-1 max-sm:justify-between">
                              {canWrite && classes.length > 1 && (
                                <select
                                  aria-label={`${r.full_name} için sınıf değiştir`}
                                  className="min-h-7 rounded-lg bg-(--bg-subtle) border border-(--border-default) px-2 text-xs text-(--text-primary)"
                                  value={cls.id} disabled={action.busy}
                                  onChange={(e) => void act(() => schoolApi.moveStudent(r.record_id, e.target.value))}
                                >
                                  {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                                </select>
                              )}
                              <ConfirmButton label="Çıkar" confirmLabel="Kaydı sil?" disabled={action.busy}
                                onConfirm={() => void act(() => schoolApi.removeStudent(r.record_id))} />
                            </span>
                          </td>
                        )}
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {data && (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <h3 className="mb-2 text-sm font-bold text-(--text-primary)">En zayıf konular</h3>
            {data.weak.length === 0 && <p className="text-sm text-(--text-muted)">Öğrenciler test çözdükçe burada görünür.</p>}
            <ul className="space-y-2.5">
              {data.weak.map((t) => (
                <li key={`${t.subject_code}-${t.topic_id}`}>
                  <div className="flex justify-between gap-3 text-sm">
                    <span className="text-(--text-primary)">{t.topic_name}</span>
                    <span className="shrink-0 font-bold tabular-nums text-(--text-primary)">%{num(t.avg_score)}</span>
                  </div>
                  <p className="text-xs text-(--text-muted)">{t.student_count} öğrenci çalıştı</p>
                </li>
              ))}
            </ul>
          </Card>

          {canManage && (
            <Card>
              <h3 className="mb-2 text-sm font-bold text-(--text-primary)">Sınıfın öğretmenleri</h3>
              {data.members.every((m) => m.role !== 'teacher') && (
                <p className="text-sm text-(--text-muted)">Önce Personel bölümünden öğretmen davet edin.</p>
              )}
              {data.members.filter((m) => m.role === 'teacher').map((m) => (
                <label key={m.user_id} className="flex items-center gap-2.5 min-h-11 text-sm text-(--text-primary)">
                  <input type="checkbox" className="w-4 h-4 accent-indigo-500" disabled={!canWrite || action.busy}
                    checked={data.teacherIds.includes(m.user_id)}
                    onChange={(e) => void act(() => schoolApi.setClassTeacher(cls.id, m.user_id, e.target.checked))} />
                  {m.display_name}
                </label>
              ))}
            </Card>
          )}
          {school.my_role === 'teacher' && school.is_writable && <SendReport classId={cls.id} className={cls.name} schoolName={school.name} />}
        </div>
      )}
      </>}
    </div>
  )
}
