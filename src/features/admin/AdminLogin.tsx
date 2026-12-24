import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Lock, LogOut, RefreshCw } from 'lucide-react'
import { supabase } from '@storage/supabase/client'
import { useAppStore } from '@app/stores/appStore'
import { useStudentStore } from '@app/stores/studentStore'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const sb = supabase as any

type State = { kind: 'checking' } | { kind: 'login' } | { kind: 'denied'; email: string } | { kind: 'error' }

/** Oturumu kapatır; bu cihazda seçili öğrenci profilini de bırakır. */
export async function signOutAccount(): Promise<void> {
  await supabase.auth.signOut({ scope: 'local' })
  useAppStore.getState().setCurrentStudentId(null)
  useStudentStore.getState().reset()
}

/** Panel yetkisi ortak şifreden değil, sunucudaki platform yöneticisi kaydından gelir. */
export function AdminLogin({ onAuth }: { onAuth: () => void }) {
  const [state, setState] = useState<State>({ kind: 'checking' })
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function check() {
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) return setState({ kind: 'login' })
    const { data, error: err } = await sb.rpc('school_is_platform_admin')
    if (err) return setState({ kind: 'error' })
    if (data === true) return onAuth()
    setState({ kind: 'denied', email: session.user.email ?? '' })
  }

  useEffect(() => { void check() }, [])

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError('')
    const { error: err } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password })
    if (err) setError(/confirm/i.test(err.message) ? 'Önce e-postanıza gelen bağlantıyı onaylayın' : 'E-posta veya şifre hatalı')
    else await check()
    setBusy(false)
  }

  async function switchAccount() {
    await signOutAccount()
    setState({ kind: 'login' })
  }

  const inputCls = 'w-full px-3.5 py-3 rounded-xl text-sm bg-slate-900/60 border border-slate-700 text-white outline-none focus:border-indigo-500'
  const buttonCls = 'w-full py-3 rounded-xl font-bold text-sm text-white bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 flex items-center justify-center gap-2'

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-slate-950">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="w-16 h-16 rounded-2xl mx-auto mb-4 flex items-center justify-center bg-indigo-600">
            <Lock size={28} className="text-white" />
          </div>
          <h1 className="text-2xl font-black text-white">Admin Paneli</h1>
          <p className="text-slate-400 text-sm mt-1">LGS Rota Yönetim Merkezi</p>
        </div>
        <div className="rounded-2xl border border-slate-700/60 bg-slate-800/80 p-6 text-sm text-slate-300">
          {state.kind === 'checking' && <p>Oturum kontrol ediliyor…</p>}
          {state.kind === 'error' && (
            <div className="space-y-4">
              <p role="alert">Yetki kontrol edilemedi. İnternet bağlantınızı kontrol edip tekrar deneyin.</p>
              <button type="button" className={buttonCls} onClick={() => { setState({ kind: 'checking' }); void check() }}>
                <RefreshCw size={15} /> Tekrar dene
              </button>
            </div>
          )}
          {state.kind === 'denied' && (
            <div className="space-y-4">
              <p role="alert"><strong className="text-white">{state.email}</strong> hesabının yönetici yetkisi yok.</p>
              <button type="button" className={buttonCls} onClick={() => void switchAccount()}><LogOut size={15} /> Başka hesapla gir</button>
            </div>
          )}
          {state.kind === 'login' && (
            <form onSubmit={submit} className="space-y-4">
              <label className="block">
                <span className="block mb-1.5 text-xs font-bold text-slate-400">E-posta</span>
                <input className={inputCls} type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
              </label>
              <label className="block">
                <span className="block mb-1.5 text-xs font-bold text-slate-400">Şifre</span>
                <input className={inputCls} type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
              </label>
              {error && <p role="alert" className="text-xs font-semibold text-red-400">{error}</p>}
              <button type="submit" disabled={busy} className={buttonCls}>{busy ? 'Kontrol ediliyor…' : 'Giriş yap'}</button>
              <p className="text-xs text-slate-400">
                Hesabınızı Google ile açtıysanız önce <Link className="underline text-slate-200" to="/login">uygulamaya giriş yapın</Link>, sonra bu sayfaya dönün.
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}
