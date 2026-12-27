import type { MistakeType } from '@core/types'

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
