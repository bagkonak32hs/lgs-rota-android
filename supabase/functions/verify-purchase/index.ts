import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import {
  acknowledgeSubscription,
  fetchSubscriptionV2,
  getGoogleAccessToken,
  mapGoogleState,
  mapProductToEdition,
} from '../_shared/googlePlay.ts'

const PACKAGE_NAME = Deno.env.get('ANDROID_PACKAGE_NAME') ?? 'com.lgsrota.app'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const authHeader = req.headers.get('Authorization')
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseAnon = Deno.env.get('SUPABASE_ANON_KEY')!
    const supabaseService = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const saRaw = Deno.env.get('GOOGLE_PLAY_SERVICE_ACCOUNT_JSON')!

    const userClient = createClient(supabaseUrl, supabaseAnon, {
      global: { headers: { Authorization: authHeader } },
    })
    const { data: userData, error: userErr } = await userClient.auth.getUser()
    if (userErr || !userData.user) {
      return new Response(JSON.stringify({ error: 'Invalid user session' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const body = (await req.json()) as {
      purchaseToken?: string
      productId?: string
      basePlanId?: string
    }
    if (!body.purchaseToken || !body.productId) {
      return new Response(JSON.stringify({ error: 'purchaseToken and productId required' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const sa = JSON.parse(saRaw)
    const accessToken = await getGoogleAccessToken(sa)
    const sub = await fetchSubscriptionV2(PACKAGE_NAME, body.purchaseToken, accessToken)

    // Verify account binding if present
    const extId = sub.externalAccountIdentifiers?.obfuscatedExternalAccountId
    if (extId && extId !== userData.user.id) {
      return new Response(JSON.stringify({ error: 'Purchase belongs to another account' }), {
        status: 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    // Acknowledge purchase within 3-day Google Play requirement
    if (sub.acknowledgementState === 'ACKNOWLEDGEMENT_STATE_PENDING') {
      await acknowledgeSubscription(PACKAGE_NAME, body.productId, body.purchaseToken, accessToken)
    }

    const item = sub.lineItems?.[0]
    const productId = item?.productId ?? body.productId
    const basePlanId = item?.offerDetails?.basePlanId ?? body.basePlanId ?? 'monthly'
    const status = mapGoogleState(sub.subscriptionState)
    const currentPeriodEnd = item?.expiryTime ?? new Date().toISOString()
    const autoRenew = Boolean(item?.autoRenewingPlan?.autoRenewEnabled ?? true)
    const originalTxId = sub.latestOrderId ?? body.purchaseToken.slice(0, 32)

    const adminClient = createClient(supabaseUrl, supabaseService)
    const { data: row, error: upsertErr } = await adminClient
      .from('subscriptions')
      .upsert(
        {
          user_id: userData.user.id,
          platform: 'google_play',
          product_id: productId,
          base_plan_id: basePlanId,
          edition: mapProductToEdition(productId),
          status,
          current_period_end: currentPeriodEnd,
          auto_renew: autoRenew,
          original_transaction_id: originalTxId,
          purchase_token: body.purchaseToken,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'user_id,platform' }
      )
      .select()
      .single()

    if (upsertErr) {
      throw upsertErr
    }

    return new Response(JSON.stringify({ subscription: row }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : 'Verification failed' }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    )
  }
})
