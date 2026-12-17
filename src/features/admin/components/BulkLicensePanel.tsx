import { useEffect, useState } from 'react'
import { Building2, Copy, Download, Plus, Trash2 } from 'lucide-react'
import { getSetting, setSetting } from '@storage/supabase'
import { logAdminAction } from '../AdminAuditService'

export interface BulkLicenseCode {
  code: string
  institution: string
  contactName?: string
  contactEmail?: string
  contactPhone?: string
  note?: string
  edition: 'pro' | 'premium'
  days: number
  createdAt: string
  redeemedByStudentId?: string
  redeemedAt?: string
}

const BULK_KEY = 'bulk_license_codes'

function makeCode(prefix: string): string {
  const seg = () => Math.random().toString(36).slice(2, 6).toUpperCase()
  return `LGS-${prefix}-${seg()}-${seg()}`
}

export function BulkLicensePanel() {
  const [codes, setCodes] = useState<BulkLicenseCode[]>([])
  const [institution, setInstitution] = useState('')
  const [contactName, setContactName] = useState('')
  const [contactEmail, setContactEmail] = useState('')
  const [contactPhone, setContactPhone] = useState('')
  const [note, setNote] = useState('')
  const [count, setCount] = useState(10)
  const [edition, setEdition] = useState<'pro' | 'premium'>('pro')
  const [days, setDays] = useState(365)
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<'all' | 'ready' | 'used' | 'pro' | 'premium'>('all')

  const filteredCodes = codes.filter((c) => {
    const q = search.trim().toLowerCase()
    if (q) {
      const m =
        c.code.toLowerCase().includes(q) ||
        c.institution.toLowerCase().includes(q) ||
        (c.contactName ?? '').toLowerCase().includes(q) ||
        (c.contactEmail ?? '').toLowerCase().includes(q)
      if (!m) return false
    }
    if (filter === 'ready') return !c.redeemedByStudentId
    if (filter === 'used') return Boolean(c.redeemedByStudentId)
    if (filter === 'pro') return c.edition === 'pro'
    if (filter === 'premium') return c.edition === 'premium'
    return true
  })

  useEffect(() => {
    getSetting<BulkLicenseCode[]>(BULK_KEY, [])
      .then((list) => setCodes(Array.isArray(list) ? list : []))
      .catch(() => {})
  }, [])

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault()
    const inst = institution.trim() || 'Genel Kurum'
    const qty = Math.max(1, Math.min(100, count))
    setSaving(true)
    setNotice(null)
    try {
      const now = new Date().toISOString()
      const created: BulkLicenseCode[] = Array.from({ length: qty }, () => ({
        code: makeCode(edition === 'premium' ? 'PRM' : 'PRO'),
        institution: inst,
        contactName: contactName.trim() || undefined,
        contactEmail: contactEmail.trim().toLowerCase() || undefined,
        contactPhone: contactPhone.trim() || undefined,
        note: note.trim() || undefined,
        edition,
        days,
        createdAt: now,
      }))
      const next = [...created, ...codes]
      await setSetting(BULK_KEY, next)
      setCodes(next)
      setInstitution('')
      setContactName('')
      setContactEmail('')
      setContactPhone('')
      setNote('')
      setNotice(`${qty} adet ${edition.toUpperCase()} kurum aktivasyon kodu üretildi.`)
      await logAdminAction('Toplu Lisans Üretimi', `${inst}${contactName.trim() ? ` (${contactName.trim()})` : ''} için ${qty} adet ${edition.toUpperCase()} kodu`)
    } finally {
      setSaving(false)
    }
  }

  function handleExportCsv() {
    const header = ['Kod', 'Kurum/Sinif', 'Yetkili', 'E-posta', 'Telefon', 'Not', 'Paket', 'Sure (Gun)', 'Durum', 'Ogrenci ID', 'Olusturma']
    const rows = codes.map((c) => [
      c.code,
      c.institution,
      c.contactName ?? '',
      c.contactEmail ?? '',
      c.contactPhone ?? '',
      c.note ?? '',
      c.edition.toUpperCase(),
      String(c.days),
      c.redeemedByStudentId ? 'Kullanildi' : 'Bekliyor',
      c.redeemedByStudentId ?? '',
      c.createdAt.slice(0, 10),
    ])
    const csv = '\uFEFF' + [header, ...rows].map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `lgs-rota-kurum-lisanslari-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  async function handleDeleteCode(code: string) {
    const next = codes.filter((c) => c.code !== code)
    await setSetting(BULK_KEY, next)
    setCodes(next)
  }

  return (
    <div className="rounded-2xl border border-(--border-default) bg-(--bg-surface) p-5 space-y-4 mt-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-purple-500/15 flex items-center justify-center">
            <Building2 size={16} className="text-purple-500" />
          </div>
          <div>
            <h3 className="text-sm font-black text-(--text-primary)">
              Toplu Kurum / Sınıf Lisans Üretici
            </h3>
            <p className="text-[11px] text-(--text-muted)">
              Dershane, okul veya sınıflar için tek seferde 1–100 adet aktivasyon kodu üretin ({codes.length} kod)
            </p>
          </div>
        </div>
        {codes.length > 0 && (
          <button
            type="button"
            onClick={handleExportCsv}
            className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5"
          >
            <Download size={13} />
            CSV / Excel İndir
          </button>
        )}
      </div>

      <form onSubmit={handleGenerate} className="space-y-2.5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          <input
            type="text"
            value={institution}
            onChange={(e) => setInstitution(e.target.value)}
            placeholder="Kurum / Okul / Sınıf *"
            className="px-3 py-2 rounded-xl bg-(--bg-subtle) border border-(--border-default) text-xs text-(--text-primary) outline-none focus:border-purple-400"
          />
          <input
            type="text"
            value={contactName}
            onChange={(e) => setContactName(e.target.value)}
            placeholder="Yetkili Ad Soyad"
            className="px-3 py-2 rounded-xl bg-(--bg-subtle) border border-(--border-default) text-xs text-(--text-primary) outline-none focus:border-purple-400"
          />
          <input
            type="email"
            value={contactEmail}
            onChange={(e) => setContactEmail(e.target.value)}
            placeholder="Kurum E-posta"
            className="px-3 py-2 rounded-xl bg-(--bg-subtle) border border-(--border-default) text-xs text-(--text-primary) outline-none focus:border-purple-400"
          />
          <input
            type="text"
            value={contactPhone}
            onChange={(e) => setContactPhone(e.target.value)}
            placeholder="Telefon / Not"
            className="px-3 py-2 rounded-xl bg-(--bg-subtle) border border-(--border-default) text-xs text-(--text-primary) outline-none focus:border-purple-400"
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Ek not (opsiyonel)"
            className="sm:col-span-2 px-3 py-2 rounded-xl bg-(--bg-subtle) border border-(--border-default) text-xs text-(--text-primary) outline-none focus:border-purple-400"
          />
          <div className="flex gap-2">
            <input
              type="number"
              min={1}
              max={100}
              value={count}
              onChange={(e) => setCount(Number(e.target.value))}
              className="w-20 px-2.5 py-2 rounded-xl bg-(--bg-subtle) border border-(--border-default) text-xs text-(--text-primary) outline-none"
              title="Kod adedi"
            />
            <select
              value={edition}
              onChange={(e) => setEdition(e.target.value as 'pro' | 'premium')}
              className="flex-1 px-2.5 py-2 rounded-xl bg-(--bg-subtle) border border-(--border-default) text-xs text-(--text-primary) outline-none"
            >
              <option value="pro">PRO</option>
              <option value="premium">PREMIUM</option>
            </select>
          </div>
          <div className="flex gap-2">
            <input
              type="number"
              min={30}
              max={1095}
              value={days}
              onChange={(e) => setDays(Number(e.target.value))}
              className="w-20 px-2.5 py-2 rounded-xl bg-(--bg-subtle) border border-(--border-default) text-xs text-(--text-primary) outline-none"
              title="Gün"
            />
            <button
              type="submit"
              disabled={saving}
              className="flex-1 px-3 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold inline-flex items-center justify-center gap-1 disabled:opacity-50"
            >
              <Plus size={13} />
              Üret
            </button>
          </div>
        </div>
      </form>

      {notice && <p className="text-xs font-semibold text-emerald-500">{notice}</p>}

      {codes.length > 0 && (
        <div className="space-y-2 pt-2 border-t border-(--border-default)">
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Kurum, yetkili, e-posta veya kod ara..."
              className="flex-1 min-w-[180px] px-3 py-1.5 rounded-xl bg-(--bg-subtle) border border-(--border-default) text-xs text-(--text-primary) outline-none focus:border-purple-400"
            />
            <div className="flex flex-wrap gap-1">
              {([
                { id: 'all', label: `Tümü (${codes.length})` },
                { id: 'ready', label: 'Hazır' },
                { id: 'used', label: 'Kullanıldı' },
                { id: 'pro', label: 'PRO' },
                { id: 'premium', label: 'PREMIUM' },
              ] as const).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFilter(f.id)}
                  className={`px-2 py-1 rounded-lg text-[10px] font-bold transition-colors ${
                    filter === f.id
                      ? 'bg-purple-600 text-white'
                      : 'bg-(--bg-subtle) text-(--text-muted) hover:text-(--text-primary)'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
            {filteredCodes.length === 0 ? (
              <p className="text-xs text-(--text-muted) py-4 text-center">Eşleşen kurum kodu bulunamadı.</p>
            ) : (
              filteredCodes.map((c) => (
            <div
              key={c.code}
              className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-(--bg-subtle) border border-(--border-default) text-xs"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="font-mono font-bold text-(--text-primary)">{c.code}</span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-purple-500/15 text-purple-500 font-bold uppercase">
                  {c.edition} · {c.days}g
                </span>
                <span className="text-[11px] text-(--text-muted) truncate">
                  {c.institution}
                  {c.contactName ? ` · ${c.contactName}` : ''}
                  {c.contactEmail ? ` (${c.contactEmail})` : ''}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <span
                  className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                    c.redeemedByStudentId
                      ? 'bg-emerald-500/15 text-emerald-500'
                      : 'bg-amber-500/15 text-amber-500'
                  }`}
                >
                  {c.redeemedByStudentId ? 'Kullanıldı' : 'Hazır'}
                </span>
                <button
                  type="button"
                  onClick={() => navigator.clipboard?.writeText(c.code)}
                  className="p-1 rounded-lg hover:bg-black/10 text-(--text-muted)"
                  title="Kodu kopyala"
                >
                  <Copy size={12} />
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteCode(c.code)}
                  className="p-1 rounded-lg hover:bg-rose-500/15 text-rose-400"
                  title="Kodu sil"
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
