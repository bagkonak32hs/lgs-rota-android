import quarantinedData from '@data/quarantinedQuestions.json'
import { LGS_ARCHIVE_2018_2021 } from '@data/lgsArchive2018_2021'
import type { Question } from '@core/types'
import { getSetting, setSetting } from '@storage/supabase'

const reasonsMap: Record<string, string[]> = quarantinedData.reasonsById ?? {}

export interface QuarantineOverride {
  rescued: boolean
  updatedText?: string
  imageUrl?: string
  rescuedAt?: string
}

let overridesCache: Record<string, QuarantineOverride> = {}

export async function loadQuarantineOverrides(): Promise<Record<string, QuarantineOverride>> {
  try {
    const data = await getSetting<Record<string, QuarantineOverride>>('quarantine_overrides', {})
    overridesCache = data && typeof data === 'object' ? data : {}
    return overridesCache
  } catch {
    return overridesCache
  }
}

export async function saveQuarantineOverride(
  questionId: string,
  override: QuarantineOverride
): Promise<Record<string, QuarantineOverride>> {
  const next = { ...overridesCache, [questionId]: override }
  overridesCache = next
  await setSetting('quarantine_overrides', next)
  return next
}

/**
 * Tek soru kalite filtresi:
 * - reviewStatus === 'approved' olmalı
 * - Statik doğrulayıcı tarafından karantinaya alınmamış olmalı (veya admin tarafından kurtarılmış olmalı)
 */
export function isQuestionApproved(q: Question): boolean {
  if (q.reviewStatus !== 'approved') return false
  if (q.id in reasonsMap && !overridesCache[q.id]?.rescued) return false
  return true
}

export function filterApprovedQuestions(questions: Question[]): Question[] {
  return questions.filter(isQuestionApproved)
}

export function getQuarantineReasons(questionId: string): string[] | undefined {
  return reasonsMap[questionId]
}

export const QUARANTINE_SUMMARY = {
  totalScanned: (quarantinedData.totalScanned ?? 0) + LGS_ARCHIVE_2018_2021.length,
  quarantinedCount: quarantinedData.quarantinedCount ?? 0,
  reasonsById: reasonsMap,
}
