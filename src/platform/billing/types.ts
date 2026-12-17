export const BILLING_PRODUCTS = {
  pro: 'lgsrota_pro',
  premium: 'lgsrota_premium',
} as const

export const BILLING_BASE_PLANS = {
  monthly: 'monthly',
  yearly: 'yearly',
} as const

export const FREE_TRIAL_OFFER_ID = 'free-trial-7d'
export const ANDROID_PACKAGE_NAME = 'com.lgsrota.app'

export type SubscriptionEdition = 'pro' | 'premium'
export type BillingCycle = 'monthly' | 'yearly'
export type SubscriptionStatus =
  | 'active'
  | 'in_grace'
  | 'on_hold'
  | 'paused'
  | 'canceled'
  | 'expired'
  | 'refunded'

export interface SubscriptionRecord {
  id: string
  user_id: string
  platform: 'google_play'
  product_id: string
  base_plan_id: string
  edition: SubscriptionEdition
  status: SubscriptionStatus
  current_period_end: string
  auto_renew: boolean
  original_transaction_id: string
  purchase_token?: string | null
  updated_at: string
}

export interface BillingOfferOption {
  productId: string
  edition: SubscriptionEdition
  basePlanId: BillingCycle
  offerId: string | null
  formattedPrice: string
  priceAmountMicros: number
  priceCurrencyCode: string
  hasFreeTrial: boolean
  freeTrialPeriod?: string
}

export interface BillingError extends Error {
  code:
    | 'USER_CANCELED'
    | 'ITEM_ALREADY_OWNED'
    | 'PENDING'
    | 'NETWORK_ERROR'
    | 'BILLING_UNAVAILABLE'
    | 'UNAUTHENTICATED'
    | 'UNKNOWN'
}
