import { useEffect, useState } from 'react'
import { Plus, Trash2, UserPlus } from 'lucide-react'
import { supabase } from '@storage/supabase/client'
import { cn } from '@utils/cn'
import { logAdminAction } from '../AdminAuditService'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const sb = supabase as any

interface AdminRow { user_id: string; email: string; is_me: boolean }

/** Platform yöneticileri. Kişinin önce uygulamada kendi hesabını açmış olması gerekir. */
export function AdminAccounts({ onChanged }: { onChanged: () => void }) {
  const [admins, setAdmins] = useState<AdminRow[] | null>(null)
  const [email, setEmail] = useState('')
  const [removing, setRemoving] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)

  async function load() {
    const { data, error } = await sb.rpc('admin_list')
    if (error) setMsg({ ok: false, text: `Yöneticiler yüklenemedi: ${error.message}` })
    else setAdmins(data as AdminRow[])
  }
  useEffect(() => { void load() }, [])

  async function change(fn: string, args: object, action: string, detail: string, done: string) {
    setBusy(true)
    setMsg(null)
    const { error } = await sb.rpc(fn, args)
    if (error) setMsg({ ok: false, text: error.message })
    else {
      setMsg({ ok: true, text: done })
      setEmail('')
      await logAdminAction(action, detail)
      await load()
      onChanged()
    }
    setRemoving(null)
    setBusy(false)
  }

  return (
    <div className="rounded-2xl border border-violet-500/25 bg-white/[0.03] p-5 space-y-4">
      <div className="flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-xl bg-violet-500/20 flex items-center justify-center"><UserPlus size={16} className="text-violet-300" /></div>
        <div>
          <h3 className="text-sm font-bold text-white">Yönetici Hesapları</h3>
          <p className="text-[11px] text-white/60">Buradaki herkes panelin tamamını yönetir ve kendi hesabıyla giriş yapar.</p>
        </div>
      </div>
      {!admins && !msg && <p className="text-xs text-white/60">Yükleniyor…</p>}
      <ul className="space-y-2">
        {admins?.map((a) => (
          <li key={a.user_id} className="p-3 rounded-xl border border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs">
            <span className="font-mono text-white">{a.email}</span>
            {a.is_me ? <span className="text-white/60">Siz</span> : (
              <button type="button" disabled={busy}
                onClick={() => removing === a.user_id
                  ? void change('admin_remove', { p_user: a.user_id }, 'Admin Çıkarıldı', a.email, 'Yönetici yetkisi kaldırıldı.')
                  : setRemoving(a.user_id)}
                className="px-2.5 py-1.5 rounded-lg font-semibold bg-rose-500/15 text-rose-300 hover:bg-rose-500/25 inline-flex items-center gap-1">
                <Trash2 size={12} /> {removing === a.user_id ? 'Emin misiniz?' : 'Çıkar'}
              </button>
            )}
          </li>
        ))}
      </ul>
      <form className="flex flex-wrap gap-2.5"
        onSubmit={(e) => { e.preventDefault(); void change('admin_add', { p_email: email }, 'Admin Eklendi', email.trim().toLowerCase(), 'Yönetici eklendi.') }}>
        <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} aria-label="Yeni yöneticinin e-postası" placeholder="Kayıtlı hesabın e-postası"
          className="flex-1 min-w-52 px-3 py-2 rounded-xl bg-slate-900/70 border border-white/15 text-xs text-white outline-none focus:border-violet-400" />
        <button type="submit" disabled={busy} className="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50">
          <Plus size={14} /> Yönetici ekle
        </button>
      </form>
      {msg && <p role="status" className={cn('text-xs font-semibold', msg.ok ? 'text-emerald-300' : 'text-rose-300')}>{msg.text}</p>}
    </div>
  )
}
