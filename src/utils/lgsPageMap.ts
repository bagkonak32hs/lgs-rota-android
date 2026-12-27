import bankSizes from '@data/bankQuestionImages.json'
import cropSizes from '@data/lgsQuestionImages.json'

let cachedMap: Record<string, string> | null = null
let inflightPromise: Promise<Record<string, string>> | null = null

export async function loadQuestionPageMap(): Promise<Record<string, string>> {
  if (cachedMap) return cachedMap
  if (inflightPromise) return inflightPromise

  inflightPromise = fetch('/lgs-pages/question_page_map.json')
    .then((r) => (r.ok ? (r.json() as Promise<Record<string, string>>) : {}))
    .then((data) => {
      cachedMap = data
      return data
    })
    .catch(() => ({}))

  return inflightPromise
}

export function getQuestionImageUrl(
  questionId: string,
  pageMap: Record<string, string>,
  inlineImageUrl?: string
): string | null {
  if (inlineImageUrl) return inlineImageUrl
  const match = questionId.match(/^lgs(\d{4})-(say|soz)-(\w+)-q(\d+)$/)
  if (!match) return null
  const [, year, bolum, subject, num] = match
  const bolumFull = bolum === 'say' ? 'sayisal' : 'sozel'
  const key = `${year}-${bolumFull}-${subject}-q${parseInt(num, 10)}`
  const url = pageMap[key] ?? null
  if (url && /-page-1\.jpg$/i.test(url)) return null
  return url
}

export interface QuestionCrop {
  url: string
  width: number
  height: number
  /** false: bankadaki yazı yan soruyla karışmış ya da bozuk; soru yalnızca görselden okunmalı */
  textOk: boolean
}

function cropFor(key: string): QuestionCrop | null {
  const size = (cropSizes as Record<string, number[]>)[key]
  return size ? { url: `/lgs-questions/${key}.webp`, width: size[0], height: size[1], textOk: size[2] === 1 } : null
}

/** Çıkmış sorunun yalnızca kendisini gösteren görsel; resmî soru numarasına göre orijinal kitapçıktan kesildi. */
export function getQuestionCrop(questionId: string): QuestionCrop | null {
  const bank = getBankFigure(questionId)
  if (bank) return bank
  const match = questionId.match(/^lgs(\d{4})-(say|soz)-(\w+)-q(\d+)$/)
  if (!match) return null
  return cropFor(`${match[1]}-${match[2] === 'say' ? 'sayisal' : 'sozel'}-${match[3]}-q${parseInt(match[4], 10)}`)
}

/** 7. sınıf soru bankasının çizimi; soru yazısı tek başına yeterlidir, çizim yanında yardımcı olur. */
export function getBankFigure(questionId: string): QuestionCrop | null {
  const size = (bankSizes as Record<string, number[]>)[questionId]
  // Dosyalar keskin ekranlar için iki kat boyda
  return size ? { url: `/bank-questions/${questionId}.webp`, width: size[0] / 2, height: size[1] / 2, textOk: true } : null
}

const SUBJECT_KEYS: Record<string, string> = { turkce: 'tur', tarih: 'tar', din: 'din', ingilizce: 'ing', matematik: 'mat', fen: 'fen' }

/** Okul canlı sınavında soru kimliği gelmez; sayfa yolu, ders ve "LGS 2024, 5. soru" başlığından bulunur. */
export function getPageCrop(q: { image_path: string | null; subject_code: string; body: string }): QuestionCrop | null {
  const page = q.image_path?.match(/^\/lgs-pages\/(\d{4}-(?:sayisal|sozel))-page-/)
  const number = q.body.match(/(\d+)\. soru/)
  return page && number ? cropFor(`${page[1]}-${SUBJECT_KEYS[q.subject_code]}-q${number[1]}`) : null
}

/** Yazısı güvenilmez soruda şık metinleri yerine yalnızca harfler gösterilir; metinleri görselde yazar. */
export function shownOptions<T extends { label: string; text: string }>(options: T[], crop: QuestionCrop | null): T[] {
  return crop && !crop.textOk ? options.map((o) => ({ ...o, text: `${o.label} şıkkı` })) : options
}
