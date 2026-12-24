import { useState } from 'react'
import { ArrowLeft, ChevronRight, Pencil, Plus } from 'lucide-react'
import { Card } from '@components/ui/Card'
import { Button } from '@components/ui/Button'
import { schoolApi, type SaveSchoolInput, type SchoolEdition, type SchoolRecord } from './schoolApi'
import { dateInputValue, endOfDayIso, formatDate } from './schoolUtils'
import { SchoolAuthGate } from './SchoolAuthGate'
import { SchoolPanel } from './SchoolPanel'
import { Field, Notice, inputClass } from './ui'
import { useAction, useAsync } from './useAsync'

/** Admin paneli → Okullar sekmesi. Yetki admin şifresinden değil, Supabase hesabından gelir. */
export default function AdminSchoolsTab() {
  return (
    <SchoolAuthGate allowSignup={false} intro="Okulları yönetmek için platform yöneticisi olarak tanımlı hesabınızla giriş yapın.">
      {(user) => <Schools key={user.id} userId={user.id} email={user.email} />}
    </SchoolAuthGate>
  )
}

function Schools({ userId, email }: { userId: string; email: string }) {
  const { data, error, reload } = useAsync(async () => {
    const isAdmin = await schoolApi.isPlatformAdmin()
    return { isAdmin, schools: isAdmin ? await schoolApi.overview() : [] }
  }, userId)
  const [openId, setOpenId] = useState<string | null>(null)
  const [editing, setEditing] = useState<SchoolRecord | 'new' | null>(null)
  const action = useAction()

  if (error && !data) return <Notice kind="error">{error}</Notice>
  if (!data) return <p className="text-sm text-(--text-muted)">Yükleniyor…</p>
  if (!data.isAdmin) {
    return <Notice kind="error">{email} hesabı platform yöneticisi değil. Tanımlı yönetici hesabıyla giriş yapın.</Notice>
  }

  const open = data.schools.find((s) => s.id === openId)
  const edit = (id: string) => void action.run(async () => setEditing(await schoolApi.getSchool(id)))

  if (editing) {
    return (
      <SchoolForm
        school={editing === 'new' ? null : editing}
        onCancel={() => setEditing(null)}
        onSaved={(id) => { setEditing(null); setOpenId(id); reload() }}
      />
    )
  }

  if (open) {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="ghost" size="sm" leftIcon={<ArrowLeft size={16} />} onClick={() => setOpenId(null)}>Okullar</Button>
          <h2 className="flex-1 text-xl font-black text-(--text-primary)">{open.name}</h2>
          <Button variant="secondary" size="sm" loading={action.busy} leftIcon={<Pencil size={14} />} onClick={() => edit(open.id)}>
            Kota ve lisansı düzenle
          </Button>
        </div>
        {action.error && <Notice kind="error">{action.error}</Notice>}
        <SchoolPanel key={open.id} school={open} onChanged={reload} />
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-black text-(--text-primary)">Okullar ({data.schools.length})</h2>
        <Button size="sm" leftIcon={<Plus size={16} />} onClick={() => setEditing('new')}>Okul ekle</Button>
      </div>
      {data.schools.length === 0 && (
        <p className="text-sm text-(--text-muted)">Henüz okul yok. Okulu ekledikten sonra yöneticisini davet edin.</p>
      )}
      <div className="grid gap-3 md:grid-cols-2">
        {data.schools.map((s) => (
          <button key={s.id} type="button" onClick={() => setOpenId(s.id)}
            className="flex items-center justify-between gap-3 rounded-2xl border border-(--border-default) bg-(--bg-surface) p-4 text-left hover:border-indigo-400">
            <span className="min-w-0">
              <span className="block font-black text-(--text-primary) truncate">{s.name}</span>
              <span className="block mt-1 text-xs text-(--text-muted) tabular-nums">
                {s.students_used} / {s.student_quota} öğrenci · {s.edition.toUpperCase()} · {s.is_writable ? `bitiş ${formatDate(s.expires_at)}` : 'lisans aktif değil'}
              </span>
            </span>
            <ChevronRight size={18} className="shrink-0 text-(--text-muted)" />
          </button>
        ))}
      </div>
    </div>
  )
}

function SchoolForm({ school, onCancel, onSaved }: {
  school: SchoolRecord | null
  onCancel: () => void
  onSaved: (id: string) => void
}) {
  const [form, setForm] = useState(() => ({
    name: school?.name ?? '',
    quota: String(school?.student_quota ?? 100),
    expires: dateInputValue(school?.expires_at ?? new Date(Date.now() + 365 * 86_400_000).toISOString()),
    edition: (school?.edition ?? 'pro') as SchoolEdition,
    isActive: school?.is_active ?? true,
    contactName: school?.contact_name ?? '',
    contactEmail: school?.contact_email ?? '',
    contactPhone: school?.contact_phone ?? '',
  }))
  const { busy, error, run } = useAction()
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }))

  function submit(e: React.FormEvent) {
    e.preventDefault()
    const { quota, expires, ...rest } = form
    const input: SaveSchoolInput = { ...rest, id: school?.id ?? null, quota: Number(quota), expiresAt: endOfDayIso(expires) }
    void run(async () => onSaved(await schoolApi.saveSchool(input)))
  }

  return (
    <Card className="max-w-2xl">
      <h2 className="mb-4 text-lg font-black text-(--text-primary)">{school ? 'Okulu düzenle' : 'Yeni okul'}</h2>
      <form onSubmit={submit} className="space-y-4">
        {error && <Notice kind="error">{error}</Notice>}
        <Field label="Okul adı">
          <input className={inputClass} required minLength={2} maxLength={150} value={form.name} onChange={(e) => set({ name: e.target.value })} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Öğrenci kotası">
            <input className={inputClass} type="number" required min={0} max={100000} value={form.quota} onChange={(e) => set({ quota: e.target.value })} />
          </Field>
          <Field label="Lisans bitişi">
            <input className={inputClass} type="date" required value={form.expires} onChange={(e) => set({ expires: e.target.value })} />
          </Field>
          <Field label="Paket">
            <select className={inputClass} value={form.edition} onChange={(e) => set({ edition: e.target.value as SchoolEdition })}>
              <option value="pro">PRO</option>
              <option value="premium">PREMIUM</option>
            </select>
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Yetkili (isteğe bağlı)">
            <input className={inputClass} value={form.contactName} onChange={(e) => set({ contactName: e.target.value })} />
          </Field>
          <Field label="E-posta (isteğe bağlı)">
            <input className={inputClass} type="email" value={form.contactEmail} onChange={(e) => set({ contactEmail: e.target.value })} />
          </Field>
          <Field label="Telefon (isteğe bağlı)">
            <input className={inputClass} type="tel" value={form.contactPhone} onChange={(e) => set({ contactPhone: e.target.value })} />
          </Field>
        </div>
        <label className="flex items-center gap-2.5 text-sm text-(--text-primary)">
          <input type="checkbox" className="w-4 h-4 accent-indigo-500" checked={form.isActive} onChange={(e) => set({ isActive: e.target.checked })} />
          Lisans aktif
        </label>
        <div className="flex gap-2">
          <Button type="submit" loading={busy}>Kaydet</Button>
          <Button type="button" variant="ghost" onClick={onCancel}>Vazgeç</Button>
        </div>
      </form>
    </Card>
  )
}
