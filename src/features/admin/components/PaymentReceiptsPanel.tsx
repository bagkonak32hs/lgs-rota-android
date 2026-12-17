import { useEffect, useState } from 'react'
import { CheckCircle2, CreditCard, RefreshCw, Trash2, XCircle } from 'lucide-react'
import {
  fetchPaymentReceipts,
  updatePaymentReceiptStatus,
  deletePaymentReceipt,
  type PaymentReceipt,
} from '@engines/license/PaymentReceiptService'
import { licenseEngine } from '@engines/license/LicenseEngine'
import { logAdminAction } from '../AdminAuditService'
import { cn } from '@utils/cn'

export function PaymentReceiptsPanel({ onApproved }: { onApproved?: () => void }) {
  const [receipts, setReceipts] = useState<PaymentReceipt[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<'pending' | 'all'>('pending')
  const [busyId, setBusyId] = useState<string | null>(null)
  const [previewImg, setPreviewImg] = useState<string | null>(null)

  async function load() {
    setLoading(true)
    try {
      const list = await fetchPaymentReceipts()
      setReceipts(list)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [])

  async function handleApprove(r: PaymentReceipt) {
    setBusyId(r.id)
    try {
      const days = r.billingCycle === 'yearly' ? 365 : 30
      if (r.studentId) {
        await licenseEngine.grantDirectLicense(r.studentId, {
          customerName: r.senderName,
          customerEmail: r.senderEmail,
          edition: r.plan,
          days,
        })
      }
      const next = await updatePaymentReceiptStatus(r.id, 'approved')
      setReceipts(next)
      await logAdminAction(
        'Dekont Onaylandı',
        `${r.senderName} (${r.senderEmail}) · ${r.plan.toUpperCase()} (${days} gün)`
      )
      onApproved?.()
    } finally {
      setBusyId(null)
    }
  }

  async function handleReject(r: PaymentReceipt) {
    setBusyId(r.id)
    try {
      const next = await updatePaymentReceiptStatus(r.id, 'rejected')
      setReceipts(next)
      await logAdminAction('Dekont Reddedildi', `${r.senderName} (${r.senderEmail})`)
    } finally {
      setBusyId(null)
    }
  }

  async function handleDelete(id: string) {
    const next = await deletePaymentReceipt(id)
    setReceipts(next)
  }

  const pendingCount = receipts.filter((r) => r.status === 'pending').length
  const visible = filter === 'pending' ? receipts.filter((r) => r.status === 'pending') : receipts

  return (
    <div className="rounded-2xl border border-(--border-default) bg-(--bg-surface) p-5 space-y-4 mt-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-emerald-500/15 flex items-center justify-center">
            <CreditCard size={16} className="text-emerald-500" />
          </div>
          <div>
            <h3 className="text-sm font-black text-(--text-primary)">
              Gelen Havale / Dekont Bildirimleri ({pendingCount} Bekleyen)
            </h3>
            <p className="text-[11px] text-(--text-muted)">
              Öğrenci veya velilerin gönderdiği dekontları onaylayarak tek tıkla lisans tanımlayın.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setFilter('pending')}
            className={cn(
              'px-2.5 py-1 rounded-lg text-xs font-semibold',
              filter === 'pending' ? 'bg-emerald-600 text-white' : 'bg-(--bg-subtle) text-(--text-muted)'
            )}
          >
            Bekleyen ({pendingCount})
          </button>
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={cn(
              'px-2.5 py-1 rounded-lg text-xs font-semibold',
              filter === 'all' ? 'bg-emerald-600 text-white' : 'bg-(--bg-subtle) text-(--text-muted)'
            )}
          >
            Tümü ({receipts.length})
          </button>
          <button
            type="button"
            onClick={load}
            className="p-1.5 rounded-lg bg-(--bg-subtle) text-(--text-muted) hover:text-(--text-primary)"
            title="Yenile"
          >
            <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {visible.length === 0 ? (
        <p className="text-xs text-(--text-muted) py-4 text-center">
          Bu görünümde dekont bildirimi yok.
        </p>
      ) : (
        <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
          {visible.map((r) => (
            <div
              key={r.id}
              className="p-3.5 rounded-xl bg-(--bg-subtle) border border-(--border-default) space-y-2"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-black text-(--text-primary)">{r.senderName}</span>
                  <span className="text-[11px] font-mono text-(--text-muted)">{r.senderEmail}</span>
                  {r.phone && <span className="text-[11px] text-(--text-muted)">· {r.phone}</span>}
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-500/15 text-indigo-500 font-bold uppercase">
                    {r.plan} · {r.amountText}
                  </span>
                  <span
                    className={cn(
                      'text-[10px] px-2 py-0.5 rounded-full font-bold',
                      r.status === 'pending' && 'bg-amber-500/15 text-amber-500',
                      r.status === 'approved' && 'bg-emerald-500/15 text-emerald-500',
                      r.status === 'rejected' && 'bg-rose-500/15 text-rose-500'
                    )}
                  >
                    {r.status === 'pending' ? 'Bekliyor' : r.status === 'approved' ? 'Onaylandı' : 'Reddedildi'}
                  </span>
                </div>
                <span className="text-[10px] text-(--text-faint)">
                  {new Date(r.createdAt).toLocaleString('tr-TR', { dateStyle: 'short', timeStyle: 'short' })}
                </span>
              </div>

              <p className="text-xs text-(--text-secondary)">
                <strong>Öğrenci:</strong> {r.studentName} · <strong>Not:</strong> {r.receiptNote}
              </p>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                {r.receiptImageDataUrl && (
                  <button
                    type="button"
                    onClick={() => setPreviewImg(r.receiptImageDataUrl ?? null)}
                    className="px-2.5 py-1 rounded-lg bg-(--bg-surface) border border-(--border-default) text-[11px] font-semibold text-(--text-primary)"
                  >
                    Dekont Görselini Gör
                  </button>
                )}
                {r.status === 'pending' && (
                  <>
                    <button
                      type="button"
                      disabled={busyId === r.id}
                      onClick={() => handleApprove(r)}
                      className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold inline-flex items-center gap-1 disabled:opacity-50"
                    >
                      <CheckCircle2 size={12} />
                      {r.studentId ? 'Onayla & Lisans Ver' : 'Onayla'}
                    </button>
                    <button
                      type="button"
                      disabled={busyId === r.id}
                      onClick={() => handleReject(r)}
                      className="px-2.5 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-500 text-[11px] font-bold inline-flex items-center gap-1"
                    >
                      <XCircle size={12} />
                      Reddet
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => handleDelete(r.id)}
                  className="ml-auto px-2 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-400 text-[11px] font-bold inline-flex items-center gap-1"
                >
                  <Trash2 size={12} />
                  Sil
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {previewImg && (
        <div
          className="fixed inset-0 z-[1070] bg-black/80 flex items-center justify-center p-4"
          onClick={() => setPreviewImg(null)}
        >
          <img
            src={previewImg}
            alt="Dekont"
            className="max-w-full max-h-[85vh] rounded-2xl shadow-2xl border border-white/20"
          />
        </div>
      )}
    </div>
  )
}
