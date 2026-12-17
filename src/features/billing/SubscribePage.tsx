import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  ArrowLeft,
  CheckCircle2,
  Crown,
  ExternalLink,
  Loader2,
  RefreshCw,
  Shield,
  Sparkles,
  AlertTriangle,
} from 'lucide-react'
import { Card } from '@components/ui/Card'
import { cn } from '@utils/cn'
import { PRO_FEATURES, FULL_FEATURES, FREE_FEATURES } from '@engines/license/LicenseEngine'
import { useLicense } from '@hooks/useLicense'
import { billingService } from '@platform/billing/BillingService'
import {
  BILLING_PRODUCTS,
  type BillingCycle,
  type BillingOfferOption,
  type SubscriptionEdition,
} from '@platform/billing/types'
import { isNativeAndroid } from '@platform/index'
import type { FeatureSet } from '@core/types'

const COMPARISON_ROWS: Array<{ key: keyof FeatureSet; label: string }> = [
  { key: 'curriculumAccess', label: 'Tüm Dersler & Konu Anlatımları' },
  { key: 'mockExam', label: 'Tam LGS Denemeleri & Canlı Prova' },
  { key: 'lgsArchive', label: 'Çıkmış LGS Soruları Arşivi' },
  { key: 'advancedAnalytics', label: 'Gelişmiş Analiz & Raporlar' },
  { key: 'contentImport', label: 'Özel İçerik / PDF Yükleme' },
  { key: 'aiAnalysis', label: 'AI Koç (Sokratik İpucu & Analiz)' },
  { key: 'parentDashboard', label: 'Veli Takip Paneli & Haftalık Özet' },
  { key: 'multiProfile', label: 'Çoklu Öğrenci Profili' },
  { key: 'tvMode', label: 'TV Modu' },
]

export default function SubscribePage() {
  const navigate = useNavigate()
  const licenseStatus = useLicense()
  const [cycle, setCycle] = useState<BillingCycle>('yearly')
  const [offers, setOffers] = useState<BillingOfferOption[]>([])
  const [loadingOffers, setLoadingOffers] = useState(true)
  const [buyingEdition, setBuyingEdition] = useState<SubscriptionEdition | null>(null)
  const [restoring, setRestoring] = useState(false)
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err' | 'info'; text: string } | null>(null)

  useEffect(() => {
    if (!isNativeAndroid()) {
      navigate('/license', { replace: true })
      return
    }
    let cancelled = false
    setLoadingOffers(true)
    billingService
      .getOfferings()
      .then((list) => {
        if (!cancelled) setOffers(list)
      })
      .catch((err) => {
        if (!cancelled) {
          setFeedback({
            type: 'err',
            text: err?.message ?? 'Google Play paket bilgileri yüklenemedi. İnternet bağlantınızı kontrol edin.',
          })
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingOffers(false)
      })
    return () => {
      cancelled = true
    }
  }, [navigate])

  const proOffer = useMemo(
    () => offers.find((o) => o.edition === 'pro' && o.basePlanId === cycle),
    [offers, cycle]
  )
  const premiumOffer = useMemo(
    () => offers.find((o) => o.edition === 'premium' && o.basePlanId === cycle),
    [offers, cycle]
  )

  const currentEdition: SubscriptionEdition | null =
    licenseStatus.valid && licenseStatus.source === 'subscription'
      ? licenseStatus.features.aiAnalysis
        ? 'premium'
        : 'pro'
      : null

  async function handlePurchase(edition: SubscriptionEdition) {
    const productId = BILLING_PRODUCTS[edition]
    const offer = edition === 'pro' ? proOffer : premiumOffer
    setBuyingEdition(edition)
    setFeedback(null)
    try {
      await billingService.purchase(productId, cycle, offer?.offerId ?? null)
      setFeedback({
        type: 'ok',
        text: `${edition === 'premium' ? 'Premium' : 'Pro'} aboneliğiniz başarıyla aktifleştirildi!`,
      })
      setTimeout(() => navigate('/home', { replace: true }), 1200)
    } catch (err: any) {
      if (err?.code === 'USER_CANCELED') {
        setFeedback({ type: 'info', text: 'Satın alma işlemi iptal edildi.' })
      } else if (err?.code === 'PENDING') {
        setFeedback({ type: 'info', text: err.message })
      } else {
        setFeedback({ type: 'err', text: err?.message ?? 'Satın alma tamamlanamadı.' })
      }
    } finally {
      setBuyingEdition(null)
    }
  }

  async function handleRestore() {
    setRestoring(true)
    setFeedback(null)
    try {
      const sub = await billingService.restore()
      if (sub) {
        setFeedback({
          type: 'ok',
          text: `${sub.edition === 'premium' ? 'Premium' : 'Pro'} aboneliğiniz geri yüklendi!`,
        })
      } else {
        setFeedback({ type: 'info', text: 'Bu Google Play hesabında aktif abonelik bulunamadı.' })
      }
    } catch (err: any) {
      setFeedback({ type: 'err', text: err?.message ?? 'Abonelikler geri yüklenemedi.' })
    } finally {
      setRestoring(false)
    }
  }

  return (
    <div className="p-4 md:p-6 max-w-3xl mx-auto pb-24">
      <button
        type="button"
        onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/home'))}
        className="mb-4 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-default)] text-xs font-bold text-[var(--text-muted)] hover:text-[var(--text-primary)]"
      >
        <ArrowLeft size={14} />
        Geri Dön
      </button>

      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex items-center gap-2 mb-1">
          <Crown size={22} className="text-amber-500" />
          <h1 className="text-2xl font-black text-[var(--text-primary)]">LGS Rota Premium</h1>
        </div>
        <p className="text-sm text-[var(--text-muted)]">
          Tüm LGS denemeleri, çıkmış sorular, yapay zekâ koçu ve veli paneli ile hedef lisene hazırlan.
        </p>
      </motion.div>

      {licenseStatus.inGracePeriod && (
        <div className="mt-4 p-3.5 rounded-2xl border border-amber-500/40 bg-amber-500/10 flex items-start gap-2.5 text-xs text-amber-700 dark:text-amber-300">
          <AlertTriangle size={16} className="shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">Ödeme Sorunu</p>
            <p className="mt-0.5">{licenseStatus.error}</p>
          </div>
        </div>
      )}

      {/* Monthly / Yearly Toggle */}
      <div className="mt-5 flex items-center justify-center">
        <div className="inline-flex p-1 rounded-2xl bg-[var(--bg-subtle)] border border-[var(--border-default)]">
          <button
            type="button"
            onClick={() => setCycle('monthly')}
            className={cn(
              'px-4 py-2 rounded-xl text-xs font-bold transition-all',
              cycle === 'monthly'
                ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                : 'text-[var(--text-muted)]'
            )}
          >
            Aylık Plan
          </button>
          <button
            type="button"
            onClick={() => setCycle('yearly')}
            className={cn(
              'px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5',
              cycle === 'yearly'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-[var(--text-muted)]'
            )}
          >
            Yıllık Plan
            <span className="px-1.5 py-0.5 rounded-full bg-emerald-500 text-white text-[10px] font-black">
              Tasarruflu
            </span>
          </button>
        </div>
      </div>

      {/* Plan Cards */}
      <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
        {([
          {
            edition: 'pro' as const,
            title: 'PRO',
            subtitle: 'Sınırsız soru, deneme ve çıkmış LGS arşivi',
            offer: proOffer,
            features: PRO_FEATURES,
            accent: 'border-indigo-500/40',
          },
          {
            edition: 'premium' as const,
            title: 'PREMIUM',
            subtitle: 'AI Koç, Veli Paneli ve Çoklu Profil dahil her şey',
            offer: premiumOffer,
            features: FULL_FEATURES,
            accent: 'border-amber-500/50 ring-1 ring-amber-500/30',
          },
        ]).map((plan) => {
          const isCurrent = currentEdition === plan.edition && licenseStatus.basePlanId === cycle
          return (
            <Card key={plan.edition} variant="bordered" className={cn('p-5 flex flex-col justify-between', plan.accent)}>
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black uppercase tracking-wider text-indigo-500">
                    {plan.title}
                  </span>
                  {plan.offer?.hasFreeTrial && !isCurrent && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-[10px] font-bold">
                      <Sparkles size={10} /> 7 Gün Ücretsiz Dene
                    </span>
                  )}
                </div>
                <p className="text-xs text-[var(--text-muted)] mt-1">{plan.subtitle}</p>

                <div className="mt-4 mb-4">
                  {loadingOffers ? (
                    <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
                      <Loader2 size={14} className="animate-spin" /> Fiyat yükleniyor...
                    </div>
                  ) : (
                    <div className="flex items-baseline gap-1">
                      <span className="text-2xl font-black text-[var(--text-primary)]">
                        {plan.offer?.formattedPrice ?? '—'}
                      </span>
                      <span className="text-xs text-[var(--text-muted)]">
                        / {cycle === 'yearly' ? 'yıl' : 'ay'}
                      </span>
                    </div>
                  )}
                </div>

                <ul className="space-y-2 text-xs">
                  <li className="flex items-center gap-2 text-[var(--text-secondary)]">
                    <CheckCircle2 size={14} className="text-emerald-500 shrink-0" />
                    <span>Günlük {plan.features.maxDailyQuestions >= 999 ? 'Sınırsız' : plan.features.maxDailyQuestions} soru</span>
                  </li>
                  {COMPARISON_ROWS.filter((r) => Boolean(plan.features[r.key])).map((r) => (
                    <li key={r.key} className="flex items-center gap-2 text-[var(--text-secondary)]">
                      <CheckCircle2 size={14} className="text-emerald-500 shrink-0" />
                      <span>{r.label}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                disabled={isCurrent || loadingOffers || buyingEdition !== null || !plan.offer}
                onClick={() => handlePurchase(plan.edition)}
                className={cn(
                  'mt-5 w-full py-3 rounded-xl font-bold text-sm transition-colors flex items-center justify-center gap-2',
                  isCurrent
                    ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 cursor-default'
                    : 'bg-indigo-600 hover:bg-indigo-500 text-white disabled:opacity-50'
                )}
              >
                {buyingEdition === plan.edition ? (
                  <>
                    <Loader2 size={15} className="animate-spin" /> İşleniyor...
                  </>
                ) : isCurrent ? (
                  'Mevcut Planınız'
                ) : plan.offer?.hasFreeTrial ? (
                  '7 Gün Ücretsiz Başlat'
                ) : (
                  `${plan.title} Planına Geç`
                )}
              </button>
            </Card>
          )
        })}
      </div>

      {feedback && (
        <div
          className={cn(
            'mt-4 p-3.5 rounded-xl text-xs font-semibold',
            feedback.type === 'ok'
              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
              : feedback.type === 'info'
                ? 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300'
                : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
          )}
        >
          {feedback.text}
        </div>
      )}

      {/* Comparison Table (Free vs Pro vs Premium) */}
      <div className="mt-8">
        <h2 className="text-xs font-black uppercase tracking-widest text-[var(--text-muted)] mb-3">
          Plan Karşılaştırması
        </h2>
        <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] overflow-hidden text-xs">
          <div className="grid grid-cols-4 gap-2 px-4 py-2.5 bg-[var(--bg-subtle)] font-bold text-[var(--text-muted)]">
            <span>Özellik</span>
            <span className="text-center">Ücretsiz</span>
            <span className="text-center text-indigo-500">Pro</span>
            <span className="text-center text-amber-500">Premium</span>
          </div>
          <div className="grid grid-cols-4 gap-2 px-4 py-2.5 border-t border-[var(--border-subtle)]">
            <span className="text-[var(--text-secondary)]">Günlük Soru</span>
            <span className="text-center font-bold">{FREE_FEATURES.maxDailyQuestions}</span>
            <span className="text-center font-bold">Sınırsız</span>
            <span className="text-center font-bold">Sınırsız</span>
          </div>
          {COMPARISON_ROWS.map((row) => (
            <div
              key={row.key}
              className="grid grid-cols-4 gap-2 px-4 py-2.5 border-t border-[var(--border-subtle)] items-center"
            >
              <span className="text-[var(--text-secondary)]">{row.label}</span>
              <span className="text-center">{FREE_FEATURES[row.key] ? '✓' : '—'}</span>
              <span className="text-center">{PRO_FEATURES[row.key] ? '✓' : '—'}</span>
              <span className="text-center">{FULL_FEATURES[row.key] ? '✓' : '—'}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Restore & Manage */}
      <div className="mt-6 flex flex-wrap gap-3 justify-center">
        <button
          type="button"
          onClick={handleRestore}
          disabled={restoring}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] text-xs font-bold text-[var(--text-secondary)] hover:border-indigo-400"
        >
          {restoring ? <Loader2 size={13} className="animate-spin" /> : <RefreshCw size={13} />}
          Satın Alımları Geri Yükle
        </button>
        <button
          type="button"
          onClick={() => billingService.openManageSubscription(licenseStatus.productId)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] text-xs font-bold text-[var(--text-secondary)] hover:border-indigo-400"
        >
          <ExternalLink size={13} />
          Aboneliği Yönet (Google Play)
        </button>
      </div>

      {/* Play Policy Disclosure */}
      <div className="mt-6 p-4 rounded-2xl bg-[var(--bg-subtle)] border border-[var(--border-subtle)] text-[11px] text-[var(--text-muted)] space-y-2 leading-relaxed">
        <div className="flex items-center gap-1.5 font-bold text-[var(--text-secondary)]">
          <Shield size={13} />
          Abonelik ve Otomatik Yenileme Bilgisi
        </div>
        <p>
          Ödeme, satın alma onayında Google Play hesabınızdan tahsil edilir. Aboneliğiniz, mevcut dönemin
          bitiminden en az 24 saat önce iptal edilmediği sürece seçilen dönem (aylık veya yıllık) sonunda
          otomatik olarak yenilenir. Aboneliğinizi dilediğiniz zaman Google Play Store &gt; Ödemeler ve
          abonelikler bölümünden yönetebilir veya iptal edebilirsiniz.
        </p>
        <div className="flex gap-4 pt-1 font-semibold">
          <button type="button" onClick={() => navigate('/privacy')} className="underline text-indigo-500">
            Gizlilik Politikası
          </button>
          <button type="button" onClick={() => navigate('/about')} className="underline text-indigo-500">
            Kullanım Şartları
          </button>
        </div>
      </div>
    </div>
  )
}
