import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { KeyRound } from 'lucide-react'
import { Card } from '@components/ui/Card'
import { Button } from '@components/ui/Button'
import { supabase } from '@storage/supabase/client'
import { Field, Notice, inputClass } from '@features/school/ui'
import { useAction } from '@features/school/useAsync'
import { publicUrl } from '@platform/index'
import { SetPasswordForm } from './SetPasswordForm'

/** /sifre-yenile — kurtarma e-postası ister; bağlantı veya kodla gelen kişiye yeni şifre belirletir. */
export default function ResetPasswordPage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const location = useLocation()
  const isSchool = params.get('okul') === '1'
  const loginPath = isSchool ? '/okul' : '/login'

  const [sessionEmail, setSessionEmail] = useState<string | null | undefined>(undefined)
  const [linkError] = useState(() => /error(_code)?=/.test(window.location.hash + window.location.search))
  const [email, setEmail] = useState(() => (location.state as { email?: string } | null)?.email ?? '')
  const [code, setCode] = useState('')
  const [sent, setSent] = useState(false)
  const [done, setDone] = useState(false)
  const { busy, error, run } = useAction()
  const address = email.trim().toLowerCase()

  useEffect(() => {
    // Adreste kurtarma bağlantısı varsa Supabase oturumu kendisi açar ve burada bildirir
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSessionEmail(session?.user.email ?? null)
    })
    return () => subscription.unsubscribe()
  }, [])

  function request() {
    return run(async () => {
      const { error: err } = await supabase.auth.resetPasswordForEmail(address, {
        redirectTo: publicUrl(`/sifre-yenile${isSchool ? '?okul=1' : ''}`),
      })
      if (err) throw new Error(err.status === 429 ? 'Çok sık denendi. Bir dakika sonra tekrar deneyin.' : 'E-posta gönderilemedi. Biraz sonra tekrar deneyin.')
      setCode('')
      setSent(true)
    })
  }

  function verify() {
    return run(async () => {
      const { error: err } = await supabase.auth.verifyOtp({ email: address, token: code.trim(), type: 'recovery' })
      if (err) throw new Error('Kod hatalı veya süresi dolmuş')
    })
  }

  async function finish() {
    if (isSchool) {
      navigate('/okul', { replace: true })
      return
    }
    // Öğrenci profili normal girişte yüklenir; diğer cihazlardaki oturumlar da kapanır
    setDone(true)
    await supabase.auth.signOut()
  }

  let title = 'Şifremi unuttum'
  let body: React.ReactNode
  if (done) {
    title = 'Şifren değişti'
    body = (
      <div className="space-y-4">
        <Notice kind="success">Yeni şifrenle giriş yapabilirsin.</Notice>
        <Button fullWidth onClick={() => navigate('/login', { replace: true })}>Giriş yap</Button>
      </div>
    )
  } else if (sessionEmail === undefined) {
    body = <p className="text-sm text-(--text-muted)">Yükleniyor…</p>
  } else if (sessionEmail) {
    title = 'Yeni şifre belirle'
    body = (
      <>
        <p className="mb-4 text-sm break-words text-(--text-muted)">{sessionEmail} hesabı için yeni şifre seçin.</p>
        <SetPasswordForm onDone={() => void finish()} />
      </>
    )
  } else if (sent) {
    title = 'E-postanı kontrol et'
    body = (
      <form className="space-y-3.5" onSubmit={(e) => { e.preventDefault(); void verify() }}>
        <p className="text-sm break-words text-(--text-muted)">
          {address} adresiyle kayıtlı bir hesap varsa kurtarma e-postası gönderdik. E-postadaki bağlantıya tıklayın veya kodu buraya yazın. Gelmediyse istenmeyen (spam) klasörüne bakın.
        </p>
        {error && <Notice kind="error">{error}</Notice>}
        <Field label="E-postadaki kod">
          <input className={inputClass} required inputMode="numeric" autoComplete="one-time-code" maxLength={10} value={code} onChange={(e) => setCode(e.target.value)} />
        </Field>
        <Button type="submit" fullWidth loading={busy}>Devam et</Button>
        <Button type="button" variant="ghost" size="sm" fullWidth disabled={busy} onClick={() => void request()}>E-postayı yeniden gönder</Button>
        <Button type="button" variant="ghost" size="sm" fullWidth disabled={busy} onClick={() => setSent(false)}>E-posta adresini değiştir</Button>
      </form>
    )
  } else {
    body = (
      <form className="space-y-3.5" onSubmit={(e) => { e.preventDefault(); void request() }}>
        {linkError && !error && <Notice kind="error">Bağlantının süresi dolmuş veya daha önce kullanılmış. Yeni bir e-posta isteyin.</Notice>}
        <p className="text-sm text-(--text-muted)">Hesabınızın e-posta adresini yazın; yeni şifre belirlemeniz için bir kurtarma e-postası gönderelim.</p>
        {error && <Notice kind="error">{error}</Notice>}
        <Field label="E-posta">
          <input className={inputClass} type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        <Button type="submit" fullWidth loading={busy}>Kurtarma e-postası gönder</Button>
      </form>
    )
  }

  return (
    <div className="flex min-h-dvh items-center justify-center bg-(--bg-base) px-4 py-8">
      <Card className="w-full max-w-md" padding="lg">
        <div className="mb-4 flex items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-indigo-500/15"><KeyRound size={20} className="text-indigo-500" /></span>
          <h1 className="text-xl font-black text-(--text-primary)">{title}</h1>
        </div>
        {body}
        {!done && !sessionEmail && (
          <Link to={loginPath} className="mt-3 flex min-h-9 items-center justify-center text-sm font-semibold text-(--text-secondary) hover:underline">Girişe dön</Link>
        )}
      </Card>
    </div>
  )
}
