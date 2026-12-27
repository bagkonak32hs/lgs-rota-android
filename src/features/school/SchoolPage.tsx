import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { LogOut, School } from 'lucide-react'
import { Card } from '@components/ui/Card'
import { Button } from '@components/ui/Button'
import { useAppStore } from '@app/stores/appStore'
import { useStudentStore } from '@app/stores/studentStore'
import { supabase } from '@storage/supabase/client'
import { SetPasswordForm } from '@features/auth/SetPasswordForm'
import { schoolApi } from './schoolApi'
import { staffApi } from './staffApi'
import { SchoolAuthGate } from './SchoolAuthGate'
import { SchoolPanel } from './SchoolPanel'
import { formatDate } from './schoolUtils'
import { Field, Hero, Notice, inputClass } from './ui'
import { useAction, useAsync } from './useAsync'

/** /okul — okul yöneticisi ve öğretmen paneli */
export default function SchoolPage() {
  async function logout() {
    await supabase.auth.signOut()
    useStudentStore.getState().reset()
    useAppStore.getState().setCurrentStudentId(null)
  }
  return (
    <div className="min-h-dvh bg-(--bg-base)">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-4 sm:py-6 space-y-5">
        <SchoolAuthGate allowSignup intro="Okul yöneticisi ve öğretmenler için. Öğrenciyseniz uygulamaya normal girişten devam edin.">
          {(user) => (
            <>
              <header className="flex items-center justify-between gap-3 border-b border-(--border-subtle) pb-4">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-10 h-10 shrink-0 rounded-xl bg-indigo-500/15 flex items-center justify-center">
                    <School size={20} className="text-indigo-500" />
                  </span>
                  <div className="min-w-0">
                    <h1 className="text-xl font-black text-(--text-primary)">Okul Paneli</h1>
                    <p className="text-xs text-(--text-muted) truncate">{user.email}</p>
                  </div>
                </div>
                <Button variant="ghost" size="sm" leftIcon={<LogOut size={15} />} onClick={() => void logout()}>Çıkış</Button>
              </header>
              <PasswordGate key={user.id} userId={user.id}><MySchools userId={user.id} /></PasswordGate>
            </>
          )}
        </SchoolAuthGate>
      </div>
    </div>
  )
}

/** Geçici şifreyle giren personelden önce kendi şifresini belirlemesini ister. */
function PasswordGate({ userId, children }: { userId: string; children: React.ReactNode }) {
  // Denetlenemezse (ör. bağlantı hatası) panel kapatılmaz
  const { data: mustChange, reload } = useAsync(() => staffApi.mustChangePassword().catch(() => false), userId)
  if (mustChange === undefined) return <p className="text-sm text-(--text-muted)">Yükleniyor…</p>
  if (!mustChange) return <>{children}</>
  return (
    <Card className="max-w-md mx-auto">
      <h2 className="mb-1 text-lg font-black text-(--text-primary)">Kendi şifrenizi belirleyin</h2>
      <p className="mb-4 text-sm text-(--text-muted)">Geçici şifreyle girdiniz. Devam etmek için yalnızca sizin bildiğiniz yeni bir şifre seçin.</p>
      <SetPasswordForm onDone={reload} />
    </Card>
  )
}

function MySchools({ userId }: { userId: string }) {
  const [params] = useSearchParams()
  const { data: schools, error, reload } = useAsync(() => schoolApi.overview(), userId)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const action = useAction()
  const [code, setCode] = useState(params.get('davet') ?? '')
  const school = schools?.find((s) => s.id === selectedId) ?? schools?.[0]

  async function accept(e: React.FormEvent) {
    e.preventDefault()
    if (await action.run(async () => setSelectedId(await schoolApi.acceptInvite(code)))) {
      setCode('')
      reload()
    }
  }

  if (error && !schools) return <Notice kind="error">{error}</Notice>
  if (!schools) return <p className="text-sm text-(--text-muted)">Yükleniyor…</p>

  const inviteForm = (
    <form onSubmit={accept} className="space-y-3">
      {action.error && <Notice kind="error">{action.error}</Notice>}
      <Field label="Davet kodu">
        <input className={inputClass} required placeholder="OKL-…" autoComplete="off" value={code} onChange={(e) => setCode(e.target.value)} />
      </Field>
      <Button type="submit" loading={action.busy}>Okula katıl</Button>
    </form>
  )

  if (!school) {
    return (
      <Card className="max-w-md mx-auto">
        <h2 className="mb-1 text-lg font-black text-(--text-primary)">Okulunuza katılın</h2>
        <p className="mb-4 text-sm text-(--text-muted)">Size iletilen davet kodunu girin.</p>
        {inviteForm}
      </Card>
    )
  }

  return (
    <>
      {schools.length > 1 && (
        <Field label="Okul" className="max-w-md">
          <select className={inputClass} value={school.id} onChange={(e) => setSelectedId(e.target.value)}>
            {schools.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </Field>
      )}
      <Hero icon={School} eyebrow={school.my_role === 'teacher' ? 'Öğretmen' : 'Okul yöneticisi'} title={school.name}
        details={[`${school.edition.toUpperCase()} paket`, school.is_writable ? `Lisans bitişi ${formatDate(school.expires_at)}` : 'Lisans aktif değil']} />
      <SchoolPanel key={school.id} school={school} onChanged={reload} />
      <details className="text-sm text-(--text-muted)">
        <summary className="cursor-pointer">Başka bir okulun davet kodunu gir</summary>
        <div className="max-w-md pt-3">{inviteForm}</div>
      </details>
    </>
  )
}
