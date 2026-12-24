import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Shield, CheckCircle2, XCircle, Loader2, Key, Building2, Copy, CreditCard, Send, Upload, X, ArrowLeft, RefreshCw, ExternalLink, Crown } from 'lucide-react'
import { Card } from '@components/ui/Card'
import { licenseEngine, type LicenseStatus } from '@engines/license/LicenseEngine'
import {
  fetchBankAccountInfo,
  submitPaymentReceipt,
  type BankAccountInfo,
} from '@engines/license/PaymentReceiptService'
import { getSetting } from '@storage/supabase'
import { useStudentStore } from '@app/stores/studentStore'
import { cn } from '@utils/cn'
import { isNativeAndroid } from '@platform/index'
import { billingService } from '@platform/billing/BillingService'

export default function LicensePage() {
  const navigate = useNavigate()
  const profile = useStudentStore((s) => s.profile)
  const studentId = profile?.id
  const [status, setStatus] = useState<LicenseStatus | null>(null)
  const [keyInput, setKeyInput] = useState('')
  const [activating, setActivating] = useState(false)
  const [result, setResult] = useState<{ success: boolean; message: string } | null>(null)
  const [loading, setLoading] = useState(true)

  const [bankInfo, setBankInfo] = useState<BankAccountInfo | null>(null)
  const [modalPlan, setModalPlan] = useState<'pro' | 'premium' | null>(null)
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly')
  const [senderName, setSenderName] = useState('')
  const [senderEmail, setSenderEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [receiptNote, setReceiptNote] = useState('')
  const [receiptImg, setReceiptImg] = useState<string | undefined>(undefined)
  const [submittingReceipt, setSubmittingReceipt] = useState(false)
  const [receiptMsg, setReceiptMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [copiedIban, setCopiedIban] = useState(false)
  const [restoring, setRestoring] = useState(false)
  const nativeAndroid = isNativeAndroid()

  useEffect(() => {
    licenseEngine.getStatus(studentId).then((s) => {
      setStatus(s)
      setLoading(false)
    })
    if (!nativeAndroid) {
      fetchBankAccountInfo().then(setBankInfo).catch(() => {})
    }
  }, [studentId, nativeAndroid])

  useEffect(() => {
    if (profile?.name && !senderName) {
      setSenderName(profile.name)
    }
  }, [profile?.name, senderName])

  function handleReceiptImage(file?: File) {
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      const img = new Image()
      img.onload = () => {
        const maxW = 800
        const scale = img.width > maxW ? maxW / img.width : 1
        const canvas = document.createElement('canvas')
        canvas.width = Math.round(img.width * scale)
        canvas.height = Math.round(img.height * scale)
        const ctx = canvas.getContext('2d')
        if (ctx) {
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
          setReceiptImg(canvas.toDataURL('image/jpeg', 0.72))
        }
      }
      if (typeof reader.result === 'string') img.src = reader.result
    }
    reader.readAsDataURL(file)
  }

  async function handleSubmitReceipt(e: React.FormEvent) {
    e.preventDefault()
    if (!modalPlan) return
    if (!senderName.trim() || !senderEmail.trim()) {
      setReceiptMsg({ ok: false, text: 'Ad Soyad ve E-posta adresi zorunludur.' })
      return
    }
    const amountText =
      modalPlan === 'pro'
        ? billingCycle === 'yearly'
          ? '1.690 TL / Yıl'
          : '249 TL / Ay'
        : billingCycle === 'yearly'
          ? '2.390 TL / Yıl'
          : '349 TL / Ay'

    setSubmittingReceipt(true)
    setReceiptMsg(null)
    try {
      await submitPaymentReceipt({
        studentId,
        studentName: profile?.name ?? senderName.trim(),
        senderName: senderName.trim(),
        senderEmail: senderEmail.trim().toLowerCase(),
        phone: phone.trim() || undefined,
        plan: modalPlan,
        billingCycle,
        amountText,
        receiptNote: receiptNote.trim() || 'Havale / EFT ödemesi yapıldı',
        receiptImageDataUrl: receiptImg,
      })
      setReceiptMsg({
        ok: true,
        text: 'Dekontunuz yöneticiye iletildi! Onaylandığında lisansınız otomatik aktifleşecektir.',
      })
      setReceiptNote('')
      setReceiptImg(undefined)
    } catch (err) {
      setReceiptMsg({ ok: false, text: err instanceof Error ? err.message : 'Dekont gönderilemedi, lütfen tekrar deneyin.' })
    } finally {
      setSubmittingReceipt(false)
    }
  }

  async function handleActivate() {
    if (!keyInput.trim() || activating) return
    setActivating(true)
    setResult(null)
    const res = await licenseEngine.activateLicense(keyInput.trim(), studentId)
    setStatus(res)
    if (res.valid) {
      setResult({ success: true, message: 'Lisans başarıyla aktive edildi! Yönlendiriliyor...' })
      setKeyInput('')
      // Onboarding tamamlandıysa ana sayfaya, değilse onboarding'e git
      setTimeout(async () => {
        const done = await getSetting<boolean>('onboardingCompleted', false)
        navigate(done ? '/home' : '/onboarding', { replace: true })
      }, 1200)
    } else {
      setResult({ success: false, message: res.error ?? 'Aktivasyon başarısız' })
    }
    setActivating(false)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="animate-spin text-(--text-muted)" size={28} />
      </div>
    )
  }

  const isActive = status?.valid && status.license
  const activeEdition = isActive
    ? String(status.license?.edition ?? '').toLowerCase() === 'pro'
      ? 'pro'
      : 'premium'
    : null
  const expiresStr = status?.expiresAt?.toLocaleDateString('tr-TR', {
    day: 'numeric', month: 'long', year: 'numeric'
  })

  return (
    <div className="p-4 md:p-6 max-w-3xl mx-auto">
      <button
        type="button"
        onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/home'))}
        className="mb-4 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-default)] text-xs font-bold text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:border-indigo-400 transition-colors"
      >
        <ArrowLeft size={14} />
        Geri Dön
      </button>

      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex items-center gap-2 mb-1">
          <Shield size={22} className={isActive ? 'text-green-500' : 'text-(--text-faint)'} />
          <h1 className="text-2xl font-black text-(--text-primary)">Lisans</h1>
        </div>
        <p className="text-(--text-muted) text-sm">
          {isActive ? 'Lisanslı sürüm aktif' : 'Ücretsiz sürüm kullanılıyor'}
        </p>
      </motion.div>

      {/* Status card */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="mt-5">
        <Card variant={isActive ? 'gradient' : 'bordered'}>
          <div className="flex items-center gap-4">
            <div className={cn(
              'w-14 h-14 rounded-2xl flex items-center justify-center text-3xl shrink-0',
              isActive ? 'bg-green-100' : 'bg-(--bg-subtle)'
            )}>
              {isActive ? '🏆' : '🔓'}
            </div>
            <div className="flex-1">
              <p className="font-black text-(--text-primary)">
                {isActive ? `${(status.license?.edition ?? 'Premium').toUpperCase()} Lisans` : 'Ücretsiz Plan'}
              </p>
              {isActive ? (
                <>
                  <p className="text-sm text-(--text-muted) mt-0.5">
                    {status.license!.customerName ?? 'Anonim'}
                  </p>
                  <p className="text-xs text-green-600 font-semibold mt-0.5">
                    {expiresStr}'e kadar geçerli
                  </p>
                </>
              ) : (
                <p className="text-sm text-(--text-muted) mt-0.5">
                  Günlük {status?.features.maxDailyQuestions} soru · Temel özellikler
                </p>
              )}
              {status?.gracePeriodDaysLeft && (
                <p className="text-xs text-amber-600 font-semibold mt-1">
                  ⚠️ {status.gracePeriodDaysLeft} günlük yetkisiz kullanım süresi kaldı
                </p>
              )}
            </div>
          </div>
        </Card>
      </motion.div>

      {/* Features grid */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="mt-5">
        <p className="text-xs font-bold text-(--text-muted) uppercase tracking-widest mb-3">Özellikler</p>
        <div className="grid grid-cols-2 gap-2">
          {FEATURE_LIST.map(({ key, label }) => {
            const enabled = status?.features[key as keyof typeof status.features]
            return (
              <div key={key} className={cn(
                'flex items-center gap-2 p-3 rounded-xl border',
                enabled ? 'border-green-200 bg-green-50' : 'border-(--border-subtle) bg-(--bg-subtle) opacity-60'
              )}>
                {enabled
                  ? <CheckCircle2 size={14} className="text-green-500 shrink-0" />
                  : <XCircle size={14} className="text-(--text-faint) shrink-0" />
                }
                <span className={cn('text-xs font-semibold', enabled ? 'text-green-800' : 'text-(--text-faint)')}>
                  {label}
                </span>
              </div>
            )
          })}
        </div>
      </motion.div>

      {/* Activation form (Web only) */}
      {!nativeAndroid && !isActive && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="mt-6">
          <p className="text-xs font-bold text-(--text-muted) uppercase tracking-widest mb-3">
            Lisans Aktive Et
          </p>
          <div className="flex gap-2">
            <div className="flex-1 relative">
              <Key size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-(--text-faint)" />
              <input
                type="text"
                value={keyInput}
                onChange={(e) => setKeyInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleActivate()}
                placeholder="Lisans anahtarını yapıştır..."
                className="w-full pl-9 pr-3 py-2.5 rounded-xl border-2 border-(--border-default) bg-(--bg-surface) text-sm text-(--text-primary) focus:outline-none focus:border-(--color-primary-400) font-mono"
              />
            </div>
            <button
              onClick={handleActivate}
              disabled={!keyInput.trim() || activating}
              className="px-4 py-2.5 rounded-xl bg-(--color-primary-600) text-white font-bold text-sm hover:bg-(--color-primary-700) disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
            >
              {activating ? <Loader2 size={14} className="animate-spin" /> : 'Aktive Et'}
            </button>
          </div>
        </motion.div>
      )}

      {/* Result feedback */}
      <AnimatePresence>
        {result && (
          <motion.div
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className={cn(
              'mt-3 p-3 rounded-xl text-sm font-semibold flex items-center gap-2',
              result.success ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'
            )}
          >
            {result.success
              ? <CheckCircle2 size={16} />
              : <XCircle size={16} />
            }
            {result.message}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Android Subscription Controls (Play Policy Compliant) */}
      {nativeAndroid && (
        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => navigate('/subscribe')}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition-colors"
          >
            <Crown size={14} />
            {isActive ? 'Planı Yükselt / Değiştir' : "Premium'a Geç"}
          </button>
          <button
            type="button"
            onClick={() => billingService.openManageSubscription(status?.productId)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] text-xs font-bold text-[var(--text-secondary)]"
          >
            <ExternalLink size={14} />
            Aboneliği Yönet
          </button>
          <button
            type="button"
            disabled={restoring}
            onClick={async () => {
              setRestoring(true)
              setResult(null)
              try {
                const sub = await billingService.restore()
                const updated = await licenseEngine.getStatus(studentId)
                setStatus(updated)
                setResult({
                  success: Boolean(sub),
                  message: sub
                    ? 'Aboneliğiniz başarıyla geri yüklendi!'
                    : 'Bu Google Play hesabında aktif abonelik bulunamadı.',
                })
              } catch (err: any) {
                setResult({ success: false, message: err?.message ?? 'Geri yükleme başarısız.' })
              } finally {
                setRestoring(false)
              }
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] text-xs font-bold text-[var(--text-secondary)]"
          >
            {restoring ? <Loader2 size={14} className="animate-spin" /> : <RefreshCw size={14} />}
            Satın Alımları Geri Yükle
          </button>
        </div>
      )}

      {/* Şeffaf Planlar — 2026/2027 (Web only — Play Policy hides external IBAN/bank transfer on Android) */}
      {!nativeAndroid && (
      <div className="mt-8">
        <h2 className="text-sm font-black text-[var(--text-primary)] mb-1">
          Paketler &amp; Fiyatlandırma (2026 / 2027)
        </h2>
        <p className="text-xs text-[var(--text-muted)] mb-4">
          Ücretli paketlere tıklayarak banka/havale bilgilerini görebilir, ödemeniz sonrası dekontunuzu doğrudan yöneticiye iletebilirsiniz.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {[
            {
              id: 'free' as const,
              name: 'Ücretsiz',
              price: '0 TL',
              period: 'Süresiz Başlangıç',
              badge: null,
              clickable: false,
              items: [
                'Günlük 20 soru limiti',
                'Temel konu testleri',
                'Günlük görevler & Yanlış defteri',
                'Temel ilerleme istatistikleri',
              ],
            },
            {
              id: 'pro' as const,
              name: 'PRO',
              price: '249 TL',
              period: '/ ay · veya 1.690 TL/yıl',
              badge: 'En Popüler',
              clickable: true,
              items: [
                'Sınırsız soru & Tam LGS Denemeleri',
                'Çıkmış LGS Soruları Arşivi',
                'Pazar 09:30 Canlı LGS Provası',
                'İnteraktif Mat & Fen Laboratuvarı',
                'Paragraf Hız Okuma & Çalışma Planı',
              ],
            },
            {
              id: 'premium' as const,
              name: 'PREMIUM',
              price: '349 TL',
              period: '/ ay · veya 2.390 TL/yıl',
              badge: 'Tam Koçluk',
              clickable: true,
              items: [
                'Tüm PRO özellikler dahil',
                'AI Koç (Sokratik ipucu & analiz)',
                'Veli Takip Paneli & Haftalık Özet',
                'TV Modu & Çoklu Öğrenci Profili',
                'Öncelikli Destek',
              ],
            },
          ].map((plan) => {
            const isPurchased = activeEdition === plan.id
            const canClick = plan.clickable && !isPurchased
            return (
            <div
              key={plan.name}
              onClick={() => {
                if (canClick && (plan.id === 'pro' || plan.id === 'premium')) {
                  setReceiptMsg(null)
                  setModalPlan(plan.id)
                }
              }}
              className={cn(
                'p-4 rounded-2xl border bg-[var(--bg-surface)] flex flex-col justify-between transition-all',
                isPurchased
                  ? 'border-emerald-500 ring-2 ring-emerald-500/40 bg-emerald-500/[0.04]'
                  : canClick
                    ? 'cursor-pointer hover:border-indigo-500 hover:shadow-md border-[var(--border-default)]'
                    : 'border-[var(--border-default)] opacity-90',
                !isPurchased && plan.id === 'pro' && 'ring-1 ring-indigo-500/30'
              )}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-black text-[var(--color-primary-400)] uppercase">
                    {plan.name}
                  </p>
                  {isPurchased ? (
                    <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-600 dark:text-emerald-400">
                      ✓ Satın Alındı
                    </span>
                  ) : plan.badge ? (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-500/15 text-indigo-500">
                      {plan.badge}
                    </span>
                  ) : null}
                </div>
                <p className="text-xl font-black text-[var(--text-primary)] mt-1">{plan.price}</p>
                <p className="text-[11px] text-[var(--text-faint)] mb-3">{plan.period}</p>
                <ul className="space-y-1 text-xs text-[var(--text-secondary)]">
                  {plan.items.map((it) => (
                    <li key={it}>• {it}</li>
                  ))}
                </ul>
              </div>
              {plan.clickable && (
                isPurchased ? (
                  <div className="mt-4 w-full py-2 rounded-xl bg-emerald-600/15 border border-emerald-500/40 text-emerald-600 dark:text-emerald-400 text-xs font-black inline-flex items-center justify-center gap-1.5">
                    <CheckCircle2 size={14} />
                    Satın Alındı · Aktif
                  </div>
                ) : (
                  <button
                    type="button"
                    className="mt-4 w-full py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <CreditCard size={13} />
                    Satın Al / Dekont Gönder
                  </button>
                )
              )}
            </div>
            )
          })}
        </div>

        <div className="mt-3 p-3 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-default)] flex items-center gap-2 text-xs text-[var(--text-muted)]">
          <Building2 size={15} className="text-purple-500 shrink-0" />
          <span>
            <strong>Kurum / Okul / Dershane:</strong> Sınıf ve okul bazlı toplu lisanslar için{' '}
            <strong className="text-[var(--text-primary)]">destek@lgsrota.com.tr</strong> üzerinden iletişime geçebilirsiniz.
          </span>
        </div>
      </div>
      )}

      {/* Ödeme & Dekont Gönder Modalı */}
      {modalPlan && (
        <div
          className="fixed inset-0 z-[1060] bg-black/65 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setModalPlan(null)}
        >
          <div
            className="w-full max-w-lg rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-default)] p-5 shadow-2xl max-h-[90vh] overflow-y-auto space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-black text-[var(--text-primary)]">
                  {modalPlan.toUpperCase()} Paket — Havale / EFT &amp; Dekont
                </h3>
                <p className="text-xs text-[var(--text-muted)]">
                  Ödemeyi yaptıktan sonra aşağıdaki formdan dekontunuzu iletin.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalPlan(null)}
                className="w-8 h-8 rounded-xl flex items-center justify-center hover:bg-[var(--bg-subtle)]"
              >
                <X size={16} />
              </button>
            </div>

            {/* Dönem Seçici */}
            <div className="grid grid-cols-2 gap-2">
              {([
                {
                  id: 'monthly' as const,
                  label: 'Aylık',
                  price: modalPlan === 'pro' ? '249 TL / ay' : '349 TL / ay',
                },
                {
                  id: 'yearly' as const,
                  label: 'Yıllık (Avantajlı)',
                  price: modalPlan === 'pro' ? '1.690 TL / yıl' : '2.390 TL / yıl',
                },
              ]).map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setBillingCycle(c.id)}
                  className={cn(
                    'p-2.5 rounded-xl border text-left transition-all',
                    billingCycle === c.id
                      ? 'border-indigo-500 bg-indigo-500/12'
                      : 'border-[var(--border-default)] bg-[var(--bg-subtle)]'
                  )}
                >
                  <p className="text-[11px] font-bold text-[var(--text-muted)]">{c.label}</p>
                  <p className="text-sm font-black text-[var(--text-primary)]">{c.price}</p>
                </button>
              ))}
            </div>

            {/* Banka Hesap Bilgileri */}
            <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/[0.06] p-3.5 space-y-1.5">
              <p className="text-xs font-black text-emerald-600 dark:text-emerald-400">
                Banka / Havale Hesap Bilgileri
              </p>
              {bankInfo ? (
                <>
                  <p className="text-xs text-[var(--text-primary)]">
                    <strong>Banka:</strong> {bankInfo.bankName}
                  </p>
                  <p className="text-xs text-[var(--text-primary)]">
                    <strong>Alıcı:</strong> {bankInfo.accountHolder}
                  </p>
                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    <span className="text-xs font-mono font-bold text-[var(--text-primary)] break-all">
                      {bankInfo.iban}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(bankInfo.iban)
                        setCopiedIban(true)
                        setTimeout(() => setCopiedIban(false), 1800)
                      }}
                      className="shrink-0 px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-bold inline-flex items-center gap-1"
                    >
                      <Copy size={11} />
                      {copiedIban ? 'Kopyalandı' : 'IBAN Kopyala'}
                    </button>
                  </div>
                  {bankInfo.note && (
                    <p className="text-[11px] text-[var(--text-muted)] pt-1">{bankInfo.note}</p>
                  )}
                </>
              ) : (
                <p className="text-xs text-[var(--text-muted)]">
                  Banka hesap bilgileri henüz yönetici tarafından girilmemiş. Destek üzerinden bilgi alabilirsiniz.
                </p>
              )}
            </div>

            {/* Dekont Gönder Formu */}
            <form onSubmit={handleSubmitReceipt} className="space-y-2.5">
              <p className="text-xs font-black text-[var(--text-primary)]">Dekont Gönder</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  value={senderName}
                  onChange={(e) => setSenderName(e.target.value)}
                  placeholder="Gönderen Ad Soyad *"
                  className="px-3 py-2 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-default)] text-xs text-[var(--text-primary)] outline-none focus:border-indigo-400"
                />
                <input
                  type="email"
                  value={senderEmail}
                  onChange={(e) => setSenderEmail(e.target.value)}
                  placeholder="E-posta adresiniz *"
                  className="px-3 py-2 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-default)] text-xs text-[var(--text-primary)] outline-none focus:border-indigo-400"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Telefon (opsiyonel)"
                  className="px-3 py-2 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-default)] text-xs text-[var(--text-primary)] outline-none focus:border-indigo-400"
                />
                <label className="px-3 py-2 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-default)] text-xs text-[var(--text-muted)] flex items-center gap-1.5 cursor-pointer hover:border-indigo-400">
                  <Upload size={13} />
                  <span className="truncate">
                    {receiptImg ? 'Dekont görseli eklendi ✓' : 'Dekont görseli ekle (opsiyonel)'}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleReceiptImage(e.target.files?.[0])}
                  />
                </label>
              </div>
              <textarea
                rows={2}
                value={receiptNote}
                onChange={(e) => setReceiptNote(e.target.value)}
                placeholder="Dekont işlem no / gönderim saati / açıklama..."
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-default)] text-xs text-[var(--text-primary)] outline-none focus:border-indigo-400"
              />

              {receiptMsg && (
                <p className={cn('text-xs font-semibold', receiptMsg.ok ? 'text-emerald-600' : 'text-rose-500')}>
                  {receiptMsg.text}
                </p>
              )}

              <button
                type="submit"
                disabled={submittingReceipt}
                className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
              >
                <Send size={13} />
                {submittingReceipt ? 'Gönderiliyor...' : 'Dekontu Yöneticiye Gönder'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Lisans kaldırma sadece Admin Panel → Lisans sekmesinden yapılabilir */}
    </div>
  )
}

const FEATURE_LIST = [
  { key: 'quiz', label: 'Alıştırma' },
  { key: 'mockExam', label: 'Deneme Sınavı' },
  { key: 'lgsArchive', label: 'LGS Arşivi' },
  { key: 'statistics', label: 'İstatistikler' },
  { key: 'tvMode', label: 'TV Modu' },
  { key: 'parentDashboard', label: 'Veli Paneli' },
  { key: 'multiProfile', label: 'Çoklu Profil' },
  { key: 'contentImport', label: 'İçerik Yükleme' },
  { key: 'advancedAnalytics', label: 'Gelişmiş Analiz' },
  { key: 'cloudSync', label: 'Bulut Senkron' },
]
