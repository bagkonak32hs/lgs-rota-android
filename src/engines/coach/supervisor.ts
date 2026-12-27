import type { MistakeType, Question, SubjectCode } from '@core/types'

/** Test içi gözetmen: çözüm sırasında kısa uyarılar, yanlışın olası nedeni ve test sonu değerlendirmesi. */

export interface AnswerSignal {
  questionId: string
  topicId?: string
  subjectCode: SubjectCode
  isCorrect: boolean
  /** Bilinmiyorsa 0 */
  seconds: number
  /** Soru açıkken ekrandan uzakta geçen süre; öğrenci o sırada kâğıtta çözmüş olabilir */
  awaySeconds: number
  hinted: boolean
  /** Bundan kısa sürede soru okunmuş olamaz */
  rushLimit: number
}

export interface TopicStat { total: number; correct: number }

/** Sorunun uzunluğuna göre 5-20 saniye */
export function rushLimit(q: Question): number {
  const words = [q.content.text, ...(q.options ?? []).map((o) => o.text)].join(' ').split(/\s+/).filter(Boolean).length
  return Math.min(20, Math.max(5, Math.round(words * 0.13)))
}

/** LGS'de soru başına düşen yaklaşık süre */
export const expectedSeconds = (s: SubjectCode) => (s === 'matematik' || s === 'fen' ? 120 : 90)

export const isRushed = (a: AnswerSignal) => a.seconds > 0 && a.seconds + a.awaySeconds < a.rushLimit

export interface Diagnosis {
  type: MistakeType
  /** Öğrenciye gösterilen dayanak */
  reason: string
  /** Yeterli kanıt yoksa false; tahmin öğrenciye gösterilmez */
  sure: boolean
}

/** Yanlışın en olası nedeni. topic: bu cevaptan önce aynı konuda çözülenler. */
export function diagnoseMistake(a: AnswerSignal, ctx: { topic?: TopicStat; wrongBefore?: boolean; late?: boolean } = {}): Diagnosis {
  const { topic } = ctx
  const slow = a.seconds > expectedSeconds(a.subjectCode) * 1.5
  const found = (type: MistakeType, reason: string): Diagnosis => ({ type, reason, sure: true })

  if (ctx.late) return found('time_pressure', 'Bu soruyu oturumun son dakikalarında cevapladın.')
  if (isRushed(a)) return found('misread', `Bu soruyu ${a.seconds} saniyede cevapladın. Dikkatle okumak için kısa bir süre.`)
  if (ctx.wrongBefore) return found('knowledge_gap', 'Bu soruyu daha önce de yanlış yapmıştın.')
  if (a.hinted) return found('knowledge_gap', 'İpucu aldığın hâlde soru çıkmadı.')
  if (topic && topic.total >= 5 && topic.correct / topic.total >= 0.7) {
    const known = `Bu konuda ${topic.total} sorunun ${topic.correct} tanesini doğru yapmıştın, yani konuyu biliyorsun.`
    if (slow) return found('time_pressure', `${known} Ama bu soru uzun sürdü.`)
    return found(a.subjectCode === 'matematik' ? 'calculation_error' : 'misread', known)
  }
  if (topic && topic.total >= 3 && topic.correct / topic.total < 0.5) {
    return found('knowledge_gap', topic.correct
      ? `Bu konuda ${topic.total} sorunun yalnızca ${topic.correct} tanesi doğruydu.`
      : `Bu konuda çözdüğün ${topic.total} sorudan hiçbiri doğru değildi.`)
  }
  if (slow) return found('knowledge_gap', 'Bu soruyla uzun uğraştın ama çıkmadı.')
  return { type: 'knowledge_gap', reason: '', sure: false }
}

export type NoticeKind = 'rush' | 'tired' | 'streak' | 'good' | 'stuck' | 'away'
export interface Notice { kind: NoticeKind; text: string }
/** Uyarının verildiği andaki cevap sayısı */
export interface ShownNotice { kind: NoticeKind; at: number }

const TEXT: Record<Exclude<NoticeKind, 'tired'>, string> = {
  rush: 'Çok hızlı gidiyorsun. Soruyu sonuna kadar oku, senden ne istendiğini bul, sonra şıklara geç.',
  streak: 'Üst üste 3 yanlış oldu, bu normal. Kısa bir nefes al ve sıradaki soruyu daha yavaş oku.',
  good: 'Üst üste 5 doğru. Aynı dikkatle devam et.',
  stuck: 'Bu soruda epey zaman geçti. Yanlış olduğundan emin olduğun şıkları ele ya da bir ipucu al.',
  away: 'Testten birkaç kez ayrıldın. Bildirimleri kapatırsan odaklanman kolaylaşır.',
}

const MAX_NOTICES = 3
const GAP = 3

/** Aynı uyarı bir testte bir kez çıkar; art arda uyarı verilmez. */
function allowed(kind: NoticeKind, answered: number, shown: ShownNotice[]): boolean {
  return shown.length < MAX_NOTICES && shown.every((s) => s.kind !== kind && answered - s.at >= GAP)
}

/** Her cevaptan sonra çağrılır; söylenecek bir şey yoksa null. */
export function noticeAfterAnswer(answers: AnswerSignal[], mode: string, shown: ShownNotice[]): Notice | null {
  const n = answers.length
  const last = (k: number) => answers.slice(-k)
  const correct = (list: AnswerSignal[]) => list.filter((a) => a.isCorrect).length
  const pick = (kind: Exclude<NoticeKind, 'tired'>): Notice | null => (allowed(kind, n, shown) ? { kind, text: TEXT[kind] } : null)

  if (mode !== 'sprint' && n >= 3 && last(3).every(isRushed) && correct(last(3)) <= 1) return pick('rush')
  // Seviye testinde sonuç üzerine yorum yapılmaz
  if (mode === 'level_test') return null
  if (n >= 10 && correct(answers.slice(0, 5)) >= 4 && correct(last(5)) <= 2 && allowed('tired', n, shown)) {
    return { kind: 'tired', text: `İlk 5 soruda ${correct(answers.slice(0, 5))}, son 5 soruda ${correct(last(5))} doğrun var. Yorulmuş olabilirsin, iki dakika ara ver.` }
  }
  if (n >= 3 && correct(last(3)) === 0) return pick('streak')
  if (n >= 5 && correct(last(5)) === 5) return pick('good')
  return null
}

export function noticeWhileSolving(
  now: { seconds: number; subjectCode: SubjectCode; awayCount: number; answered: number }, mode: string, shown: ShownNotice[]
): Notice | null {
  if (mode === 'sprint') return null
  const pick = (kind: 'stuck' | 'away'): Notice | null => (allowed(kind, now.answered, shown) ? { kind, text: TEXT[kind] } : null)
  if (now.awayCount >= 3) { const away = pick('away'); if (away) return away }
  return now.seconds >= expectedSeconds(now.subjectCode) * 2 ? pick('stuck') : null
}

export interface ReviewItem { questionId: string; topicId?: string; isCorrect: boolean; type?: MistakeType }
export interface TestReview { lines: string[]; action?: { label: string; route: string } }

/** Test sonu değerlendirmesi: en fazla iki tespit ve tek bir sonraki adım. */
export function reviewTest(items: ReviewItem[], topicNames: Record<string, string> = {}): TestReview | null {
  if (items.length < 3) return null
  const wrong = items.filter((i) => !i.isCorrect)
  if (!wrong.length) return { lines: [`${items.length} sorunun hepsi doğru. Bu konular birkaç gün sonra kısa bir tekrarla karşına gelecek.`] }

  const retry = { label: 'Yanlışlarını şimdi yeniden çöz', route: `/quiz/wrong_review?questionIds=${wrong.map((w) => w.questionId).slice(0, 20).join(',')}` }
  let action = retry
  const lines: string[] = []
  const of = (type: MistakeType) => wrong.filter((w) => w.type === type)

  const gaps = new Map<string, number>()
  for (const w of of('knowledge_gap')) if (w.topicId && topicNames[w.topicId]) gaps.set(w.topicId, (gaps.get(w.topicId) ?? 0) + 1)
  const [topicId, gapCount] = [...gaps].sort((a, b) => b[1] - a[1])[0] ?? ['', 0]
  const tips: Array<{ n: number; text: string; topic?: string }> = [
    { n: gapCount, topic: topicId, text: `${topicNames[topicId]} konusunda ${gapCount} yanlışın var. Önce konu anlatımına bak, sonra yeniden çöz.` },
    { n: of('calculation_error').length, text: `${of('calculation_error').length} yanlışın işlem hatasına benziyor. İşlemleri atlamadan, adım adım yaz.` },
    { n: of('misread').length + of('careless').length, text: `${of('misread').length + of('careless').length} yanlışın dikkat ya da okumayla ilgili. Soru kökünde senden ne istendiğini işaretleyerek oku.` },
    { n: of('time_pressure').length, text: `${of('time_pressure').length} yanlışın süreyle ilgili. Uzun süren soruyu işaretle, önce yapabildiklerini bitir.` },
  ]
  const [main] = tips.filter((t) => t.n >= 2).sort((a, b) => b.n - a.n)
  if (main) {
    lines.push(main.text)
    if (main.topic) action = { label: 'Konu anlatımını aç', route: `/topic/${main.topic}?t=0` }
  }

  if (items.length >= 10) {
    const half = Math.floor(items.length / 2)
    const rate = (list: ReviewItem[]) => list.filter((i) => i.isCorrect).length
    const first = rate(items.slice(0, half)), last = rate(items.slice(-half))
    if (first - last >= Math.ceil(half * 0.4)) lines.push(`İlk ${half} soruda ${first}, son ${half} soruda ${last} doğrun var. Sona doğru dikkatin düşmüş olabilir; uzun testlerde kısa bir ara ver.`)
  }
  if (!lines.length) lines.push(`${wrong.length} yanlışın deftere eklendi. Tek bir nedende toplanmıyor. Unutmadan bir kez daha dene.`)
  return { lines, action }
}
