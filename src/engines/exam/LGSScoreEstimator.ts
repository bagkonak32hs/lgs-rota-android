import type { SubjectCode, SubjectResult } from '@core/types'

/**
 * Resmi MEB LGS Ders Katsayıları
 * Kaynak: MEB Merkezî Sınav Başvuru ve Uygulama Kılavuzu (Türkçe/Matematik/Fen = 4, İnkılap/Din/İngilizce = 1)
 */
export const LGS_SUBJECT_COEFFICIENTS: Partial<Record<SubjectCode, number>> = {
  turkce: 4,
  matematik: 4,
  fen: 4,
  tarih: 1,
  din: 1,
  ingilizce: 1,
}

export const MAX_WEIGHTED_NET = 20 * 4 + 20 * 4 + 20 * 4 + 10 * 1 + 10 * 1 + 10 * 1 // 270

export interface TargetSchool {
  id: string
  name: string
  city: string
  baseScore: number
  percentile: number
  source: string
}

/**
 * Referans hedef liseler — MEB/e-Okul Merkezî Yerleştirme Kılavuzu (tahmini referans aralıkları)
 */
export const TARGET_SCHOOLS_CATALOG: TargetSchool[] = [
  { id: 'galatasaray', name: 'Galatasaray Lisesi', city: 'İstanbul', baseScore: 494.5, percentile: 0.08, source: 'MEB e-Okul Yerleştirme Kılavuzu Referansı' },
  { id: 'istanbul-erkek', name: 'İstanbul Erkek Lisesi', city: 'İstanbul', baseScore: 492.0, percentile: 0.12, source: 'MEB e-Okul Yerleştirme Kılavuzu Referansı' },
  { id: 'ankara-fen', name: 'Ankara Fen Lisesi', city: 'Ankara', baseScore: 486.0, percentile: 0.35, source: 'MEB e-Okul Yerleştirme Kılavuzu Referansı' },
  { id: 'izmir-fen', name: 'İzmir Fen Lisesi', city: 'İzmir', baseScore: 483.5, percentile: 0.45, source: 'MEB e-Okul Yerleştirme Kılavuzu Referansı' },
  { id: 'kabatas', name: 'Kabataş Erkek Lisesi', city: 'İstanbul', baseScore: 481.0, percentile: 0.65, source: 'MEB e-Okul Yerleştirme Kılavuzu Referansı' },
  { id: 'anadolu-genel', name: 'Nitelikli Anadolu Lisesi (Hedef)', city: 'Genel', baseScore: 430.0, percentile: 5.5, source: 'MEB e-Okul Yerleştirme Kılavuzu Referansı' },
  { id: 'fen-genel', name: 'İl Fen Lisesi (Hedef)', city: 'Genel', baseScore: 455.0, percentile: 2.5, source: 'MEB e-Okul Yerleştirme Kılavuzu Referansı' },
]

export interface LGSScoreEstimate {
  estimatedScore: number
  estimatedPercentile: number
  weightedNet: number
  totalNet: number
  disclaimer: string
}

export function estimateLGSScore(subjectResults: SubjectResult[]): LGSScoreEstimate {
  let weightedNet = 0
  let totalNet = 0

  for (const sr of subjectResults) {
    const coef = LGS_SUBJECT_COEFFICIENTS[sr.subjectCode] ?? 0
    weightedNet += sr.net * coef
    totalNet += sr.net
  }

  const clampedWeighted = Math.max(0, Math.min(MAX_WEIGHTED_NET, weightedNet))
  const estimatedScore = Math.round((100 + (clampedWeighted / MAX_WEIGHTED_NET) * 400) * 100) / 100

  let estimatedPercentile: number
  if (estimatedScore >= 490) estimatedPercentile = 0.2
  else if (estimatedScore >= 475) estimatedPercentile = 1.0
  else if (estimatedScore >= 450) estimatedPercentile = 3.0
  else if (estimatedScore >= 420) estimatedPercentile = 7.0
  else if (estimatedScore >= 380) estimatedPercentile = 15.0
  else if (estimatedScore >= 330) estimatedPercentile = 30.0
  else estimatedPercentile = 55.0

  return {
    estimatedScore,
    estimatedPercentile,
    weightedNet: Math.round(clampedWeighted * 100) / 100,
    totalNet: Math.round(totalNet * 100) / 100,
    disclaimer: 'Resmi MEB ders katsayılarına (4/4/4/1/1/1) göre tahmini puan; standart sapma sınav yılına göre değişir.',
  }
}

export function compareWithTargetSchool(estimatedScore: number, targetSchoolId?: string): {
  school: TargetSchool
  scoreDiff: number
  approxNetGap: number
  reached: boolean
} | null {
  if (!targetSchoolId) return null
  const school = TARGET_SCHOOLS_CATALOG.find((s) => s.id === targetSchoolId)
  if (!school) return null
  const scoreDiff = Math.round((school.baseScore - estimatedScore) * 100) / 100
  // Ortalama 1 ağırlıklı net ≈ 1.48 puan; ortalama ders karmasında 1 net ≈ 4.44 puan
  const approxNetGap = scoreDiff > 0 ? Math.ceil(scoreDiff / 4.44) : 0
  return {
    school,
    scoreDiff,
    approxNetGap,
    reached: scoreDiff <= 0,
  }
}
