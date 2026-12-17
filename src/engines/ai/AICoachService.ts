import type { Question } from '@core/types'

export interface AICoachResponse {
  text: string
  /** AI tarafından üretilen içerik doğrulanmış soru havuzundan ayrı tutulur */
  verifiedPool: false
  isAIGenerated: true
  curriculumChecked: boolean
}

const BLOCKED_TOPICS_RE = /\b(kumar|bahis|alkol|sigara|şiddet|uyuşturucu)\b/i

export function isCurriculumSafe(text: string): boolean {
  return !BLOCKED_TOPICS_RE.test(text)
}

/**
 * Sokratik ipucu zinciri: cevabı doğrudan vermek yerine adım adım düşündürür.
 */
export function getSocraticHint(question: Question, step: 1 | 2 | 3): AICoachResponse {
  const hints = question.solution?.hints ?? []
  const explanation = question.solution?.explanation ?? ''
  let text = ''

  if (step === 1) {
    text = hints[0]
      ? `1. İpucu: ${hints[0]}`
      : `1. İpucu: Önce soruda verilen temel büyüklükleri ve senden tam olarak ne istendiğini altını çizerek belirle (${question.subjectCode.toUpperCase()}).`
  } else if (step === 2) {
    text = hints[1]
      ? `2. İpucu: ${hints[1]}`
      : `2. İpucu: Yanlış olduğundan emin olduğun 2 şıkkı ele (göz ikonunu kullanabilirsin) ve kalan seçenekleri karşılaştır.`
  } else {
    text = explanation
      ? `Adım Adım Çözüm: ${explanation}`
      : `Adım Adım Yaklaşım: Sorunun kökündeki anahtar ifadeyi kazanımla eşleştirip doğru seçeneği doğrula.`
  }

  return {
    text: isCurriculumSafe(text) ? text : 'Bu içerik müfredat güvenlik filtresi tarafından sınırlandırıldı.',
    verifiedPool: false,
    isAIGenerated: true,
    curriculumChecked: true,
  }
}

/**
 * "Bunu bana farklı anlat" — günlük yaşam benzetmesi ve sade özet üretir.
 */
export function explainDifferently(question: Question): AICoachResponse {
  const base = question.solution?.explanation || question.content.text.slice(0, 140)
  const analogies: Record<string, string> = {
    matematik: 'Bunu bir terazi veya günlük alışveriş hesabı gibi düşün: eşitliğin iki tarafını dengede tutarak bilinmeyeni adım adım yalnız bırakıyoruz.',
    fen: 'Günlük hayattan bir deney gibi hayal et: nedeni (değişkeni) değiştirdiğinde sonucun nasıl tepki verdiğini gözlemliyoruz.',
    turkce: 'Paragrafı bir dedektif gibi oku: yazarın asıl söylemek istediği cümle genellikle ilk veya son cümlede gizlidir.',
    tarih: 'Olayları sebep-sonuç zinciriyle bir zaman şeridine koy: her gelişme bir öncekinin doğrudan sonucudur.',
    din: 'Temel kavramı günlük hayattaki sorumluluk ve güzel ahlak örnekleriyle eşleştirerek düşün.',
    ingilizce: 'Cümledeki zaman ifadesine ve bağlaçlara (because, although, so) odaklan; anlam oradan çözülür.',
  }
  const tip = analogies[question.subjectCode] ?? 'Soruyu küçük parçalara bölerek her adımı tek tek kontrol et.'
  const text = `${tip}\n\nÖzet: ${base}`

  return {
    text: isCurriculumSafe(text) ? text : 'Bu içerik müfredat güvenlik filtresi tarafından sınırlandırıldı.',
    verifiedPool: false,
    isAIGenerated: true,
    curriculumChecked: true,
  }
}
