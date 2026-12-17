import { useEffect, useMemo, useState } from 'react'
import { CheckCircle2, RotateCcw, ShieldAlert } from 'lucide-react'
import {
  QUARANTINE_SUMMARY,
  loadQuarantineOverrides,
  saveQuarantineOverride,
  type QuarantineOverride,
} from '@engines/question/QuestionQuality'
import { LGS_REAL_QUESTIONS } from '@data/lgsRealQuestions'
import { logAdminAction } from '../AdminAuditService'
import { cn } from '@utils/cn'

const REASON_LABELS: Record<string, string> = {
  missing_visual_reference: 'Görsel / Şekil eksik',
  garbled_math_or_characters: 'Bozuk matematik / karakter',
}

export function QuarantineRescuePanel() {
  const [overrides, setOverrides] = useState<Record<string, QuarantineOverride>>({})
  const [filter, setFilter] = useState<'quarantined' | 'rescued' | 'all'>('quarantined')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [draftText, setDraftText] = useState('')
  const [draftImg, setDraftImg] = useState('')
  const [savingId, setSavingId] = useState<string | null>(null)

  useEffect(() => {
    loadQuarantineOverrides().then(setOverrides).catch(() => {})
  }, [])

  const questionById = useMemo(() => {
    const map = new Map<string, (typeof LGS_REAL_QUESTIONS)[number]>()
    for (const q of LGS_REAL_QUESTIONS) {
      map.set(q.id, q)
    }
    return map
  }, [])

  const entries = useMemo(() => {
    return Object.entries(QUARANTINE_SUMMARY.reasonsById).map(([id, reasons]) => ({
      id,
      reasons,
      question: questionById.get(id),
      override: overrides[id],
    }))
  }, [questionById, overrides])

  const rescuedCount = entries.filter((e) => e.override?.rescued).length
  const filtered = entries.filter((e) => {
    if (filter === 'rescued') return Boolean(e.override?.rescued)
    if (filter === 'quarantined') return !e.override?.rescued
    return true
  })

  async function handleRescue(id: string, rescued: boolean) {
    setSavingId(id)
    try {
      const next = await saveQuarantineOverride(id, {
        rescued,
        updatedText: draftText.trim() || overrides[id]?.updatedText,
        imageUrl: draftImg.trim() || overrides[id]?.imageUrl,
        rescuedAt: rescued ? new Date().toISOString() : undefined,
      })
      setOverrides(next)
      setEditingId(null)
      await logAdminAction(
        rescued ? 'Karantina Kurtarma' : 'Karantinaya Geri Alma',
        `${id} (${rescued ? 'Onaylandı ve havuza alındı' : 'Tekrar karantinaya alındı'})`
      )
    } finally {
      setSavingId(null)
    }
  }

  return (
    <div className="rounded-2xl border border-amber-500/25 bg-white/[0.03] p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-amber-500/20 flex items-center justify-center">
            <ShieldAlert size={16} className="text-amber-300" />
          </div>
          <div>
            <h3 className="font-bold text-white text-sm">
              Otomatik Karantina Kurtarma Editörü ({entries.length} Soru)
            </h3>
            <p className="text-[11px] text-white/55">
              Kurtarılan: {rescuedCount} · Karantinada bekleyen: {entries.length - rescuedCount}
            </p>
          </div>
        </div>
        <div className="flex gap-1.5">
          {([
            { id: 'quarantined', label: `Karantina (${entries.length - rescuedCount})` },
            { id: 'rescued', label: `Kurtarıldı (${rescuedCount})` },
            { id: 'all', label: 'Tümü' },
          ] as const).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={cn(
                'px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors',
                filter === f.id ? 'bg-amber-600 text-white' : 'bg-white/10 text-white/60 hover:text-white'
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
        {filtered.length === 0 ? (
          <p className="text-xs text-white/45 py-6 text-center">Bu görünümde karantina sorusu yok.</p>
        ) : (
          filtered.map((item) => {
            const isEditing = editingId === item.id
            const displayText =
              item.override?.updatedText ?? item.question?.content?.text ?? 'Soru metni yerel havuzda bulunamadı.'
            return (
              <div
                key={item.id}
                className="p-3.5 rounded-xl border border-white/10 bg-white/[0.02] space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-mono font-bold text-indigo-300">{item.id}</span>
                    {item.reasons.map((r) => (
                      <span
                        key={r}
                        className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-semibold"
                      >
                        {REASON_LABELS[r] ?? r}
                      </span>
                    ))}
                    {item.override?.rescued && (
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-bold">
                        Kurtarıldı
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5">
                    {!item.override?.rescued ? (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            if (isEditing) {
                              setEditingId(null)
                            } else {
                              setEditingId(item.id)
                              setDraftText(displayText)
                              setDraftImg(item.override?.imageUrl ?? '')
                            }
                          }}
                          className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-white/10 text-white/80 hover:bg-white/15"
                        >
                          {isEditing ? 'Kapat' : 'Düzenle'}
                        </button>
                        <button
                          type="button"
                          disabled={savingId === item.id}
                          onClick={() => handleRescue(item.id, true)}
                          className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-600/80 hover:bg-emerald-600 text-white inline-flex items-center gap-1 disabled:opacity-50"
                        >
                          <CheckCircle2 size={12} />
                          Onayla &amp; Havuza Al
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        disabled={savingId === item.id}
                        onClick={() => handleRescue(item.id, false)}
                        className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 inline-flex items-center gap-1"
                      >
                        <RotateCcw size={12} />
                        Karantinaya Al
                      </button>
                    )}
                  </div>
                </div>

                <p className="text-xs text-white/70 line-clamp-2">{displayText}</p>

                {isEditing && (
                  <div className="pt-2 border-t border-white/10 space-y-2">
                    <textarea
                      rows={3}
                      value={draftText}
                      onChange={(e) => setDraftText(e.target.value)}
                      placeholder="Düzeltilmiş soru metni..."
                      className="w-full px-3 py-2 rounded-xl bg-slate-900/70 border border-white/15 text-xs text-white outline-none focus:border-amber-400"
                    />
                    <input
                      type="url"
                      value={draftImg}
                      onChange={(e) => setDraftImg(e.target.value)}
                      placeholder="Opsiyonel görsel URL (https://...)"
                      className="w-full px-3 py-2 rounded-xl bg-slate-900/70 border border-white/15 text-xs text-white outline-none focus:border-amber-400"
                    />
                  </div>
                )}
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
