import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Card } from '@components/ui/Card'
import { Button } from '@components/ui/Button'
import { supabase } from '@storage/supabase/client'
import { publicUrl } from '@platform/index'
import { Field, Notice, inputClass } from './ui'
import { useAction } from './useAsync'

/** Supabase hesabı olmayan ziyaretçiye giriş/kayıt formu gösterir; öğrenci profili oluşturmaz. */
export function SchoolAuthGate({ intro, allowSignup, children }: {
  intro: string
  allowSignup: boolean
  children: (user: { id: string; email: string }) => React.ReactNode
}) {
  const [user, setUser] = useState<{ id: string; email: string } | null | undefined>(undefined)

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ? { id: session.user.id, email: session.user.email ?? '' } : null)
    })
    return () => subscription.unsubscribe()
  }, [])

  if (user === undefined) return <p className="text-sm text-(--text-muted)">Oturum kontrol ediliyor…</p>
  if (user) return <>{children(user)}</>
  return <AuthForm intro={intro} allowSignup={allowSignup} />
}

function AuthForm({ intro, allowSignup }: { intro: string; allowSignup: boolean }) {
  // Davet bağlantısından gelen kişi çoğunlukla ilk kez hesap açar
  const [mode, setMode] = useState<'login' | 'signup' | 'code'>(
    () => allowSignup && new URLSearchParams(window.location.search).has('davet') ? 'signup' : 'login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [code, setCode] = useState('')
  const [confirming, setConfirming] = useState(false)
  const { busy, error, run } = useAction()
  const address = email.trim().toLowerCase()
  const signup = mode === 'signup'

  function submit(e: React.FormEvent) {
    e.preventDefault()
    void run(async () => {
      if (mode === 'code') {
        const { error: err } = await supabase.auth.verifyOtp({ email: address, token: code.trim(), type: 'email' })
        if (err) throw new Error('Kod hatalı veya süresi dolmuş')
        return
      }
      if (signup) {
        const { data, error: err } = await supabase.auth.signUp({
          email: address, password, options: { emailRedirectTo: returnUrl() },
        })
        if (err) throw new Error(signUpError(err.message))
        // Kayıtlı adreste Supabase hata vermez ve e-posta göndermez; kimlik listesi boş gelir
        if (data.user?.identities?.length === 0) throw new Error('Bu e-posta zaten kayıtlı. Giriş yapın veya giriş kodu isteyin.')
        if (!data.session) {
          setConfirming(true)
          setCode('')
          setMode('code')
        }
        return
      }
      const { error: err } = await supabase.auth.signInWithPassword({ email: address, password })
      if (err) throw new Error(/confirm/i.test(err.message) ? 'Hesap henüz onaylanmamış. Giriş kodu isteyerek onaylayabilirsiniz.' : 'E-posta veya şifre hatalı')
    })
  }

  async function requestCode() {
    if (!address) return
    await run(async () => {
      const emailRedirectTo = returnUrl()
      const { error: err } = mode === 'code' && confirming
        ? await supabase.auth.resend({ type: 'signup', email: address, options: { emailRedirectTo } })
        : await supabase.auth.signInWithOtp({ email: address, options: { shouldCreateUser: false, emailRedirectTo } })
      if (err) throw new Error(/signups not allowed/i.test(err.message) ? 'Bu e-postayla kayıtlı hesap yok' : signUpError(err.message))
      setCode('')
      setMode('code')
    })
  }

  return (
    <Card className="max-w-md mx-auto">
      <h2 className="text-lg font-black text-(--text-primary)">{mode === 'code' ? 'E-postanızı kontrol edin' : signup ? 'Hesap oluştur' : 'Giriş yap'}</h2>
      <p className="mt-1 mb-4 text-sm text-(--text-muted)">
        {mode === 'code' ? `${address} adresine gönderilen kodu girin veya e-postadaki bağlantıya tıklayın. Gelmediyse istenmeyen (spam) klasörüne bakın.` : intro}
      </p>
      <form onSubmit={submit} className="space-y-3.5">
        {error && <Notice kind="error">{error}</Notice>}
        {mode === 'code' ? (
          <Field label="Onay kodu">
            <input className={inputClass} required inputMode="numeric" autoComplete="one-time-code" maxLength={10} value={code} onChange={(e) => setCode(e.target.value)} />
          </Field>
        ) : (
          <>
            <Field label="E-posta">
              <input className={inputClass} type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
            </Field>
            <Field label={signup ? 'Şifre (en az 8 karakter)' : 'Şifre'}>
              <input
                className={inputClass} type="password" required minLength={signup ? 8 : undefined}
                autoComplete={signup ? 'new-password' : 'current-password'}
                value={password} onChange={(e) => setPassword(e.target.value)}
              />
            </Field>
          </>
        )}
        <Button type="submit" fullWidth loading={busy}>{mode === 'code' ? 'Onayla ve gir' : signup ? 'Hesap oluştur' : 'Giriş yap'}</Button>
      </form>
      {!signup && (
        <Button variant="ghost" size="sm" fullWidth className="mt-2" disabled={busy || !address} onClick={() => void requestCode()}>
          {mode === 'code' ? 'Kodu yeniden gönder' : 'Şifresiz gir: e-postama giriş kodu gönder'}
        </Button>
      )}
      {mode === 'login' && (
        <Link to="/sifre-yenile?okul=1" state={{ email: address }}
          className="mt-1 flex min-h-9 items-center justify-center text-sm font-semibold text-indigo-500 hover:underline">
          Şifremi unuttum veya şifrem yok
        </Link>
      )}
      {mode === 'code' ? (
        <Button variant="ghost" size="sm" fullWidth className="mt-1" onClick={() => { setConfirming(false); setMode('login') }}>Geri dön</Button>
      ) : allowSignup && (
        <Button variant="ghost" size="sm" fullWidth className="mt-1" onClick={() => setMode(signup ? 'login' : 'signup')}>
          {signup ? 'Zaten hesabım var' : 'Davet kodum var, hesap oluşturacağım'}
        </Button>
      )}
    </Card>
  )
}

function returnUrl(): string {
  return publicUrl(window.location.pathname + window.location.search)
}

function signUpError(message: string): string {
  if (/already/i.test(message)) return 'Bu e-posta zaten kayıtlı, giriş yapın'
  if (/rate limit|security purposes|too many/i.test(message)) return 'Çok sık denendi. Bir dakika sonra tekrar deneyin.'
  if (/sending|authorized|hook/i.test(message)) return 'Onay e-postası gönderilemedi. Lütfen daha sonra tekrar deneyin.'
  return 'İşlem tamamlanamadı. Bilgileri kontrol edin.'
}
