import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import {
  acknowledgeSubscription,
  fetchSubscriptionV2,
  getGoogleAccessToken,
  mapGoogleState,
  mapProductToEdition,
} from '../_shared/googlePlay.ts'

const PACKAGE_NAME = Deno.env.get('ANDROID_PACKAGE_NAME') ?? 'com.lgsrota.app'

interface RTDNPayload {
  packageName?: string
  subscriptionNotification?: {
    notificationType: number
    purchaseToken: string
    subscriptionId?: string
  }
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') {
    return new Response('Method Not Allowed', { status: 405 })
  }

  try {
    // Verify Pub/Sub push token
    const expectedSecret = Deno.env.get('RTDN_WEBHOOK_SECRET')
    if (!expectedSecret) {
      return new Response('RTDN_WEBHOOK_SECRET is not configured', { status: 503 })
    }
    const auth = req.headers.get('Authorization')
    const urlToken = new URL(req.url).searchParams.get('token')
    if (auth !== `Bearer ${expectedSecret}` && urlToken !== expectedSecret) {
      return new Response('Unauthorized', { status: 401 })
    }

    const envelope = (await req.json()) as { message?: { data?: string } }
    if (!envelope.message?.data) {
      return new Response('OK', { status: 200 })
    }

    const decoded = JSON.parse(atob(envelope.message.data)) as RTDNPayload
    const subNotif = decoded.subscriptionNotification
    if (!subNotif?.purchaseToken) {
      return new Response('OK', { status: 200 })
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseService = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const saRaw = Deno.env.get('GOOGLE_PLAY_SERVICE_ACCOUNT_JSON')!

    const sa = JSON.parse(saRaw)
    const accessToken = await getGoogleAccessToken(sa)
    const sub = await fetchSubscriptionV2(
      decoded.packageName ?? PACKAGE_NAME,
      subNotif.purchaseToken,
      accessToken
    )

    const item = sub.lineItems?.[0]
    const productId = item?.productId ?? subNotif.subscriptionId ?? 'lgsrota_pro'
    const basePlanId = item?.offerDetails?.basePlanId ?? 'monthly'
    const isRevoked = subNotif.notificationType === 12 // SUBSCRIPTION_REVOKED
    const status = isRevoked ? 'refunded' : mapGoogleState(sub.subscriptionState)
    const currentPeriodEnd = item?.expiryTime ?? new Date().toISOString()
    const autoRenew = Boolean(item?.autoRenewingPlan?.autoRenewEnabled ?? false)

    if (sub.acknowledgementState === 'ACKNOWLEDGEMENT_STATE_PENDING') {
      await acknowledgeSubscription(
        decoded.packageName ?? PACKAGE_NAME,
        productId,
        subNotif.purchaseToken,
        accessToken
      ).catch(() => {})
    }

    const adminClient = createClient(supabaseUrl, supabaseService)

    // Find user via obfuscatedExternalAccountId or existing purchase_token row
    let userId = sub.externalAccountIdentifiers?.obfuscatedExternalAccountId
    if (!userId) {
      const { data: existing } = await adminClient
        .from('subscriptions')
        .select('user_id')
        .eq('purchase_token', subNotif.purchaseToken)
        .maybeSingle()
      userId = existing?.user_id
    }

    if (userId) {
      await adminClient.from('subscriptions').upsert(
        {
          user_id: userId,
          platform: 'google_play',
          product_id: productId,
          base_plan_id: basePlanId,
          edition: mapProductToEdition(productId),
          status,
          current_period_end: currentPeriodEnd,
          auto_renew: autoRenew,
          original_transaction_id: sub.latestOrderId ?? subNotif.purchaseToken.slice(0, 32),
          purchase_token: subNotif.purchaseToken,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'user_id,platform' }
      )
    }

    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    })
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : 'Webhook error' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    )
  }
})
