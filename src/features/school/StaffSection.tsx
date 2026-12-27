import { useState } from 'react'
import { UserPlus } from 'lucide-react'
import { Card } from '@components/ui/Card'
import { Button } from '@components/ui/Button'
import { sendAdminEmailReply } from '@engines/support/SupportMailService'
import { Avatar } from './Avatar'
import { schoolApi, type SchoolSummary } from './schoolApi'
import { staffApi } from './staffApi'
import { formatDate } from './schoolUtils'
import { ConfirmButton, CopyCode, Field, Notice, inputClass } from './ui'
import { useAction, useAsync } from './useAsync'

const ROLE_LABEL = { manager: 'Okul yöneticisi', teacher: 'Öğretmen' } as const

export function StaffSection({ school }: { school: SchoolSummary }) {
  const isPlatform = school.my_role === 'platform_admin'
  const { data, error, reload } = useAsync(
    async () => {
      const [members, invites, contacts] = await Promise.all([
        schoolApi.members(school.id), schoolApi.invites(school.id), staffApi.directory(school.id).catch(() => []),
      ])
      return { members, invites, contacts: new Map(contacts.map((c) => [c.user_id, c])) }
    },
    school.id,
  )
  const action = useAction()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [info, setInfo] = useState('')
  const [temp, setTemp] = useState<{ user: string; password: string; email: string } | null>(null)
  const [role, setRole] = useState<'manager' | 'teacher'>(isPlatform ? 'manager' : 'teacher')

  async function invite(e: React.FormEvent) {
    e.preventDefault()
    setInfo('')
    let created = false
    const sent = await action.run(async () => {
      const code = await schoolApi.createInvite(school.id, role, name, email)
      created = true
      await schoolApi.sendInviteMail(code).catch((err: Error) => {
        throw new Error(`Davet oluştu ama e-posta gitmedi (${err.message}). Aşağıdan yeniden gönderin veya kodu kendiniz iletin.`)
      })
    })
    if (!created) return
    if (sent) setInfo(`Davet ${email.trim()} adresine gönderildi.`)
    setName('')
    setEmail('')
    reload()
  }

  async function resend(code: string, to: string) {
    setInfo('')
    if (await action.run(() => schoolApi.sendInviteMail(code))) setInfo(`Davet ${to} adresine yeniden gönderildi.`)
  }

  async function createTemp(user: string) {
    setInfo('')
    setTemp(null)
    await action.run(async () => setTemp({ user, ...await staffApi.tempPassword(school.id, user) }))
  }

  async function mailTemp(t: { password: string; email: string }) {
    setInfo('')
    const ok = await action.run(async () => {
      const res = await sendAdminEmailReply({
        toEmail: t.email, subject: 'LGS Rota geçici şifreniz',
        message: `Okul paneline girişiniz için geçici şifreniz: ${t.password}\n\nGiriş adresi: https://lgsrota.com.tr/okul\nBu e-posta adresi ve geçici şifreyle girin. Girişten sonra kendi şifrenizi belirlemeniz istenecek.`,
      }).catch(() => null)
      if (!res?.ok) throw new Error('E-posta gönderilemedi. Şifreyi kopyalayıp kendiniz iletin.')
    })
    if (ok) setInfo(`Geçici şifre ${t.email} adresine gönderildi.`)
  }

  const act = async (fn: () => Promise<unknown>) => { if (await action.run(fn)) reload() }

  return (
    <div className="space-y-4">
      {(action.error ?? error) && <Notice kind="error">{action.error ?? error}</Notice>}

      {info && <Notice kind="info">{info}</Notice>}

      {school.is_writable && (
        <Card>
          <h3 className="text-sm font-bold text-(--text-primary)">{isPlatform ? 'Personel davet et' : 'Öğretmen davet et'}</h3>
          <p className="mt-1 mb-3 text-xs text-(--text-muted)">
            Giriş bağlantısı ve davet kodu bu adrese birlikte gönderilir. Davet 7 gün geçerlidir ve bir kez kullanılır.
          </p>
          <form onSubmit={invite} className="flex flex-wrap items-end gap-3">
            <Field label="Ad soyad" className="flex-1 min-w-48">
              <input className={inputClass} required minLength={2} maxLength={100} value={name} onChange={(e) => setName(e.target.value)} />
            </Field>
            <Field label="E-posta" className="flex-1 min-w-48">
              <input className={inputClass} type="email" required maxLength={254} value={email} onChange={(e) => setEmail(e.target.value)} />
            </Field>
            {isPlatform && (
              <Field label="Görev">
                <select className={inputClass} value={role} onChange={(e) => setRole(e.target.value as 'manager' | 'teacher')}>
                  <option value="manager">Okul yöneticisi</option>
                  <option value="teacher">Öğretmen</option>
                </select>
              </Field>
            )}
            <Button type="submit" loading={action.busy} leftIcon={<UserPlus size={16} />}>Davet gönder</Button>
          </form>
        </Card>
      )}

      {data && data.invites.length > 0 && (
        <Card>
          <h3 className="mb-2 text-sm font-bold text-(--text-primary)">Bekleyen davetler</h3>
          <ul className="divide-y divide-(--border-subtle)">
            {data.invites.map((i) => (
              <li key={i.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2.5">
                <div className="flex-1 min-w-40">
                  <p className="text-sm font-semibold text-(--text-primary)">{i.display_name}</p>
                  <p className="text-xs text-(--text-muted)">
                    {ROLE_LABEL[i.role]} · {new Date(i.expires_at) > new Date() ? `son gün ${formatDate(i.expires_at)}` : 'süresi doldu'}
                  </p>
                  {i.email && <p className="text-xs text-(--text-muted) break-all">{i.email}</p>}
                </div>
                <CopyCode code={i.code} />
                {i.email && new Date(i.expires_at) > new Date() && (
                  <Button variant="ghost" size="sm" disabled={action.busy} onClick={() => void resend(i.code, i.email!)}>Yeniden gönder</Button>
                )}
                <ConfirmButton label="İptal et" confirmLabel="Daveti iptal et?" disabled={action.busy}
                  onConfirm={() => void act(() => schoolApi.revokeInvite(i.id))} />
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Card>
        <h3 className="mb-2 text-sm font-bold text-(--text-primary)">Personel</h3>
        {!data && !error && <p className="text-sm text-(--text-muted)">Yükleniyor…</p>}
        {data?.members.length === 0 && <p className="text-sm text-(--text-muted)">Daveti kabul eden personel burada görünür.</p>}
        <ul className="divide-y divide-(--border-subtle)">
          {data?.members.map((m) => (
            <li key={m.user_id} className="py-2.5">
              <div className="flex flex-wrap items-center gap-3">
              <Avatar name={m.display_name} src={data.contacts.get(m.user_id)?.avatar} />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-(--text-primary) truncate">{m.display_name}</p>
                <p className="text-xs text-(--text-muted)">{[ROLE_LABEL[m.role], data.contacts.get(m.user_id)?.title].filter(Boolean).join(' · ')}</p>
                <p className="text-xs break-all text-(--text-muted)">{[data.contacts.get(m.user_id)?.email, data.contacts.get(m.user_id)?.phone].filter(Boolean).join(' · ')}</p>
              </div>
              {isPlatform && (
                <ConfirmButton label="Geçici şifre" confirmLabel="Şifresi değişsin mi?" disabled={action.busy} onConfirm={() => void createTemp(m.user_id)} />
              )}
              {(m.role === 'teacher' || isPlatform) && (
                <ConfirmButton label="Çıkar" confirmLabel="Okuldan çıkar?" disabled={action.busy}
                  onConfirm={() => void act(() => schoolApi.removeMember(school.id, m.user_id))} />
              )}
              </div>
              {temp?.user === m.user_id && (
                <div className="mt-2.5 space-y-2 rounded-xl border border-indigo-500/30 bg-indigo-500/10 p-3.5">
                  <p className="text-sm text-(--text-primary)">Geçici şifre: <CopyCode code={temp.password} /></p>
                  <p className="text-xs text-(--text-secondary)">Eski şifre artık geçmez. Bu şifre bir daha gösterilmez; kişi girince kendi şifresini belirler.</p>
                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" loading={action.busy} onClick={() => void mailTemp(temp)}>E-postayla gönder</Button>
                    <Button size="sm" variant="ghost" onClick={() => setTemp(null)}>Kapat</Button>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      </Card>
    </div>
  )
}
