// Shared Google Play Developer API helper for Supabase Edge Functions (Deno)

export type SubscriptionStatus =
  | 'active'
  | 'in_grace'
  | 'on_hold'
  | 'paused'
  | 'canceled'
  | 'expired'
  | 'refunded'

interface ServiceAccount {
  client_email: string
  private_key: string
  token_uri?: string
}

export interface GoogleSubV2Response {
  kind?: string
  subscriptionState?: string
  latestOrderId?: string
  acknowledgementState?: string
  externalAccountIdentifiers?: {
    obfuscatedExternalAccountId?: string
  }
  lineItems?: Array<{
    productId?: string
    expiryTime?: string
    autoRenewingPlan?: {
      autoRenewEnabled?: boolean
    }
    offerDetails?: {
      basePlanId?: string
      offerId?: string
    }
  }>
  canceledStateContext?: {
    userInitiatedCancellation?: unknown
    systemInitiatedCancellation?: unknown
    developerInitiatedCancellation?: unknown
  }
}

function base64UrlEncode(data: Uint8Array | string): string {
  const bytes = typeof data === 'string' ? new TextEncoder().encode(data) : data
  let bin = ''
  for (const b of bytes) bin += String.fromCharCode(b)
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function pemToArrayBuffer(pem: string): ArrayBuffer {
  const b64 = pem
    .replace(/-----BEGIN PRIVATE KEY-----/g, '')
    .replace(/-----END PRIVATE KEY-----/g, '')
    .replace(/\s+/g, '')
  const bin = atob(b64)
  const buf = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i)
  return buf.buffer
}

export async function getGoogleAccessToken(sa: ServiceAccount): Promise<string> {
  const now = Math.floor(Date.now() / 1000)
  const header = base64UrlEncode(JSON.stringify({ alg: 'RS256', typ: 'JWT' }))
  const claim = base64UrlEncode(
    JSON.stringify({
      iss: sa.client_email,
      scope: 'https://www.googleapis.com/auth/androidpublisher',
      aud: sa.token_uri ?? 'https://oauth2.googleapis.com/token',
      iat: now,
      exp: now + 3600,
    })
  )
  const signingInput = `${header}.${claim}`
  const key = await crypto.subtle.importKey(
    'pkcs8',
    pemToArrayBuffer(sa.private_key),
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['sign']
  )
  const sig = await crypto.subtle.sign(
    'RSASSA-PKCS1-v1_5',
    key,
    new TextEncoder().encode(signingInput)
  )
  const jwt = `${signingInput}.${base64UrlEncode(new Uint8Array(sig))}`

  const res = await fetch(sa.token_uri ?? 'https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: jwt,
    }),
  })
  if (!res.ok) {
    throw new Error(`Google OAuth token error: ${res.status} ${await res.text()}`)
  }
  const json = (await res.json()) as { access_token: string }
  return json.access_token
}

export async function fetchSubscriptionV2(
  packageName: string,
  purchaseToken: string,
  accessToken: string
): Promise<GoogleSubV2Response> {
  const url = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${encodeURIComponent(
    packageName
  )}/purchases/subscriptionsv2/tokens/${encodeURIComponent(purchaseToken)}`
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
  })
  if (!res.ok) {
    throw new Error(`subscriptionsv2.get error: ${res.status} ${await res.text()}`)
  }
  return (await res.json()) as GoogleSubV2Response
}

export async function acknowledgeSubscription(
  packageName: string,
  productId: string,
  purchaseToken: string,
  accessToken: string
): Promise<void> {
  const url = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${encodeURIComponent(
    packageName
  )}/purchases/subscriptions/${encodeURIComponent(productId)}/tokens/${encodeURIComponent(
    purchaseToken
  )}:acknowledge`
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({}),
  })
  if (!res.ok && res.status !== 204) {
    throw new Error(`acknowledge error: ${res.status} ${await res.text()}`)
  }
}

export function mapGoogleState(state?: string): SubscriptionStatus {
  switch (state) {
    case 'SUBSCRIPTION_STATE_ACTIVE':
      return 'active'
    case 'SUBSCRIPTION_STATE_IN_GRACE_PERIOD':
      return 'in_grace'
    case 'SUBSCRIPTION_STATE_ON_HOLD':
      return 'on_hold'
    case 'SUBSCRIPTION_STATE_PAUSED':
      return 'paused'
    case 'SUBSCRIPTION_STATE_CANCELED':
      return 'canceled'
    case 'SUBSCRIPTION_STATE_EXPIRED':
      return 'expired'
    default:
      return 'expired'
  }
}

export function mapProductToEdition(productId: string): 'pro' | 'premium' {
  return productId === 'lgsrota_pro' ? 'pro' : 'premium'
}
