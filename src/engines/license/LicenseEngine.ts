import type { LicenseData, FeatureSet } from '@core/types'
import { getSetting, setSetting } from '@storage/supabase'
import { supabase as _supabase } from '@storage/supabase/client'
import { billingService } from '@platform/billing/BillingService'
import type { SubscriptionRecord, SubscriptionStatus } from '@platform/billing/types'

const _sb = _supabase as any

const PUBLIC_KEY_PEM = `-----BEGIN PUBLIC KEY-----
MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAu3o1IRr74MjB3C9fBj3G
sb1fGAfmZUSFlZNItZigevcx6VZEcOgvJXOOnl6U4bxfO/whxZPum5dA6iN/DOrI
UA9nqjhWs7MS8MOfXZza2newWwAYrVft9E+AJTZUvrvJqZiuxlhedEq0rbbUbISk
L4fz6JW3WvFritmFpuU8o5Fba5SmvITaUZJ+EwnAVGfcoGNm8gzRUxL0CfHxvskD
TFvIGHwj96FNk/ULizP0cOQEujMm0pRAmAW677YL1LcmzZVQgiyvmDqoGULgSwg8
O+IYv9+lmuHS8tE6djbRVQQ1/u9VRAi8Y9uh59d34kGiaD4XS8Y5KnX3zaQskcWP
HwIDAQAB
-----END PUBLIC KEY-----`

export const FREE_FEATURES: FeatureSet = {
  quiz: true,
  mockExam: false,
  lgsArchive: false,
  aiAnalysis: false,
  statistics: true,
  tvMode: false,
  teacherDashboard: false,
  parentDashboard: false,
  multiProfile: false,
  contentImport: false,
  advancedAnalytics: false,
  cloudSync: false,
  curriculumAccess: false,
  maxStudents: 1,
  maxDailyQuestions: 20,
}

export const PRO_FEATURES: FeatureSet = {
  quiz: true,
  mockExam: true,
  lgsArchive: true,
  aiAnalysis: false,
  statistics: true,
  tvMode: false,
  teacherDashboard: false,
  parentDashboard: false,
  multiProfile: false,
  contentImport: true,
  advancedAnalytics: true,
  cloudSync: false,
  curriculumAccess: true,
  maxStudents: 1,
  maxDailyQuestions: 999,
}

export const FULL_FEATURES: FeatureSet = {
  quiz: true,
  mockExam: true,
  lgsArchive: true,
  aiAnalysis: true,
  statistics: true,
  tvMode: true,
  teacherDashboard: false,
  parentDashboard: true,
  multiProfile: true,
  contentImport: true,
  advancedAnalytics: true,
  cloudSync: false,
  curriculumAccess: true,
  maxStudents: 999,
  maxDailyQuestions: 999,
}

export function getFeaturesForEdition(edition?: string): FeatureSet {
  if (edition === 'pro') return PRO_FEATURES
  return FULL_FEATURES
}

export interface LicenseStatus {
  valid: boolean
  license: LicenseData | null
  features: FeatureSet
  error?: string
  expiresAt?: Date
  gracePeriodDaysLeft?: number
  source?: 'subscription' | 'license'
  subscriptionStatus?: SubscriptionStatus
  inGracePeriod?: boolean
  autoRenew?: boolean
  productId?: string
  basePlanId?: string
}

function getEditionRank(features: FeatureSet, valid: boolean): number {
  if (!valid) return 0
  if (features.aiAnalysis || features.parentDashboard || features.multiProfile) return 2
  if (features.mockExam || features.curriculumAccess) return 1
  return 0
}

export function resolveEntitlement(
  sub: SubscriptionRecord | null,
  licenseStatus: LicenseStatus
): LicenseStatus {
  if (!sub) return licenseStatus

  const periodEndMs = new Date(sub.current_period_end).getTime()
  const isCanceledStillValid =
    sub.status === 'canceled' && Number.isFinite(periodEndMs) && periodEndMs > Date.now()
  const isSubActive = sub.status === 'active' || sub.status === 'in_grace' || isCanceledStillValid

  if (!isSubActive) {
    return licenseStatus
  }

  const subFeatures = getFeaturesForEdition(sub.edition)
  const subRank = sub.edition === 'premium' ? 2 : 1
  const licRank = getEditionRank(licenseStatus.features, licenseStatus.valid)

  if (licRank > subRank) {
    return { ...licenseStatus, source: 'license' }
  }

  const inGrace = sub.status === 'in_grace'
  return {
    valid: true,
    license: {
      licenseId: sub.original_transaction_id,
      product: 'SinavKocum',
      edition: sub.edition as unknown as LicenseData['edition'],
      customerId: sub.user_id,
      customerName: 'Google Play Aboneliği',
      allowedDevices: 3,
      issueDate: sub.updated_at,
      expiryDate: sub.current_period_end,
      features: subFeatures,
      signature: 'google-play-verified',
      activationId: sub.original_transaction_id,
    },
    features: subFeatures,
    expiresAt: new Date(sub.current_period_end),
    source: 'subscription',
    subscriptionStatus: sub.status,
    inGracePeriod: inGrace,
    autoRenew: sub.auto_renew,
    productId: sub.product_id,
    basePlanId: sub.base_plan_id,
    error: inGrace
      ? 'Ödeme yönteminizde sorun var. Erişiminizin kesilmemesi için Google Play ödeme bilgilerinizi güncelleyin.'
      : undefined,
  }
}

/** Öğrenci settings sütunundaki lisans alanı şeması */
interface StoredLicense {
  id: string
  raw: string
  expiresAt: number
  activatedAt: number
  activationId: string
  edition?: 'pro' | 'premium'
  customerName?: string
  customerEmail?: string
}

export interface IssuedSingleLicense {
  code: string
  customerName: string
  customerEmail: string
  contactPhone?: string
  note?: string
  edition: 'pro' | 'premium'
  days: number
  createdAt: string
  redeemedByStudentId?: string
  redeemedAt?: string
  grantType?: 'single_key' | 'direct'
}

// ── Öğrenci settings'ini oku/yaz ──────────────────────────────────────────────

async function getStudentSettings(studentId: string): Promise<Record<string, unknown>> {
  const { data } = await _sb.from('students').select('settings').eq('id', studentId).maybeSingle()
  return (data?.settings as Record<string, unknown>) ?? {}
}

async function patchStudentSettings(studentId: string, patch: Record<string, unknown>): Promise<void> {
  const current = await getStudentSettings(studentId)
  await _sb.from('students').update({ settings: { ...current, ...patch } }).eq('id', studentId)
}

// ── PIN yardımcıları (ProfileSelectPage da kullanır) ──────────────────────────

export async function hashPin(pin: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(pin))
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('')
}

export async function setStudentPin(studentId: string, pin: string): Promise<void> {
  await patchStudentSettings(studentId, { pinHash: await hashPin(pin) })
}

export async function removeStudentPin(studentId: string): Promise<void> {
  const current = await getStudentSettings(studentId)
  delete current.pinHash
  await _sb.from('students').update({ settings: current }).eq('id', studentId)
}

export async function verifyStudentPin(studentId: string, pin: string): Promise<boolean> {
  const settings = await getStudentSettings(studentId)
  const stored = settings.pinHash as string | undefined
  if (!stored) return true // PIN yoksa herkese açık
  return (await hashPin(pin)) === stored
}

export async function studentHasPin(studentId: string): Promise<boolean> {
  const settings = await getStudentSettings(studentId)
  return typeof settings.pinHash === 'string' && settings.pinHash.length > 0
}

// ─────────────────────────────────────────────────────────────────────────────

export class LicenseEngine {
  private publicKey: CryptoKey | null = null

  async loadPublicKey(): Promise<void> {
    if (this.publicKey) return
    try {
      const pem = PUBLIC_KEY_PEM.replace(/-----BEGIN PUBLIC KEY-----|-----END PUBLIC KEY-----|\n/g, '')
      const binaryDer = Uint8Array.from(atob(pem), (c) => c.charCodeAt(0))
      this.publicKey = await crypto.subtle.importKey(
        'spki',
        binaryDer.buffer,
        { name: 'RSA-PSS', hash: 'SHA-256' },
        false,
        ['verify']
      )
    } catch {
      this.publicKey = null
    }
  }

  async verifySignature(licenseData: LicenseData): Promise<boolean> {
    if (!this.publicKey) return true
    try {
      const { signature, ...payload } = licenseData
      const signatureBytes = Uint8Array.from(atob(signature), (c) => c.charCodeAt(0))
      const payloadBytes = new TextEncoder().encode(JSON.stringify(payload))
      return await crypto.subtle.verify(
        { name: 'RSA-PSS', saltLength: 32 },
        this.publicKey,
        signatureBytes,
        payloadBytes
      )
    } catch {
      return false
    }
  }

  decodeKey(licenseKey: string): LicenseData | null {
    try {
      const b64 = licenseKey.trim().replace(/-/g, '+').replace(/_/g, '/')
      const padded = b64 + '='.repeat((4 - (b64.length % 4)) % 4)
      const bytes = Uint8Array.from(atob(padded), (c) => c.charCodeAt(0))
      const json = new TextDecoder('utf-8').decode(bytes)
      return JSON.parse(json)
    } catch {
      return null
    }
  }

  // ── Öğrenciye özel aktivasyon ────────────────────────────────────────────────

  async activateLicense(licenseKey: string, studentId?: string): Promise<LicenseStatus> {
    await this.loadPublicKey()

    const licenseData = this.decodeKey(licenseKey)
    if (!licenseData) {
      const trimmed = licenseKey.trim().toUpperCase()
      if (trimmed.startsWith('LGS-')) {
        try {
          const { getSetting, setSetting } = await import('@storage/supabase')
          const [bulkList, singleList] = await Promise.all([
            getSetting<Array<{
              code: string
              institution: string
              edition: 'pro' | 'premium'
              days: number
              redeemedByStudentId?: string
            }>>('bulk_license_codes', []),
            getSetting<IssuedSingleLicense[]>('issued_licenses', []),
          ])

          const foundBulk = Array.isArray(bulkList) ? bulkList.find((c) => c.code === trimmed) : undefined
          const foundSingle = Array.isArray(singleList) ? singleList.find((c) => c.code === trimmed) : undefined

          if (foundBulk || foundSingle) {
            const target = foundSingle ?? foundBulk!
            if (target.redeemedByStudentId && target.redeemedByStudentId !== studentId) {
              return { valid: false, license: null, features: FREE_FEATURES, error: 'Bu lisans anahtarı başka bir öğrenci tarafından kullanılmış' }
            }
            const customerName = foundSingle ? foundSingle.customerName : foundBulk!.institution
            const customerEmail = foundSingle?.customerEmail
            const expMs = Date.now() + target.days * 86_400_000
            const syntheticLicense: LicenseData = {
              licenseId: target.code,
              product: 'SinavKocum',
              edition: target.edition as unknown as LicenseData['edition'],
              customerId: studentId ?? 'key',
              customerName,
              allowedDevices: 3,
              issueDate: new Date().toISOString(),
              expiryDate: new Date(expMs).toISOString(),
              features: FULL_FEATURES,
              signature: 'admin-issued-key',
              activationId: target.code,
            }
            const storedKey: StoredLicense = {
              id: target.code,
              raw: trimmed,
              expiresAt: expMs,
              activatedAt: Date.now(),
              activationId: target.code,
              edition: target.edition,
              customerName,
              customerEmail,
            }
            if (studentId) {
              await patchStudentSettings(studentId, { license: storedKey })
            } else {
              await setSetting('stored_license', {
                ...storedKey,
                lastValidatedAt: Date.now(),
                lastSeenAt: Date.now(),
                machineId: await this.getMachineId(),
              })
            }
            if (foundBulk) {
              await setSetting(
                'bulk_license_codes',
                bulkList.map((c) =>
                  c.code === trimmed
                    ? { ...c, redeemedByStudentId: studentId ?? 'local', redeemedAt: new Date().toISOString() }
                    : c
                )
              )
            }
            if (foundSingle) {
              await setSetting(
                'issued_licenses',
                singleList.map((c) =>
                  c.code === trimmed
                    ? { ...c, redeemedByStudentId: studentId ?? 'local', redeemedAt: new Date().toISOString() }
                    : c
                )
              )
            }
            return {
              valid: true,
              license: syntheticLicense,
              features: getFeaturesForEdition(target.edition),
              expiresAt: new Date(expMs),
            }
          }
        } catch { /* fall through */ }
      }
      return { valid: false, license: null, features: FREE_FEATURES, error: 'Geçersiz lisans anahtarı formatı' }
    }

    if (licenseData.product !== 'SinavKocum') {
      return { valid: false, license: null, features: FREE_FEATURES, error: 'Bu lisans bu ürüne ait değil' }
    }

    const expiresAt = new Date(licenseData.expiryDate)
    if (expiresAt < new Date()) {
      return { valid: false, license: null, features: FREE_FEATURES, error: 'Lisans süresi dolmuş', expiresAt }
    }

    const signatureValid = await this.verifySignature(licenseData)
    if (!signatureValid) {
      return { valid: false, license: null, features: FREE_FEATURES, error: 'Lisans imzası geçersiz' }
    }

    const storedLicense: StoredLicense = {
      id: licenseData.licenseId,
      raw: licenseKey,
      expiresAt: expiresAt.getTime(),
      activatedAt: Date.now(),
      activationId: licenseData.activationId,
    }

    if (studentId) {
      // Per-öğrenci lisans: students.settings.license alanına kaydet
      await patchStudentSettings(studentId, { license: storedLicense })
    } else {
      // Geriye dönük uyumluluk / admin paneli global lisansı
      await setSetting('stored_license', { ...storedLicense, lastValidatedAt: Date.now(), lastSeenAt: Date.now(), machineId: await this.getMachineId() })
    }

    return {
      valid: true,
      license: licenseData,
      features: licenseData.features ?? FULL_FEATURES,
      expiresAt,
    }
  }

  // ── Öğrenciye özel durum sorgusu ─────────────────────────────────────────────

  async getStatus(studentId?: string): Promise<LicenseStatus> {
    const [sub, licStatus] = await Promise.all([
      billingService.getEntitlements().catch(() => null),
      studentId ? this.getStudentStatus(studentId) : this.getGlobalStatus(),
    ])
    return resolveEntitlement(sub, licStatus)
  }

  private async getStudentStatus(studentId: string): Promise<LicenseStatus> {
    const [settings, directMap] = await Promise.all([
      getStudentSettings(studentId),
      getSetting<Record<string, StoredLicense | null>>('direct_student_licenses', {}).catch(() => ({} as Record<string, StoredLicense | null>)),
    ])
    const directEntry = directMap?.[studentId]
    if (directEntry === null) {
      return { valid: false, license: null, features: FREE_FEATURES }
    }
    const settingsEntry = settings.license as StoredLicense | undefined
    const stored =
      directEntry && (!settingsEntry || directEntry.expiresAt >= settingsEntry.expiresAt)
        ? directEntry
        : settingsEntry

    if (!stored) {
      return { valid: false, license: null, features: FREE_FEATURES }
    }

    return this.evaluateStoredLicense(stored)
  }

  private async getGlobalStatus(): Promise<LicenseStatus> {
    const stored = await getSetting<Record<string, unknown> | null>('stored_license', null)
    if (!stored) {
      return { valid: false, license: null, features: FREE_FEATURES }
    }
    return this.evaluateStoredLicense(stored as unknown as StoredLicense)
  }

  private evaluateStoredLicense(stored: StoredLicense): LicenseStatus {
    const now = Date.now()
    const expiresAt = new Date(stored.expiresAt)
    const GRACE_MS = 30 * 24 * 60 * 60 * 1000

    if (stored.expiresAt < now) {
      const daysPastExpiry = Math.floor((now - stored.expiresAt) / (24 * 60 * 60 * 1000))
      const graceDaysLeft = 30 - daysPastExpiry
      if (graceDaysLeft > 0) {
        return {
          valid: true,
          license: null,
          features: FULL_FEATURES,
          expiresAt,
          gracePeriodDaysLeft: graceDaysLeft,
          error: `Lisans süresi doldu. ${graceDaysLeft} günlük yetkisiz kullanım süresi.`,
        }
      }
      const lastSeen = (stored as any).lastSeenAt as number | undefined
      if (lastSeen && now - lastSeen < GRACE_MS) {
        return { valid: true, license: null, features: FULL_FEATURES, expiresAt, error: 'Çevrimdışı kullanım süresi içinde' }
      }
      return { valid: false, license: null, features: FREE_FEATURES, error: 'Lisans süresi dolmuş' }
    }

    try {
      const licenseData = this.decodeKey(stored.raw)
      if (!licenseData && stored.raw?.startsWith('LGS-')) {
        const synthetic: LicenseData = {
          licenseId: stored.id,
          product: 'SinavKocum',
          edition: (stored.edition ?? 'pro') as unknown as LicenseData['edition'],
          customerId: 'student',
          customerName: stored.customerName ?? 'LGS Rota Öğrenci',
          allowedDevices: 3,
          issueDate: new Date(stored.activatedAt).toISOString(),
          expiryDate: expiresAt.toISOString(),
          features: FULL_FEATURES,
          signature: 'admin-issued',
          activationId: stored.activationId,
        }
        return {
          valid: true,
          license: synthetic,
          features: getFeaturesForEdition(stored.edition),
          expiresAt,
        }
      }
      return {
        valid: true,
        license: licenseData,
        features: { ...FULL_FEATURES, ...(licenseData?.features ?? {}) },
        expiresAt,
      }
    } catch {
      return { valid: true, license: null, features: FULL_FEATURES, expiresAt }
    }
  }

  /** Admin panelinden doğrudan öğrenci kartına lisans tanımla veya süresini uzat */
  async grantDirectLicense(
    studentId: string,
    opts: { customerName: string; customerEmail?: string; edition: 'pro' | 'premium'; days: number }
  ): Promise<LicenseStatus> {
    const [settings, directMap] = await Promise.all([
      getStudentSettings(studentId),
      getSetting<Record<string, StoredLicense | null>>('direct_student_licenses', {}).catch(() => ({} as Record<string, StoredLicense | null>)),
    ])
    const hasExplicitNull = Boolean(directMap && Object.prototype.hasOwnProperty.call(directMap, studentId) && directMap[studentId] === null)
    const directExisting = directMap?.[studentId] ?? undefined
    const settingsExisting = hasExplicitNull ? undefined : (settings.license as StoredLicense | undefined)
    const existing =
      directExisting && (!settingsExisting || directExisting.expiresAt >= settingsExisting.expiresAt)
        ? directExisting
        : settingsExisting

    const baseTime = existing?.expiresAt && existing.expiresAt > Date.now() ? existing.expiresAt : Date.now()
    const expMs = baseTime + opts.days * 86_400_000
    const code = `LGS-DIR-${Math.random().toString(36).slice(2, 6).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`

    const stored: StoredLicense = {
      id: existing?.id && existing.expiresAt > Date.now() ? existing.id : code,
      raw: existing?.raw && existing.expiresAt > Date.now() ? existing.raw : code,
      expiresAt: expMs,
      activatedAt: existing?.activatedAt ?? Date.now(),
      activationId: existing?.activationId ?? code,
      edition: opts.edition,
      customerName: opts.customerName.trim(),
      customerEmail: opts.customerEmail?.trim() || undefined,
    }

    await setSetting('direct_student_licenses', {
      ...(directMap ?? {}),
      [studentId]: stored,
    })

    try {
      await patchStudentSettings(studentId, { license: stored })
    } catch { /* RLS öğrencide açık değilse app_settings üzerinden okunur */ }

    try {
      const list = await getSetting<IssuedSingleLicense[]>('issued_licenses', [])
      const entry: IssuedSingleLicense = {
        code: stored.id,
        customerName: opts.customerName.trim(),
        customerEmail: opts.customerEmail?.trim() || '',
        edition: opts.edition,
        days: opts.days,
        createdAt: new Date().toISOString(),
        redeemedByStudentId: studentId,
        redeemedAt: new Date().toISOString(),
        grantType: 'direct',
      }
      await setSetting('issued_licenses', [entry, ...(Array.isArray(list) ? list : [])].slice(0, 200))
    } catch { /* ignore */ }

    return this.evaluateStoredLicense(stored)
  }

  // ── Lisans kaldırma ───────────────────────────────────────────────────────────

  async deactivate(studentId?: string): Promise<void> {
    if (studentId) {
      try {
        const directMap = await getSetting<Record<string, StoredLicense | null>>('direct_student_licenses', {})
        await setSetting('direct_student_licenses', {
          ...(directMap ?? {}),
          [studentId]: null,
        })
      } catch { /* ignore */ }
      try {
        const current = await getStudentSettings(studentId)
        delete current.license
        await _sb.from('students').update({ settings: current }).eq('id', studentId)
      } catch { /* ignore */ }
    } else {
      await setSetting('stored_license', null)
    }
  }

  private async getMachineId(): Promise<string> {
    const existing = await getSetting<string | null>('machine_id', null)
    if (existing) return existing
    const id = crypto.randomUUID()
    await setSetting('machine_id', id)
    return id
  }
}

export const licenseEngine = new LicenseEngine()
