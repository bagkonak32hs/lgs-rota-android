import { useState } from 'react'
import { Camera } from 'lucide-react'
import { Card } from '@components/ui/Card'
import { Button } from '@components/ui/Button'
import { SetPasswordForm } from '@features/auth/SetPasswordForm'
import { publicUrl } from '@platform/index'
import { supabase } from '@storage/supabase/client'
import { Avatar } from './Avatar'
import { avatarDataUrl, staffApi, type StaffProfile } from './staffApi'
import { Field, Heading, Notice, inputClass } from './ui'
import { useAction, useAsync } from './useAsync'

/** Personelin kendi bilgilerini, şifresini ve e-postasını değiştirdiği bölüm. */
export function ProfileSection() {
  const { data, error } = useAsync(async () => {
    const [profile, auth] = await Promise.all([staffApi.profile(), supabase.auth.getUser()])
    return { profile, email: auth.data.user?.email ?? '' }
  }, 'profile')
  const [passwordSaved, setPasswordSaved] = useState(false)

  if (error && !data) return <Notice kind="error">{error}</Notice>
  if (!data) return <p className="text-sm text-(--text-muted)">Yükleniyor…</p>
  if (!data.profile) return <Notice kind="info">Profil yalnızca okul personeline açıktır.</Notice>
  return (
    <div className="grid items-start gap-4 lg:grid-cols-2">
      <DetailsForm profile={data.profile} />
      <div className="space-y-4">
        <Card>
          <Heading>Şifre değiştir</Heading>
          {passwordSaved && <div className="mb-3"><Notice kind="success">Şifreniz değişti. Bundan sonra e-postanız ve bu şifreyle girebilirsiniz.</Notice></div>}
          <SetPasswordForm onDone={() => setPasswordSaved(true)} />
        </Card>
        <EmailForm email={data.email} />
      </div>
    </div>
  )
}

function DetailsForm({ profile }: { profile: StaffProfile }) {
  const [name, setName] = useState(profile.display_name)
  const [title, setTitle] = useState(profile.title ?? '')
  const [phone, setPhone] = useState(profile.phone ?? '')
  const [bio, setBio] = useState(profile.bio ?? '')
  const [avatar, setAvatar] = useState(profile.avatar)
  const [saved, setSaved] = useState(false)
  const { busy, error, run } = useAction()

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setSaved(false)
    setSaved(await run(() => staffApi.saveProfile({ name, title, phone, bio, avatar })))
  }
  function pick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (file) void run(async () => setAvatar(await avatarDataUrl(file)))
  }
  return (
    <Card>
      <Heading>Bilgilerim</Heading>
      <form onSubmit={submit} className="space-y-3.5">
        <div className="flex flex-wrap items-center gap-4">
          <Avatar name={name} src={avatar} size="lg" />
          <div className="flex flex-wrap gap-2">
            <label className="inline-flex min-h-9 cursor-pointer items-center gap-2 rounded-xl border border-(--border-default) bg-(--bg-subtle) px-4 text-sm font-semibold text-(--text-primary) focus-within:outline-2 focus-within:outline-indigo-500">
              <Camera size={16} />Fotoğraf seç
              <input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={pick} />
            </label>
            {avatar && <Button type="button" size="sm" variant="ghost" onClick={() => setAvatar(null)}>Kaldır</Button>}
          </div>
        </div>
        <Field label="Ad soyad"><input className={inputClass} required minLength={2} maxLength={100} value={name} onChange={(e) => setName(e.target.value)} /></Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Branş veya unvan"><input className={inputClass} maxLength={80} placeholder="Matematik öğretmeni" value={title} onChange={(e) => setTitle(e.target.value)} /></Field>
          <Field label="Telefon (yalnızca okul yöneticisi görür)"><input className={inputClass} type="tel" autoComplete="tel" maxLength={30} value={phone} onChange={(e) => setPhone(e.target.value)} /></Field>
        </div>
        <Field label="Hakkımda"><textarea className={inputClass} rows={3} maxLength={500} value={bio} onChange={(e) => setBio(e.target.value)} /></Field>
        {error && <Notice kind="error">{error}</Notice>}
        {saved && <Notice kind="success">Profiliniz kaydedildi.</Notice>}
        <Button type="submit" loading={busy}>Kaydet</Button>
      </form>
    </Card>
  )
}

function EmailForm({ email }: { email: string }) {
  const [next, setNext] = useState('')
  const [sent, setSent] = useState(false)
  const { busy, error, run } = useAction()

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setSent(false)
    setSent(await run(async () => {
      const { error: err } = await supabase.auth.updateUser({ email: next.trim().toLowerCase() }, { emailRedirectTo: publicUrl('/okul') })
      if (!err) return
      throw new Error(err.code === 'email_exists' ? 'Bu e-posta başka bir hesapta kullanılıyor'
        : err.status === 429 ? 'Çok sık denendi. Bir dakika sonra tekrar deneyin.' : 'E-posta değiştirilemedi. Adresi kontrol edin.')
    }))
  }
  return (
    <Card>
      <Heading>E-posta değiştir</Heading>
      <form onSubmit={submit} className="space-y-3.5">
        <p className="text-sm break-words text-(--text-muted)">Şu anki adres: {email}</p>
        <Field label="Yeni e-posta"><input className={inputClass} type="email" required maxLength={254} value={next} onChange={(e) => setNext(e.target.value)} /></Field>
        {error && <Notice kind="error">{error}</Notice>}
        {sent && <Notice kind="success">Onay e-postası gönderildi. Eski ve yeni adresinize gelen bağlantıların ikisini de onaylayın; o zamana kadar eski adresle girersiniz.</Notice>}
        <Button type="submit" variant="secondary" loading={busy}>Onay e-postası gönder</Button>
      </form>
    </Card>
  )
}
