import { supabase as _supabase } from '@storage/supabase/client'
import { allRows } from '@storage/supabase/allRows'
import { questionRepository } from '@storage/supabase/SupabaseQuestionRepository'
import { studentRepository } from '@storage/supabase/SupabaseStudentRepository'
import { isQuestionApproved } from '@engines/question/QuestionQuality'
import type { Question, SubjectCode, Difficulty, Grade } from '@core/types'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const supabase = _supabase as any

interface AdaptiveSelectorOptions {
  studentId: string
  grade: Grade
  subjectCode?: SubjectCode
  topicId?: string
  count: number
  forceNew?: boolean
}

const DIFFICULTY_ORDER: Difficulty[] = ['easy', 'medium', 'hard', 'very_hard']

function prevDifficulty(current: Difficulty): Difficulty {
  const idx = DIFFICULTY_ORDER.indexOf(current)
  return DIFFICULTY_ORDER[Math.max(idx - 1, 0)]
}

function nextDifficulty(current: Difficulty): Difficulty {
  const idx = DIFFICULTY_ORDER.indexOf(current)
  return DIFFICULTY_ORDER[Math.min(idx + 1, DIFFICULTY_ORDER.length - 1)]
}

function shuffle<T>(items: T[]): T[] {
  const a = [...items]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export function difficultyForScore(score: number): Difficulty {
  if (score >= 80) return 'very_hard'
  if (score >= 60) return 'hard'
  if (score >= 30) return 'medium'
  return 'easy'
}

export interface PoolItem { id: string; topicId?: string; difficulty: Difficulty }

/**
 * Yaklaşık %70 hedef zorlukta, %20 bir üst, %10 bir alt soru seçer; önce görülmemiş sorular.
 * Havuzda yeterli soru yoksa hedefe en yakın zorluktan, en son görülmüş sorulardan tamamlar.
 */
export function mixByLevel<T extends PoolItem>(fresh: T[], seen: T[], target: Difficulty, count: number): T[] {
  const distance = (q: T) => Math.abs(DIFFICULTY_ORDER.indexOf(q.difficulty) - DIFFICULTY_ORDER.indexOf(target))
  const byDistance = (list: T[]) => shuffle(list).sort((a, b) => distance(a) - distance(b))
  const up = nextDifficulty(target), down = prevDifficulty(target)
  const upCount = up === target ? 0 : Math.round(count * 0.2)
  const downCount = down === target ? 0 : Math.round(count * 0.1)
  const picked = new Set<T>()
  const take = (difficulty: Difficulty, n: number) =>
    shuffle(fresh.filter((q) => q.difficulty === difficulty)).slice(0, n).forEach((q) => picked.add(q))
  take(target, count - upCount - downCount)
  take(up, upCount)
  take(down, downCount)
  for (const q of [...byDistance(fresh), ...byDistance(seen)]) {
    if (picked.size >= count) break
    picked.add(q)
  }
  return shuffle([...picked]).slice(0, count)
}

/**
 * Soruların %60'ı en zayıf konulardan (konuların alt %40'ı), %20'si diğer çalışılmış konulardan,
 * kalanı dersin genelinden gelir; böylece hiç çalışılmamış konular ve konusuz sorular da çıkar.
 */
export function pickBalanced<T extends PoolItem>(
  pool: T[],
  mastery: Array<{ topicId: string; score: number }>,
  recentIds: Set<string>,
  count: number,
  target: Difficulty
): T[] {
  const rows = [...mastery].sort((a, b) => a.score - b.score)
  const cutoff = Math.ceil(rows.length * 0.4)
  const picked = new Set<T>()
  // Her konudan sırayla birer pay alır; konunun sorusu biterse kalan yer sıradaki konulara geçer. Doldurulamayan sayıyı döndürür.
  const fill = (topics: typeof rows, slots: number): number => {
    let left = slots
    while (left > 0) {
      const available = topics
        .map((t) => ({ ...t, fresh: pool.filter((q) => q.topicId === t.topicId && !recentIds.has(q.id) && !picked.has(q)) }))
        .filter((t) => t.fresh.length > 0)
        .slice(0, left)
      if (!available.length) break
      const share = Math.floor(left / available.length)
      for (const t of available) {
        const chosen = mixByLevel(t.fresh, [], difficultyForScore(t.score), share)
        chosen.forEach((q) => picked.add(q))
        left -= chosen.length
      }
    }
    return left
  }
  const missing = fill(rows.slice(0, cutoff), Math.round(count * 0.6))
  fill(rows.slice(cutoff), missing)
  fill(shuffle(rows.slice(cutoff)), Math.round(count * 0.2))
  const rest = pool.filter((q) => !picked.has(q))
  mixByLevel(rest.filter((q) => !recentIds.has(q.id)), rest.filter((q) => recentIds.has(q.id)), target, count - picked.size)
    .forEach((q) => picked.add(q))
  return shuffle([...picked])
}

export async function selectAdaptiveQuestions(
  opts: AdaptiveSelectorOptions
): Promise<Question[]> {
  const { studentId, grade, subjectCode, topicId, count } = opts

  // Recent answered IDs from quiz_sessions (last 5 sessions)
  const { data: recentSessions } = await supabase
    .from('quiz_sessions')
    .select('question_ids')
    .eq('student_id', studentId)
    .order('started_at', { ascending: false })
    .limit(5)

  const excludeIds: string[] = []
  for (const sess of (recentSessions ?? []) as Array<{ question_ids: string[] }>) {
    excludeIds.push(...(sess.question_ids ?? []))
  }

  // Determine target difficulty from topic mastery
  let targetDifficulty: Difficulty = 'easy'
  if (topicId) {
    const mastery = await studentRepository.getTopicMastery(studentId, topicId)
    if (mastery) {
      if (mastery.score >= 80) targetDifficulty = 'very_hard'
      else if (mastery.score >= 60) targetDifficulty = 'hard'
      else if (mastery.score >= 30) targetDifficulty = 'medium'
    }
  } else if (subjectCode) {
    // Use stats from gamificationService-stored stats in students.settings
    const { data: studentRow } = await supabase
      .from('students').select('settings').eq('id', studentId).single()
    const stats = (studentRow?.settings as Record<string, unknown>)?.stats as Record<string, unknown> | undefined
    const subjectStats = (stats?.subjectStats as Array<Record<string, unknown>>) ?? []
    const subjectStat = subjectStats.find((s) => s.subjectCode === subjectCode)
    if (subjectStat) {
      const acc = subjectStat.accuracy as number
      if (acc >= 80) targetDifficulty = 'hard'
      else if (acc >= 60) targetDifficulty = 'medium'
    }
  }

  // Ders ya da genel test: zayıf konulara öncelik ver
  if (!topicId) {
    const balanced = await selectBalanced(studentId, grade, subjectCode, count, excludeIds, targetDifficulty)
    if (balanced.length) return balanced
  }

  return getQuestionsWithFallback(
    { subjectCode, topicId, grade, difficulty: targetDifficulty, excludeIds },
    count
  )
}

/** En az 3 konu çalışılmamışsa boş döner; o zaman eski genel seçim geçerlidir. */
async function selectBalanced(
  studentId: string,
  grade: Grade,
  subjectCode: SubjectCode | undefined,
  count: number,
  excludeIds: string[],
  subjectDifficulty: Difficulty
): Promise<Question[]> {
  const mastery = (await studentRepository.getAllTopicMastery(studentId))
    .filter((m) => m.topicId.startsWith(`${grade}-`) && (!subjectCode || m.subjectCode === subjectCode))
  if (mastery.length < 3) return []

  const { data } = await allRows<{ id: string; topic_id: string | null; difficulty: Difficulty | null }>((from, to) => {
    let query = supabase.from('questions').select('id, topic_id, difficulty').eq('grade', grade)
    if (subjectCode) query = query.eq('subject_code', subjectCode)
    return query.order('id').range(from, to)
  })
  const pool = (data ?? [])
    .filter((r) => isQuestionApproved({ id: r.id, reviewStatus: 'approved' } as Question))
    .map((r) => ({ id: r.id, topicId: r.topic_id ?? undefined, difficulty: r.difficulty ?? 'medium' }))

  const average = mastery.reduce((sum, m) => sum + m.score, 0) / mastery.length
  const target = subjectCode ? subjectDifficulty : difficultyForScore(average)
  const chosen = pickBalanced(pool, mastery, new Set(excludeIds), count, target)
  return shuffle(await questionRepository.getByIds(chosen.map((q) => q.id)))
}

async function getQuestionsWithFallback(
  base: {
    subjectCode?: SubjectCode
    topicId?: string
    grade: Grade
    difficulty: Difficulty
    excludeIds: string[]
  },
  count: number
): Promise<Question[]> {
  const { difficulty, excludeIds, ...rest } = base

  let questions = await questionRepository.getFiltered({
    ...rest,
    difficulty,
    excludeIds,
    onlyApproved: true,
    limit: count * 2,
  })

  if (questions.length < count) {
    const easier = prevDifficulty(difficulty)
    const harder = nextDifficulty(difficulty)
    const [easierQ, harderQ] = await Promise.all([
      questionRepository.getFiltered({
        ...rest,
        difficulty: easier,
        excludeIds: [...excludeIds, ...questions.map((q) => q.id)],
        onlyApproved: true,
        limit: count,
      }),
      questionRepository.getFiltered({
        ...rest,
        difficulty: harder,
        excludeIds: [...excludeIds, ...questions.map((q) => q.id)],
        onlyApproved: true,
        limit: count,
      }),
    ])
    questions = [...questions, ...easierQ, ...harderQ]
  }

  if (questions.length < count) {
    const extra = await questionRepository.getFiltered({
      ...rest,
      onlyApproved: true,
      limit: count * 3,
    })
    const extraFiltered = extra.filter((q) => !questions.some((p) => p.id === q.id))
    questions = [...questions, ...extraFiltered]
  }

  for (let i = questions.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[questions[i], questions[j]] = [questions[j], questions[i]]
  }

  return questions.slice(0, count)
}

export async function selectTopicQuestions(
  studentId: string,
  topicId: string,
  count = 10
): Promise<Question[]> {
  const [questions, mastery] = await Promise.all([
    questionRepository.getByTopic(topicId, 200),
    studentRepository.getTopicMastery(studentId, topicId),
  ])

  const { data: recentSessions } = await supabase
    .from('quiz_sessions')
    .select('question_ids')
    .eq('student_id', studentId)
    .order('started_at', { ascending: false })
    .limit(10)

  const recentIds = new Set<string>()
  for (const sess of (recentSessions ?? []) as Array<{ question_ids: string[] }>) {
    for (const id of (sess.question_ids ?? [])) recentIds.add(id)
  }

  const unseen = questions.filter((q) => !recentIds.has(q.id))
  const seen   = questions.filter((q) => recentIds.has(q.id))
  return mixByLevel(
    unseen as unknown as Array<Question & PoolItem>,
    seen as unknown as Array<Question & PoolItem>,
    difficultyForScore(mastery?.score ?? 0),
    count
  )
}
