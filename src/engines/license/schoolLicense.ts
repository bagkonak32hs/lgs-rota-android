import { supabase } from '@storage/supabase/client'

/** Modül canlıda VITE_ENABLE_SCHOOL=true olana kadar kapalıdır; geliştirme ortamında açıktır. */
export const SCHOOL_ENABLED: boolean = import.meta.env.VITE_ENABLE_SCHOOL
  ? import.meta.env.VITE_ENABLE_SCHOOL === 'true'
  : import.meta.env.DEV

export interface SchoolLicense {
  edition: 'pro' | 'premium'
  expiresAt: Date
  schoolName: string
}

const TTL_MS = 5 * 60 * 1000
const cache = new Map<string, { at: number; value: Promise<SchoolLicense | null> }>()

export function clearSchoolLicenseCache(): void {
  cache.clear()
}

async function load(studentId: string): Promise<SchoolLicense | null> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data, error } = await (supabase as any).rpc('school_my_enrollment', { p_student: studentId })
  if (error) throw error
  const row = data?.[0]
  if (!row?.is_licensed) return null
  return { edition: row.edition, expiresAt: new Date(row.expires_at), schoolName: row.school_name }
}

/** Öğrencinin geçerli okul lisansı; yoksa veya okunamazsa null (bireysel lisans etkilenmez). */
export async function getSchoolLicense(studentId: string): Promise<SchoolLicense | null> {
  if (!SCHOOL_ENABLED) return null
  let hit = cache.get(studentId)
  if (!hit || Date.now() - hit.at > TTL_MS) {
    hit = { at: Date.now(), value: load(studentId) }
    cache.set(studentId, hit)
  }
  try {
    return await hit.value
  } catch {
    cache.delete(studentId)
    return null
  }
}
