import { describe, it, expect, beforeEach } from 'vitest'
import {
  FREE_FEATURES,
  PRO_FEATURES,
  FULL_FEATURES,
  resolveEntitlement,
  type LicenseStatus,
} from '@engines/license/LicenseEngine'
import {
  cacheSubscriptionEntitlement,
  readCachedSubscriptionEntitlement,
} from '@platform/billing/BillingService'
import type { SubscriptionRecord } from '@platform/billing/types'

const FREE_STATUS: LicenseStatus = {
  valid: false,
  license: null,
  features: FREE_FEATURES,
}

function makeSub(overrides: Partial<SubscriptionRecord> = {}): SubscriptionRecord {
  return {
    id: 'sub-1',
    user_id: 'user-123',
    platform: 'google_play',
    product_id: 'lgsrota_pro',
    base_plan_id: 'monthly',
    edition: 'pro',
    status: 'active',
    current_period_end: new Date(Date.now() + 7 * 86_400_000).toISOString(),
    auto_renew: true,
    original_transaction_id: 'GPA.1234-5678',
    updated_at: new Date().toISOString(),
    ...overrides,
  }
}

describe('Entitlement resolution (resolveEntitlement)', () => {
  it('returns free features when no subscription and no web license', () => {
    const res = resolveEntitlement(null, FREE_STATUS)
    expect(res.valid).toBe(false)
    expect(res.features.maxDailyQuestions).toBe(20)
    expect(res.features.mockExam).toBe(false)
  })

  it('keeps a wider school license over a pro subscription, and the subscription when equal', () => {
    const school = (features: LicenseStatus['features']): LicenseStatus => ({ valid: true, license: null, features })
    expect(resolveEntitlement(makeSub({ edition: 'pro' }), school(FULL_FEATURES)).features).toEqual(FULL_FEATURES)
    expect(resolveEntitlement(makeSub({ edition: 'premium' }), school(PRO_FEATURES)).features).toEqual(FULL_FEATURES)
    expect(resolveEntitlement(makeSub({ status: 'expired' }), school(PRO_FEATURES)).features).toEqual(PRO_FEATURES)
  })

  it('grants PRO_FEATURES for active pro subscription', () => {
    const res = resolveEntitlement(makeSub({ edition: 'pro', status: 'active' }), FREE_STATUS)
    expect(res.valid).toBe(true)
    expect(res.source).toBe('subscription')
    expect(res.features).toEqual(PRO_FEATURES)
  })

  it('grants FULL_FEATURES for active premium subscription', () => {
    const res = resolveEntitlement(
      makeSub({ product_id: 'lgsrota_premium', edition: 'premium', status: 'active' }),
      FREE_STATUS
    )
    expect(res.valid).toBe(true)
    expect(res.features).toEqual(FULL_FEATURES)
  })

  it('keeps access during in_grace and attaches warning', () => {
    const res = resolveEntitlement(makeSub({ status: 'in_grace' }), FREE_STATUS)
    expect(res.valid).toBe(true)
    expect(res.inGracePeriod).toBe(true)
    expect(res.error).toBeTruthy()
  })

  it('drops to free tier for on_hold, paused, expired, refunded without 30-day grace', () => {
    for (const status of ['on_hold', 'paused', 'expired', 'refunded'] as const) {
      const res = resolveEntitlement(
        makeSub({ status, current_period_end: new Date(Date.now() - 86_400_000).toISOString() }),
        FREE_STATUS
      )
      expect(res.valid).toBe(false)
      expect(res.features).toEqual(FREE_FEATURES)
    }
  })

  it('keeps access for canceled subscription until current_period_end, then drops', () => {
    const activeCanceled = resolveEntitlement(
      makeSub({ status: 'canceled', current_period_end: new Date(Date.now() + 86_400_000).toISOString() }),
      FREE_STATUS
    )
    expect(activeCanceled.valid).toBe(true)

    const expiredCanceled = resolveEntitlement(
      makeSub({ status: 'canceled', current_period_end: new Date(Date.now() - 1000).toISOString() }),
      FREE_STATUS
    )
    expect(expiredCanceled.valid).toBe(false)
  })

  it('chooses higher edition when both web license and subscription exist', () => {
    const webPremium: LicenseStatus = {
      valid: true,
      license: null,
      features: FULL_FEATURES,
    }
    const res = resolveEntitlement(makeSub({ edition: 'pro', status: 'active' }), webPremium)
    expect(res.valid).toBe(true)
    expect(res.source).toBe('license')
    expect(res.features).toEqual(FULL_FEATURES)
  })
})

describe('Offline subscription cache', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('reads valid cached subscription within current_period_end + 3 days', () => {
    const sub = makeSub({
      current_period_end: new Date(Date.now() + 86_400_000).toISOString(),
    })
    cacheSubscriptionEntitlement(sub)
    const cached = readCachedSubscriptionEntitlement('user-123')
    expect(cached?.original_transaction_id).toBe('GPA.1234-5678')
  })

  it('rejects cached subscription past current_period_end + 3 days', () => {
    const sub = makeSub({
      current_period_end: new Date(Date.now() - 4 * 86_400_000).toISOString(),
    })
    cacheSubscriptionEntitlement(sub)
    expect(readCachedSubscriptionEntitlement('user-123')).toBeNull()
  })
})
