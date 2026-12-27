import { useState } from 'react'
import type { AuthError } from '@supabase/supabase-js'
import { Button } from '@components/ui/Button'
import { supabase } from '@storage/supabase/client'
import { Field, Notice, inputClass } from '@features/school/ui'
import { useAction } from '@features/school/useAsync'

function passwordError(error: AuthError): string {
  if (error.code === 'same_password') return 'Yeni şifre eskisinden farklı olmalı'
  if (error.code === 'weak_password') return 'Bu şifre çok zayıf veya yaygın. Harf ve rakam içeren başka bir şifre seçin.'
  if (error.code === 'reauthentication_not_valid') return 'Kod hatalı veya süresi dolmuş'
  if (error.status === 429) return 'Çok sık denendi. Bir dakika sonra tekrar deneyin.'
  return 'Şifre değiştirilemedi. Tekrar deneyin.'
}

/** Oturumu açık kullanıcının şifresini belirler. Supabase isterse e-postaya gelen kodu da sorar. */
export function SetPasswordForm({ onDone, label = 'Şifreyi kaydet' }: { onDone: () => void; label?: string }) {
  const [password, setPassword] = useState('')
  const [repeat, setRepeat] = useState('')
  const [nonce, setNonce] = useState<string | null>(null)
  const { busy, error, run } = useAction()

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    let saved = false
    await run(async () => {
      if (password !== repeat) throw new Error('Şifreler aynı değil')
      const { error: err } = await supabase.auth.updateUser({ password, ...(nonce ? { nonce: nonce.trim() } : {}) })
      if (err?.code === 'reauthentication_needed') {
        const { error: sendError } = await supabase.auth.reauthenticate()
        if (sendError) throw new Error('Doğrulama kodu gönderilemedi. Biraz sonra tekrar deneyin.')
        setNonce('')
        return
      }
      if (err) throw new Error(passwordError(err))
      saved = true
    })
    if (!saved) return
    setPassword('')
    setRepeat('')
    setNonce(null)
    onDone()
  }

  return (
    <form onSubmit={submit} className="space-y-3.5">
      {error && <Notice kind="error">{error}</Notice>}
      <Field label="Yeni şifre (en az 8 karakter)">
        <input className={inputClass} type="password" required minLength={8} maxLength={72} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
      </Field>
      <Field label="Yeni şifre (tekrar)">
        <input className={inputClass} type="password" required minLength={8} maxLength={72} autoComplete="new-password" value={repeat} onChange={(e) => setRepeat(e.target.value)} />
      </Field>
      {nonce !== null && (
        <>
          <Notice kind="info">Güvenliğiniz için e-postanıza bir doğrulama kodu gönderdik.</Notice>
          <Field label="Doğrulama kodu">
            <input className={inputClass} required inputMode="numeric" autoComplete="one-time-code" maxLength={10} value={nonce} onChange={(e) => setNonce(e.target.value)} />
          </Field>
        </>
      )}
      <Button type="submit" fullWidth loading={busy}>{label}</Button>
    </form>
  )
}
