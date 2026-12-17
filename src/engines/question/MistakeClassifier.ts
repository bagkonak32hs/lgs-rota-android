import type { Difficulty, MistakeType, SubjectCode } from '@core/types'

export interface MistakeCategoryOption {
  type: MistakeType
  label: string
  shortLabel: string
}

/** Öğrencinin tek dokunuşla seçebileceği 5 temel hata sınıfı */
export const MISTAKE_CATEGORIES: MistakeCategoryOption[] = [
  { type: 'calculation_error', label: 'İşlem Hatası', shortLabel: 'İşlem' },
  { type: 'misread', label: 'Dikkat / Okuma Hatası', shortLabel: 'Dikkat / Okuma' },
  { type: 'knowledge_gap', label: 'Kavram Eksikliği', shortLabel: 'Kavram Eksikliği' },
  { type: 'time_pressure', label: 'Süre Baskısı', shortLabel: 'Süre Baskısı' },
  { type: 'unknown', label: 'Bilmiyordum', shortLabel: 'Bilmiyordum' },
]

/**
 * Öğrenci neden seçmezse süre, zorluk ve ders bazlı akıllı heuristik tahmin.
 */
export function inferMistakeType(opts: {
  timeSpentSeconds: number
  estimatedSeconds?: number
  subjectCode: SubjectCode
  difficulty: Difficulty
}): MistakeType {
  const est = opts.estimatedSeconds ?? 60
  if (opts.timeSpentSeconds > est * 1.35) return 'time_pressure'
  if (opts.timeSpentSeconds > 0 && opts.timeSpentSeconds < 8) return 'misread'
  if (opts.difficulty === 'very_hard') return 'unknown'
  if (opts.subjectCode === 'matematik' || opts.subjectCode === 'fen') return 'calculation_error'
  return 'knowledge_gap'
}
