import { useState } from 'react'
import { Megaphone } from 'lucide-react'
import { Card } from '@components/ui/Card'
import { Button } from '@components/ui/Button'
import { schoolApi, type SchoolClass, type SchoolSummary } from './schoolApi'
import { formatDateTime } from './schoolUtils'
import { ConfirmButton, Field, Heading, Notice, inputClass } from './ui'
import { useAction, useAsync } from './useAsync'

export function AnnouncementsSection({ school, classes }: { school: SchoolSummary; classes: SchoolClass[] }) {
  const canManage = school.my_role !== 'teacher'
  const { data, error, reload } = useAsync(() => schoolApi.announcements(school.id), school.id)
  const action = useAction()
  const [target, setTarget] = useState(canManage ? 'all' : '')
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (await action.run(() => schoolApi.announce(school.id, target === 'all' ? null : target, title, body))) {
      setTitle('')
      setBody('')
      reload()
    }
  }

  return (
    <div className="space-y-4">
      {(action.error ?? error) && <Notice kind="error">{action.error ?? error}</Notice>}
      {school.is_writable && (canManage || classes.length > 0) && (
        <Card>
          <Heading>Duyuru gönder</Heading>
          <form onSubmit={submit} className="space-y-3.5">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Kime">
                <select className={inputClass} required value={target} onChange={(e) => setTarget(e.target.value)}>
                  {canManage ? <option value="all">Tüm okul</option> : <option value="">Sınıf seçin</option>}
                  {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </Field>
              <Field label="Başlık">
                <input className={inputClass} required minLength={2} maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} />
              </Field>
            </div>
            <Field label="Mesaj">
              <textarea className={inputClass} rows={3} required maxLength={2000} value={body} onChange={(e) => setBody(e.target.value)} />
            </Field>
            <Button type="submit" loading={action.busy} leftIcon={<Megaphone size={16} />}>Gönder</Button>
          </form>
        </Card>
      )}
      <Card>
        <Heading>Gönderilenler</Heading>
        {!data && !error && <p className="text-sm text-(--text-muted)">Yükleniyor…</p>}
        {data?.length === 0 && <p className="text-sm text-(--text-muted)">Henüz duyuru yok.</p>}
        <ul className="divide-y divide-(--border-subtle)">
          {data?.map((a) => (
            <li key={a.id} className="flex items-start gap-3 py-3">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-(--text-primary)">{a.title}</p>
                <p className="text-sm text-(--text-secondary) whitespace-pre-wrap break-words">{a.body}</p>
                <p className="mt-1 text-xs text-(--text-muted)">{a.class_name ?? 'Tüm okul'} · {a.author_name} · {formatDateTime(a.created_at)}</p>
              </div>
              {a.can_delete && (
                <ConfirmButton label="Sil" confirmLabel="Duyuru silinsin mi?" disabled={action.busy}
                  onConfirm={() => void action.run(() => schoolApi.deleteAnnouncement(a.id)).then((ok) => { if (ok) reload() })} />
              )}
            </li>
          ))}
        </ul>
      </Card>
    </div>
  )
}
