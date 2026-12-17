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
