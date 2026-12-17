import { useEffect, useState } from 'react'
import { BellRing, Send, Trash2 } from 'lucide-react'
import { getSetting, setSetting } from '@storage/supabase'
import { logAdminAction } from '../AdminAuditService'

export interface AdminBroadcast {
  id: string
  title: string
  body: string
  icon: string
  target: 'all' | 'grade8' | 'grade7'
  createdAt: string
}

const BROADCAST_KEY = 'admin_broadcasts'

export function BroadcastNotificationPanel() {
  const [items, setItems] = useState<AdminBroadcast[]>([])
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [icon, setIcon] = useState('📢')
  const [target, setTarget] = useState<AdminBroadcast['target']>('all')
  const [sending, setSending] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)

  useEffect(() => {
    getSetting<AdminBroadcast[]>(BROADCAST_KEY, [])
      .then((list) => setItems(Array.isArray(list) ? list : []))
      .catch(() => {})
  }, [])

  async function handleSend(e: React.FormEvent) {
    e.preventDefault()
    if (!title.trim() || !body.trim()) return
    setSending(true)
    setNotice(null)
    try {
      const next: AdminBroadcast[] = [
        {
          id: crypto.randomUUID(),
          title: title.trim(),
          body: body.trim(),
          icon,
          target,
          createdAt: new Date().toISOString(),
        },
        ...items,
      ].slice(0, 30)
      await setSetting(BROADCAST_KEY, next)
      setItems(next)
      await logAdminAction('Toplu Bildirim', `${title.trim()} (${target})`)
      setTitle('')
      setBody('')
      setNotice('Bildirim yayınlandı! Öğrencilerin bildirim ziline düşecektir.')
    } finally {
      setSending(false)
    }
  }

  async function handleDelete(id: string) {
    const next = items.filter((i) => i.id !== id)
    await setSetting(BROADCAST_KEY, next)
    setItems(next)
  }

  return (
    <div className="rounded-2xl border border-indigo-500/25 bg-white/[0.03] p-5 space-y-4">
      <div className="flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-xl bg-indigo-500/20 flex items-center justify-center">
          <BellRing size={16} className="text-indigo-300" />
        </div>
        <div>
          <h3 className="text-sm font-bold text-white">Hedefli Uygulama İçi Bildirim Gönder</h3>
          <p className="text-[11px] text-white/55">
            Gönderilen bildirimler öğrencilerin sağ üst bildirim ziline anında düşer.
          </p>
        </div>
      </div>

      <form onSubmit={handleSend} className="space-y-2.5">
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Bildirim başlığı (ör. Canlı Prova Başladı!)"
            className="sm:col-span-2 px-3 py-2 rounded-xl bg-slate-900/70 border border-white/15 text-xs text-white outline-none focus:border-indigo-400"
          />
          <select
            value={target}
            onChange={(e) => setTarget(e.target.value as AdminBroadcast['target'])}
            className="px-3 py-2 rounded-xl bg-slate-900/70 border border-white/15 text-xs text-white outline-none"
          >
            <option value="all">Tüm Öğrenciler</option>
            <option value="grade8">8. Sınıf (LGS)</option>
            <option value="grade7">7. Sınıf</option>
          </select>
          <select
            value={icon}
            onChange={(e) => setIcon(e.target.value)}
            className="px-3 py-2 rounded-xl bg-slate-900/70 border border-white/15 text-xs text-white outline-none"
          >
            <option value="📢">📢 Duyuru</option>
            <option value="🏆">🏆 Ödül / Sınav</option>
            <option value="⚡">⚡ Hatırlatma</option>
            <option value="🎯">🎯 Hedef</option>
          </select>
        </div>
        <div className="flex gap-2">
          <input
            type="text"
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Bildirim mesajı..."
            className="flex-1 px-3 py-2 rounded-xl bg-slate-900/70 border border-white/15 text-xs text-white outline-none focus:border-indigo-400"
          />
          <button
            type="submit"
            disabled={sending || !title.trim() || !body.trim()}
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50"
          >
            <Send size={13} />
            Yayınla
          </button>
        </div>
        {notice && <p className="text-xs font-semibold text-emerald-300">{notice}</p>}
      </form>

      {items.length > 0 && (
        <div className="space-y-2 pt-2 border-t border-white/10 max-h-48 overflow-y-auto">
          {items.map((b) => (
            <div
              key={b.id}
              className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-white/[0.02] border border-white/10 text-xs"
            >
              <div className="min-w-0">
                <p className="font-bold text-white truncate">
                  {b.icon} {b.title}{' '}
                  <span className="text-[10px] font-normal text-white/50">
                    ({b.target === 'all' ? 'Tümü' : b.target === 'grade8' ? '8. Sınıf' : '7. Sınıf'})
                  </span>
                </p>
                <p className="text-[11px] text-white/65 truncate">{b.body}</p>
              </div>
              <button
                type="button"
                onClick={() => handleDelete(b.id)}
                className="p-1.5 rounded-lg bg-rose-500/15 text-rose-300 hover:bg-rose-500/25 shrink-0"
              >
                <Trash2 size={12} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
