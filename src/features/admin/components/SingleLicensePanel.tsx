import { useEffect, useState } from 'react'
import { Copy, Download, KeyRound, Plus, Trash2 } from 'lucide-react'
import { getSetting, setSetting } from '@storage/supabase'
import type { IssuedSingleLicense } from '@engines/license/LicenseEngine'
import { logAdminAction } from '../AdminAuditService'

const ISSUED_KEY = 'issued_licenses'

function makeSingleKey(edition: 'pro' | 'premium'): string {
  const seg = () => Math.random().toString(36).slice(2, 6).toUpperCase()
  return `LGS-${edition === 'premium' ? 'PRM' : 'PRO'}-${seg()}-${seg()}`
}

export function SingleLicensePanel() {
  const [items, setItems] = useState<IssuedSingleLicense[]>([])
  const [customerName, setCustomerName] = useState('')
  const [customerEmail, setCustomerEmail] = useState('')
  const [contactPhone, setContactPhone] = useState('')
  const [note, setNote] = useState('')
  const [edition, setEdition] = useState<'pro' | 'premium'>('pro')
  const [days, setDays] = useState(365)
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<'all' | 'ready' | 'active' | 'pro' | 'premium'>('all')

  const filteredItems = items.filter((item) => {
    const q = search.trim().toLowerCase()
    if (q) {
      const m =
        item.code.toLowerCase().includes(q) ||
        item.customerName.toLowerCase().includes(q) ||
        item.customerEmail.toLowerCase().includes(q) ||
        (item.contactPhone ?? '').toLowerCase().includes(q)
      if (!m) return false
    }
    if (filter === 'ready') return !item.redeemedByStudentId
    if (filter === 'active') return Boolean(item.redeemedByStudentId)
    if (filter === 'pro') return item.edition === 'pro'
    if (filter === 'premium') return item.edition === 'premium'
    return true
  })

  useEffect(() => {
    getSetting<IssuedSingleLicense[]>(ISSUED_KEY, [])
      .then((list) => setItems(Array.isArray(list) ? list : []))
      .catch(() => {})
  }, [])

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    if (!customerName.trim() || !customerEmail.trim()) {
      setNotice('Ad Soyad ve E-posta adresi zorunludur.')
      return
    }
    setSaving(true)
    setNotice(null)
    try {
      const code = makeSingleKey(edition)
      const entry: IssuedSingleLicense = {
        code,
        customerName: customerName.trim(),
        customerEmail: customerEmail.trim().toLowerCase(),
        contactPhone: contactPhone.trim() || undefined,
        note: note.trim() || undefined,
        edition,
        days,
        createdAt: new Date().toISOString(),
        grantType: 'single_key',
      }
      const next = [entry, ...items].slice(0, 200)
      await setSetting(ISSUED_KEY, next)
      setItems(next)
      await logAdminAction(
        'Tekli Lisans Üretildi',
        `${entry.customerName} (${entry.customerEmail}) · ${code}`
      )
      setCustomerName('')
      setCustomerEmail('')
      setContactPhone('')
      setNote('')
      setNotice(`Anahtar üretildi: ${code}`)
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(code: string) {
    const next = items.filter((i) => i.code !== code)
    await setSetting(ISSUED_KEY, next)
    setItems(next)
  }

  function handleExportCsv() {
    const header = ['Anahtar', 'Ad Soyad', 'E-posta', 'Telefon', 'Not', 'Paket', 'Sure (Gun)', 'Tip', 'Durum', 'Ogrenci ID', 'Tarih']
    const rows = items.map((i) => [
      i.code,
      i.customerName,
      i.customerEmail,
      i.contactPhone ?? '',
      i.note ?? '',
      i.edition.toUpperCase(),
      String(i.days),
      i.grantType === 'direct' ? 'Dogrudan' : 'Tekli Key',
      i.redeemedByStudentId ? 'Kullanildi' : 'Hazir',
      i.redeemedByStudentId ?? '',
      i.createdAt.slice(0, 10),
    ])
    const csv = '\uFEFF' + [header, ...rows].map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `lgs-rota-tekli-lisanslar-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="rounded-2xl border border-(--border-default) bg-(--bg-surface) p-5 space-y-4 mt-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-indigo-500/15 flex items-center justify-center">
            <KeyRound size={16} className="text-indigo-500" />
          </div>
          <div>
            <h3 className="text-sm font-black text-(--text-primary)">
              Tekli Lisans Anahtarı Üret (Ad Soyad &amp; E-posta Bağlı)
            </h3>
            <p className="text-[11px] text-(--text-muted)">
              Üretilen anahtar kişi bilgilerine bağlanır ve veritabanında kalıcı olarak saklanır ({items.length} kayıt)
            </p>
          </div>
        </div>
        {items.length > 0 && (
          <button
            type="button"
            onClick={handleExportCsv}
            className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5"
          >
            <Download size={13} />
            CSV İndir
          </button>
        )}
      </div>

      <form onSubmit={handleCreate} className="space-y-2.5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          <input
            type="text"
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            placeholder="Ad Soyad *"
            className="px-3 py-2 rounded-xl bg-(--bg-subtle) border border-(--border-default) text-xs text-(--text-primary) outline-none focus:border-indigo-400"
          />
          <input
            type="email"
            value={customerEmail}
            onChange={(e) => setCustomerEmail(e.target.value)}
            placeholder="E-posta adresi *"
            className="px-3 py-2 rounded-xl bg-(--bg-subtle) border border-(--border-default) text-xs text-(--text-primary) outline-none focus:border-indigo-400"
          />
          <input
            type="text"
            value={contactPhone}
            onChange={(e) => setContactPhone(e.target.value)}
            placeholder="Telefon (opsiyonel)"
            className="px-3 py-2 rounded-xl bg-(--bg-subtle) border border-(--border-default) text-xs text-(--text-primary) outline-none focus:border-indigo-400"
          />
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Not (ör. Havale / Veli)"
            className="px-3 py-2 rounded-xl bg-(--bg-subtle) border border-(--border-default) text-xs text-(--text-primary) outline-none focus:border-indigo-400"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={edition}
            onChange={(e) => setEdition(e.target.value as 'pro' | 'premium')}
            className="px-3 py-2 rounded-xl bg-(--bg-subtle) border border-(--border-default) text-xs text-(--text-primary) outline-none"
          >
            <option value="pro">PRO Paket</option>
            <option value="premium">PREMIUM Paket</option>
          </select>
          <select
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
            className="px-3 py-2 rounded-xl bg-(--bg-subtle) border border-(--border-default) text-xs text-(--text-primary) outline-none"
          >
            <option value={30}>30 Gün (1 Ay)</option>
            <option value={90}>90 Gün (3 Ay)</option>
            <option value={180}>180 Gün (6 Ay)</option>
            <option value={365}>365 Gün (1 Yıl)</option>
          </select>
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50"
          >
            <Plus size={13} />
            {saving ? 'Üretiliyor...' : 'Tekli Anahtar Üret'}
          </button>
          {notice && <p className="text-xs font-semibold text-emerald-500">{notice}</p>}
        </div>
      </form>

      {items.length > 0 && (
        <div className="space-y-2 pt-2 border-t border-(--border-default)">
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Ad, e-posta, telefon veya anahtar ara..."
              className="flex-1 min-w-[180px] px-3 py-1.5 rounded-xl bg-(--bg-subtle) border border-(--border-default) text-xs text-(--text-primary) outline-none focus:border-indigo-400"
            />
            <div className="flex flex-wrap gap-1">
              {([
                { id: 'all', label: `Tümü (${items.length})` },
                { id: 'ready', label: 'Hazır' },
                { id: 'active', label: 'Aktif' },
                { id: 'pro', label: 'PRO' },
                { id: 'premium', label: 'PREMIUM' },
              ] as const).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFilter(f.id)}
                  className={`px-2 py-1 rounded-lg text-[10px] font-bold transition-colors ${
                    filter === f.id
                      ? 'bg-indigo-600 text-white'
                      : 'bg-(--bg-subtle) text-(--text-muted) hover:text-(--text-primary)'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
            {filteredItems.length === 0 ? (
              <p className="text-xs text-(--text-muted) py-4 text-center">Eşleşen tekli lisans kaydı yok.</p>
            ) : (
              filteredItems.map((item) => (
            <div
              key={item.code}
              className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-(--bg-subtle) border border-(--border-default) text-xs"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono font-bold text-(--text-primary)">{item.code}</span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-500/15 text-indigo-500 font-bold uppercase">
                    {item.edition} · {item.days}g
                  </span>
                  {item.grantType === 'direct' && (
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-500 font-bold">
                      Doğrudan Atama
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-(--text-muted) mt-0.5 truncate">
                  {item.customerName} {item.customerEmail ? `· ${item.customerEmail}` : ''}
                  {item.contactPhone ? ` · ${item.contactPhone}` : ''}
                  {item.note ? ` · (${item.note})` : ''}
                </p>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <span
                  className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                    item.redeemedByStudentId
                      ? 'bg-emerald-500/15 text-emerald-500'
                      : 'bg-amber-500/15 text-amber-500'
                  }`}
                >
                  {item.redeemedByStudentId ? 'Aktif' : 'Hazır'}
                </span>
                <button
                  type="button"
                  onClick={() => navigator.clipboard?.writeText(item.code)}
                  className="p-1 rounded-lg hover:bg-black/10 text-(--text-muted)"
                  title="Anahtarı kopyala"
                >
                  <Copy size={12} />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(item.code)}
                  className="p-1 rounded-lg hover:bg-rose-500/15 text-rose-400"
                  title="Kaydı sil"
                >
                  <Trash2 size={12} />
                </button>
              </div>
            </div>
            ))
            )}
          </div>
        </div>
      )}
    </div>
  )
}
