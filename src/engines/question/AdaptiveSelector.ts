import { supabase as _supabase } from '@storage/supabase/client'
import { questionRepository } from '@storage/supabase/SupabaseQuestionRepository'
import { studentRepository } from '@storage/supabase/SupabaseStudentRepository'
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

  // Subject-wide quiz: prioritize weak-mastery topics
  if (subjectCode && !topicId) {
    return selectSubjectWideWithWeakTopicPriority(
      studentId, grade, subjectCode, count, excludeIds, targetDifficulty
    )
  }

  return getQuestionsWithFallback(
    { subjectCode, topicId, grade, difficulty: targetDifficulty, excludeIds },
    count
  )
}

async function selectSubjectWideWithWeakTopicPriority(
  studentId: string,
  grade: Grade,
  subjectCode: SubjectCode,
  count: number,
  excludeIds: string[],
  fallbackDifficulty: Difficulty
): Promise<Question[]> {
  // Fetch topic mastery for this student + subject, weakest first
  const { data: masteryRows } = await supabase
    .from('topic_mastery')
    .select('topic_id, score')
    .eq('student_id', studentId)
    .eq('subject_code', subjectCode)
    .order('score', { ascending: true })

  const rows = (masteryRows ?? []) as Array<{ topic_id: string; score: number }>

  // Fall back to regular if too few topics studied
  if (rows.length < 3) {
    return getQuestionsWithFallback(
      { subjectCode, grade, difficulty: fallbackDifficulty, excludeIds },
      count
    )
  }

  // Bottom 40% of studied topics → 60% of slots
  const weakCutoff = Math.ceil(rows.length * 0.4)
  const weakTopics = rows.slice(0, weakCutoff)
  const strongTopics = rows.slice(weakCutoff)

  const weakSlots = Math.round(count * 0.6)
  const strongSlots = count - weakSlots

  const slotsPerWeak = Math.ceil(weakSlots / weakTopics.length)
  const slotsPerStrong = strongTopics.length > 0
    ? Math.ceil(strongSlots / strongTopics.length)
    : 0

  const allExclude = [...excludeIds]
  const collected: Question[] = []

  // Fetch from weak topics first
  for (const { topic_id, score } of weakTopics) {
    const diff: Difficulty = score < 30 ? 'easy' : score < 60 ? 'medium' : 'hard'
    const qs = await questionRepository.getFiltered({
      topicId: topic_id,
      grade,
      difficulty: diff,
      excludeIds: allExclude,
      onlyApproved: true,
      limit: slotsPerWeak * 2,
    })
    const chosen = qs.slice(0, slotsPerWeak)
    chosen.forEach((q) => allExclude.push(q.id))
    collected.push(...chosen)
  }

  // Fetch from stronger topics
  for (const { topic_id, score } of strongTopics) {
    if (slotsPerStrong === 0) break
    const diff: Difficulty = score < 60 ? 'medium' : 'hard'
    const qs = await questionRepository.getFiltered({
      topicId: topic_id,
      grade,
      difficulty: diff,
      excludeIds: allExclude,
      onlyApproved: true,
      limit: slotsPerStrong * 2,
    })
    const chosen = qs.slice(0, slotsPerStrong)
    chosen.forEach((q) => allExclude.push(q.id))
    collected.push(...chosen)
  }

  // Top up if still short
  if (collected.length < count) {
    const extra = await getQuestionsWithFallback(
      { subjectCode, grade, difficulty: fallbackDifficulty, excludeIds: allExclude },
      count - collected.length
    )
    collected.push(...extra)
  }

  // Shuffle and return
  for (let i = collected.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[collected[i], collected[j]] = [collected[j], collected[i]]
  }

  return collected.slice(0, count)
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
  const questions = await questionRepository.getByTopic(topicId, count * 3)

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
  const pool   = [...unseen, ...seen]

  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[pool[i], pool[j]] = [pool[j], pool[i]]
  }

  return pool.slice(0, count)
}
