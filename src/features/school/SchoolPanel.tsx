import { useState } from 'react'
import { BarChart3, CalendarClock, ChevronRight, CircleUser, FileQuestion, FileText, GraduationCap, Lightbulb, Megaphone, MessageSquare, Plus, Radio, Trophy, UserCheck, Users, UsersRound, type LucideIcon } from 'lucide-react'
import { Card } from '@components/ui/Card'
import { Button } from '@components/ui/Button'
import { cn } from '@utils/cn'
import { schoolApi, type SchoolSummary } from './schoolApi'
import { formatDate } from './schoolUtils'
import { AnnouncementsSection } from './AnnouncementsSection'
import { ComparisonSection } from './ComparisonSection'
import { MessagesSection } from './MessagesSection'
import { ProfileSection } from './ProfileSection'
import { QuestionsSection } from './QuestionsSection'
import { staffApi } from './staffApi'
import { InsightsSection } from './InsightsSection'
import { LiveExamsSection } from './LiveExamsSection'
import { SentReports } from './SentReports'
import { ExamsSection } from './ExamsSection'
import { ReportsInbox } from './ReportsInbox'
import { ClassDetail } from './ClassDetail'
import { StaffSection } from './StaffSection'
import { CountPill, EmptyState, Field, Notice, StatTile, inputClass } from './ui'
import { useAction, useAsync, usePolling } from './useAsync'

type Section = 'classes' | 'exams' | 'announcements' | 'comparison' | 'reports' | 'staff' | 'questions' | 'messages' | 'profile' | 'insights' | 'sent' | 'live'

const SECTIONS: Array<{ id: Section; label: string; icon: LucideIcon; managerOnly?: boolean; staffOnly?: boolean; teacherOnly?: boolean }> = [
  { id: 'classes', label: 'Sınıflar', icon: GraduationCap },
  { id: 'insights', label: 'Analiz', icon: Lightbulb },
  { id: 'exams', label: 'Denemeler', icon: Trophy },
  { id: 'live', label: 'Canlı sınav', icon: Radio },
  { id: 'questions', label: 'Sorular', icon: FileQuestion },
  { id: 'announcements', label: 'Duyurular', icon: Megaphone },
  { id: 'messages', label: 'Mesajlar', icon: MessageSquare, staffOnly: true },
  { id: 'comparison', label: 'Karşılaştırma', icon: BarChart3, managerOnly: true },
  { id: 'reports', label: 'Raporlar', icon: FileText, managerOnly: true },
  { id: 'sent', label: 'Raporlarım', icon: FileText, teacherOnly: true },
  { id: 'staff', label: 'Personel', icon: Users, managerOnly: true },
  { id: 'profile', label: 'Profilim', icon: CircleUser, staffOnly: true },
]

/** Tek bir okulun yönetimi; hem admin panelinde hem /okul sayfasında kullanılır. */
export function SchoolPanel({ school, onChanged }: { school: SchoolSummary; onChanged: () => void }) {
  const canManage = school.my_role !== 'teacher'
  const [section, setSection] = useState<Section>('classes')
  const [classId, setClassId] = useState<string | null>(null)
  const { data: classes, error, reload } = useAsync(() => schoolApi.classes(school.id), school.id)
  const reports = useAsync(async () => (canManage ? schoolApi.reports(school.id) : []), school.id)
  const unread = reports.data?.filter((r) => !r.read_at).length ?? 0
  // Personel yazışmaları okula özeldir; platform yöneticisi göremez
  const isStaff = school.my_role !== 'platform_admin'
  const chat = useAsync(async () => (isStaff ? staffApi.chatPeers(school.id) : []), school.id)
  usePolling(() => { if (isStaff) chat.reload() }, 30_000)
  const unreadChat = chat.data?.reduce((sum, p) => sum + p.unread, 0) ?? 0
  const action = useAction()
  const [name, setName] = useState('')
  const [grade, setGrade] = useState(8)
  const selected = classes?.find((c) => c.id === classId)

  async function createClass(e: React.FormEvent) {
    e.preventDefault()
    if (await action.run(() => schoolApi.createClass(school.id, name, grade))) {
      setName('')
      reload()
    }
  }

  return (
    <div className="space-y-4">
      {!school.is_writable && (
        <Notice kind="info">Okul lisansı aktif değil. Kayıtları görebilirsiniz, yeni kayıt ekleyemezsiniz.</Notice>
      )}

      {canManage && (
        <div className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-4">
          <StatTile icon={UsersRound} tone="indigo" label="Kullanılan kota" value={`${school.students_used} / ${school.student_quota}`}
            progress={(school.students_used / Math.max(1, school.student_quota)) * 100} />
          <StatTile icon={UserCheck} tone="emerald" label="Katılan öğrenci" value={String(school.students_joined)}
            hint={school.students_used > school.students_joined ? `${school.students_used - school.students_joined} öğrenci bekleniyor` : undefined} />
          <StatTile icon={GraduationCap} tone="amber" label="Sınıf" value={classes ? String(classes.length) : '…'} />
          <StatTile icon={CalendarClock} tone="rose" label="Lisans bitişi" value={formatDate(school.expires_at)} />
        </div>
      )}

      <nav aria-label="Okul bölümleri" className="grid grid-cols-3 gap-1.5 rounded-2xl border border-(--border-default) bg-(--bg-surface) p-1.5 sm:flex sm:flex-wrap">
        {SECTIONS.filter((x) => (canManage || !x.managerOnly) && (isStaff || !x.staffOnly) && (!canManage || !x.teacherOnly)).map(({ id, label, icon: Icon }) => (
          <button key={id} type="button" aria-pressed={section === id} onClick={() => { setSection(id); setClassId(null) }}
            className={cn('relative flex min-h-14 min-w-0 flex-col items-center justify-center gap-1 rounded-xl px-1.5 text-xs font-bold transition-colors sm:min-h-10 sm:flex-row sm:gap-2 sm:px-4 sm:text-sm',
              section === id ? 'bg-indigo-600 text-white' : 'text-(--text-secondary) hover:bg-(--bg-subtle)')}>
            <Icon size={17} aria-hidden className="shrink-0" />
            {label}
            {id === 'reports' && <span className="max-sm:absolute max-sm:right-1.5 max-sm:top-1.5 flex"><CountPill count={unread} label={`${unread} yeni rapor`} /></span>}
            {id === 'messages' && <span className="max-sm:absolute max-sm:right-1.5 max-sm:top-1.5 flex"><CountPill count={unreadChat} label={`${unreadChat} okunmamış mesaj`} /></span>}
          </button>
        ))}
      </nav>

      {section === 'staff' ? (
        <StaffSection school={school} />
      ) : section === 'exams' ? (
        <ExamsSection school={school} classes={classes ?? []} />
      ) : section === 'live' ? (
        <LiveExamsSection school={school} classes={classes ?? []} />
      ) : section === 'insights' ? (
        <InsightsSection school={school} classes={classes ?? []} />
      ) : section === 'sent' ? (
        <SentReports school={school} />
      ) : section === 'questions' ? (
        <QuestionsSection school={school} classes={classes ?? []} />
      ) : section === 'messages' ? (
        <MessagesSection school={school} peers={chat.data} error={chat.error} onChanged={chat.reload} />
      ) : section === 'profile' ? (
        <ProfileSection />
      ) : section === 'announcements' ? (
        <AnnouncementsSection school={school} classes={classes ?? []} />
      ) : section === 'comparison' ? (
        <ComparisonSection school={school} />
      ) : section === 'reports' ? (
        <ReportsInbox school={school} reports={reports.data} error={reports.error} onChanged={reports.reload} />
      ) : selected ? (
        <ClassDetail key={selected.id} school={school} cls={selected} classes={classes ?? []}
          onBack={() => setClassId(null)} onChanged={() => { reload(); onChanged() }} />
      ) : (
        <div className="space-y-4">
          {(action.error ?? error) && <Notice kind="error">{action.error ?? error}</Notice>}
          {canManage && school.is_writable && (
            <Card>
              <form onSubmit={createClass} className="flex flex-wrap items-end gap-3">
                <Field label="Yeni sınıf adı" className="flex-1 min-w-40">
                  <input className={inputClass} required maxLength={50} placeholder="8-A" value={name} onChange={(e) => setName(e.target.value)} />
                </Field>
                <Field label="Düzey">
                  <select className={inputClass} value={grade} onChange={(e) => setGrade(Number(e.target.value))}>
                    <option value={7}>7. sınıf</option>
                    <option value={8}>8. sınıf</option>
                  </select>
                </Field>
                <Button type="submit" loading={action.busy} leftIcon={<Plus size={16} />}>Sınıf ekle</Button>
              </form>
            </Card>
          )}
          {!classes && !error && <p className="text-sm text-(--text-muted)">Yükleniyor…</p>}
          {classes?.length === 0 && (
            <EmptyState icon={GraduationCap}>
              {canManage ? 'Henüz sınıf yok. İlk sınıfı ekleyip öğrencileri kaydedin.' : 'Size atanmış sınıf yok. Okul yöneticinizden atama isteyin.'}
            </EmptyState>
          )}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {classes?.map((c) => (
              <button key={c.id} type="button" onClick={() => setClassId(c.id)}
                className="group flex items-center gap-3.5 rounded-2xl border border-(--border-default) bg-(--bg-surface) p-4 text-left transition-colors hover:border-indigo-400">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-500/15 font-black text-indigo-500">{c.grade}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-black text-(--text-primary)">{c.name}</span>
                  <span className="block text-xs text-(--text-muted)">{c.grade}. sınıf</span>
                </span>
                <ChevronRight size={18} className="shrink-0 text-(--text-muted) transition-transform group-hover:translate-x-0.5" />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
