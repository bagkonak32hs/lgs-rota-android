import { registerPlugin } from '@capacitor/core'
import { supabase } from '@storage/supabase/client'
import { isNativeAndroid, openExternalUrl } from '@platform/index'
import {
  ANDROID_PACKAGE_NAME,
  BILLING_PRODUCTS,
  FREE_TRIAL_OFFER_ID,
  type BillingCycle,
  type BillingError,
  type BillingOfferOption,
  type SubscriptionEdition,
  type SubscriptionRecord,
} from './types'

interface NativePricingPhase {
  formattedPrice: string
  priceAmountMicros: number
  priceCurrencyCode: string
  billingPeriod: string
  recurrenceMode: number
}

interface NativeOffer {
  basePlanId: string
  offerId: string | null
  offerToken: string
  pricingPhases: NativePricingPhase[]
}

interface NativeProduct {
  productId: string
  title: string
  description: string
  offers: NativeOffer[]
}

interface NativePurchase {
  purchaseToken: string
  orderId: string
  purchaseState: number
  acknowledged: boolean
  autoRenewing: boolean
  purchaseTime: number
  productIds: string[]
}

interface PlayBillingPluginInterface {
  getOfferings(): Promise<{ products: NativeProduct[] }>
  purchase(opts: {
    productId: string
    basePlanId: string
    offerId?: string
    userId: string
    oldPurchaseToken?: string
  }): Promise<NativePurchase>
  restore(): Promise<{ purchases: NativePurchase[] }>
}

const PlayBilling = registerPlugin<PlayBillingPluginInterface>('PlayBilling')

const CACHE_KEY = 'lgsrota_sub_entitlement_v1'
const OFFLINE_GRACE_MS = 3 * 24 * 60 * 60 * 1000 // current_period_end + 3 days

interface CachedEntitlement {
  record: SubscriptionRecord
  cachedAt: number
  integrity: string
}

function computeCacheIntegrity(record: SubscriptionRecord, cachedAt: number): string {
  const raw = `${record.user_id}|${record.edition}|${record.status}|${record.current_period_end}|${cachedAt}`
  let hash = 2166136261
  for (let i = 0; i < raw.length; i++) {
    hash ^= raw.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return (hash >>> 0).toString(16)
}

export function cacheSubscriptionEntitlement(record: SubscriptionRecord | null): void {
  try {
    if (!record) {
      localStorage.removeItem(CACHE_KEY)
      return
    }
    const cachedAt = Date.now()
    const payload: CachedEntitlement = {
      record,
      cachedAt,
      integrity: computeCacheIntegrity(record, cachedAt),
    }
    localStorage.setItem(CACHE_KEY, JSON.stringify(payload))
  } catch {
    // ignore storage errors
  }
}

export function readCachedSubscriptionEntitlement(userId: string): SubscriptionRecord | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as CachedEntitlement
    if (!parsed?.record || parsed.record.user_id !== userId) return null
    if (computeCacheIntegrity(parsed.record, parsed.cachedAt) !== parsed.integrity) return null

    const periodEndMs = new Date(parsed.record.current_period_end).getTime()
    if (!Number.isFinite(periodEndMs)) return null
    if (Date.now() > periodEndMs + OFFLINE_GRACE_MS) return null

    return parsed.record
  } catch {
    return null
  }
}

function makeBillingError(code: BillingError['code'], message: string): BillingError {
  const err = new Error(message) as BillingError
  err.code = code
  return err
}

function mapNativeError(err: unknown): BillingError {
  const anyErr = err as { code?: string; message?: string }
  const code = anyErr?.code ?? ''
  if (code === 'USER_CANCELED') {
    return makeBillingError('USER_CANCELED', 'Satın alma işlemi iptal edildi.')
  }
  if (code === 'ITEM_ALREADY_OWNED') {
    return makeBillingError(
      'ITEM_ALREADY_OWNED',
      'Bu aboneliğe zaten sahipsiniz. "Satın Alımları Geri Yükle" ile hesabınıza bağlayabilirsiniz.'
    )
  }
  if (code === 'NETWORK_ERROR') {
    return makeBillingError('NETWORK_ERROR', 'İnternet bağlantısı yok. Lütfen bağlantınızı kontrol edip tekrar deneyin.')
  }
  if (code === 'BILLING_UNAVAILABLE') {
    return makeBillingError('BILLING_UNAVAILABLE', 'Google Play Faturalandırma şu anda kullanılamıyor.')
  }
  return makeBillingError('UNKNOWN', anyErr?.message ?? 'Satın alma sırasında bir hata oluştu.')
}

class BillingServiceImpl {
  async getOfferings(): Promise<BillingOfferOption[]> {
    if (!isNativeAndroid()) return []
    try {
      const { products } = await PlayBilling.getOfferings()
      const options: BillingOfferOption[] = []

      for (const product of products) {
        const edition: SubscriptionEdition =
          product.productId === BILLING_PRODUCTS.pro ? 'pro' : 'premium'

        // Group offers by basePlanId, preferring free-trial-7d if available
        const byBasePlan = new Map<string, NativeOffer>()
        for (const offer of product.offers) {
          const existing = byBasePlan.get(offer.basePlanId)
          if (!existing || offer.offerId === FREE_TRIAL_OFFER_ID) {
            byBasePlan.set(offer.basePlanId, offer)
          }
        }

        for (const [basePlanId, offer] of byBasePlan.entries()) {
          if (basePlanId !== 'monthly' && basePlanId !== 'yearly') continue
          const phases = offer.pricingPhases ?? []
          const paidPhase = phases.find((p) => p.priceAmountMicros > 0) ?? phases[phases.length - 1]
          const trialPhase = phases.find((p) => p.priceAmountMicros === 0)
          if (!paidPhase) continue

          options.push({
            productId: product.productId,
            edition,
            basePlanId: basePlanId as BillingCycle,
            offerId: offer.offerId ?? null,
            formattedPrice: paidPhase.formattedPrice,
            priceAmountMicros: paidPhase.priceAmountMicros,
            priceCurrencyCode: paidPhase.priceCurrencyCode,
            hasFreeTrial: Boolean(trialPhase),
            freeTrialPeriod: trialPhase?.billingPeriod,
          })
        }
      }
      return options
    } catch (err) {
      throw mapNativeError(err)
    }
  }

  async purchase(
    productId: string,
    basePlanId: BillingCycle,
    offerId?: string | null
  ): Promise<SubscriptionRecord> {
    if (!isNativeAndroid()) {
      throw makeBillingError('BILLING_UNAVAILABLE', 'Google Play satın alma yalnızca Android uygulamasında kullanılabilir.')
    }

    const { data: userData } = await supabase.auth.getUser()
    const userId = userData.user?.id
    if (!userId) {
      throw makeBillingError('UNAUTHENTICATED', 'Satın alma için önce hesabınıza giriş yapmalısınız.')
    }

    // Check existing active subscription for proration upgrade/downgrade
    const current = await this.getEntitlements().catch(() => null)
    const oldPurchaseToken =
      current && (current.status === 'active' || current.status === 'in_grace')
        ? current.purchase_token ?? undefined
        : undefined

    let purchase: NativePurchase
    try {
      purchase = await PlayBilling.purchase({
        productId,
        basePlanId,
        offerId: offerId ?? undefined,
        userId,
        oldPurchaseToken,
      })
    } catch (err) {
      throw mapNativeError(err)
    }

    // Purchase state 2 = PENDING (e.g. cash/slow payment)
    if (purchase.purchaseState === 2) {
      throw makeBillingError(
        'PENDING',
        'Ödemeniz onay bekliyor. Google Play ödemeyi onayladığında aboneliğiniz otomatik aktifleşecektir.'
      )
    }

    const { data, error } = await supabase.functions.invoke<{ subscription: SubscriptionRecord }>(
      'verify-purchase',
      {
        body: {
          purchaseToken: purchase.purchaseToken,
          productId,
          basePlanId,
        },
      }
    )

    if (error || !data?.subscription) {
      throw makeBillingError(
        'UNKNOWN',
        'Ödeme alındı ancak sunucu doğrulaması tamamlanamadı. Lütfen "Satın Alımları Geri Yükle" butonunu deneyin.'
      )
    }

    cacheSubscriptionEntitlement(data.subscription)
    return data.subscription
  }

  async restore(): Promise<SubscriptionRecord | null> {
    if (!isNativeAndroid()) return null

    const { data: userData } = await supabase.auth.getUser()
    if (!userData.user?.id) {
      throw makeBillingError('UNAUTHENTICATED', 'Geri yükleme için önce hesabınıza giriş yapın.')
    }

    let purchases: NativePurchase[] = []
    try {
      const res = await PlayBilling.restore()
      purchases = res.purchases ?? []
    } catch (err) {
      throw mapNativeError(err)
    }

    if (purchases.length === 0) return null

    let latest: SubscriptionRecord | null = null
    for (const p of purchases) {
      const productId = p.productIds?.[0]
      if (!productId || p.purchaseState === 2) continue
      const { data } = await supabase.functions.invoke<{ subscription: SubscriptionRecord }>(
        'verify-purchase',
        {
          body: {
            purchaseToken: p.purchaseToken,
            productId,
          },
        }
      )
      if (data?.subscription) {
        latest = data.subscription
      }
    }

    if (latest) {
      cacheSubscriptionEntitlement(latest)
    }
    return latest
  }

  async getEntitlements(): Promise<SubscriptionRecord | null> {
    const { data: userData } = await supabase.auth.getUser()
    const userId = userData.user?.id
    if (!userId) return null

    try {
      const { data, error } = await (supabase as any)
        .from('subscriptions')
        .select('*')
        .eq('user_id', userId)
        .eq('platform', 'google_play')
        .maybeSingle()

      if (error) throw error
      const record = (data as SubscriptionRecord | null) ?? null
      cacheSubscriptionEntitlement(record)
      return record
    } catch {
      return readCachedSubscriptionEntitlement(userId)
    }
  }

  async openManageSubscription(productId?: string): Promise<void> {
    const sku = productId ?? BILLING_PRODUCTS.pro
    const url = `https://play.google.com/store/account/subscriptions?sku=${encodeURIComponent(
      sku
    )}&package=${encodeURIComponent(ANDROID_PACKAGE_NAME)}`
    await openExternalUrl(url)
  }
}

export const billingService = new BillingServiceImpl()
