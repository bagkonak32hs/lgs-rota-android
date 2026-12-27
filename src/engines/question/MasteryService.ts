import { supabase as _supabase } from '@storage/supabase/client'
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const sb = _supabase as any
import { studentRepository } from '@storage/supabase/SupabaseStudentRepository'
import { diagnoseMistake, rushLimit, type AnswerSignal, type ReviewItem, type TopicStat } from '@engines/coach/supervisor'
import type { Question, TopicMastery, SubjectCode, MistakeType } from '@core/types'
import { REVIEW_INTERVALS } from '@core/config'

export interface SM2Result {
  intervalDays: number
  easeFactor: number
  nextReviewAt: number
}

/**
 * SM-2 tabanlı aralıklı tekrar hesaplayıcısı.
 * quality: 0-5 (yanlış: 1, doğru-zor: 3, doğru-normal: 4, doğru-kolay: 5)
 */
export function calculateSM2NextReview(
  prevIntervalDays: number,
  prevEaseFactor: number,
  quality: number,
  nowMs = Date.now()
): SM2Result {
  const q = Math.max(0, Math.min(5, quality))
  const ef = Math.max(
    1.3,
    Number((prevEaseFactor + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02))).toFixed(2))
  )

  let intervalDays: number
  if (q < 3) {
    intervalDays = 1
  } else if (prevIntervalDays <= 1) {
    intervalDays = 3
  } else if (prevIntervalDays <= 3) {
    intervalDays = 6
  } else {
    intervalDays = Math.min(90, Math.round(prevIntervalDays * ef))
  }

  return {
    intervalDays,
    easeFactor: ef,
    nextReviewAt: nowMs + intervalDays * 24 * 60 * 60 * 1000,
  }
}

/**
 * Elo benzeri ustalık/yetenek güncellemesi (0-100 ölçeğine projekte).
 */
export function calculateEloScore(
  currentScore: number,
  questionDifficultyScore: number,
  isCorrect: boolean,
  kFactor = 14
): number {
  const expected = 1 / (1 + Math.pow(10, (questionDifficultyScore - currentScore) / 40))
  const actual = isCorrect ? 1 : 0
  const next = Math.round(currentScore + kFactor * (actual - expected))
  return Math.max(0, Math.min(100, next))
}

/** Bir cevabın konu puanına etkisi; kayıt yapmaz. */
export function nextTopicMastery(
  existing: TopicMastery | undefined,
  studentId: string,
  topicId: string,
  subjectCode: SubjectCode,
  isCorrect: boolean,
  isLevelTest = false
): TopicMastery {
  if (!existing) {
    // Seviye testi başlangıç düzeyini belirler; normal testte puan sıfırdan kazanılır
    const score = isLevelTest ? (isCorrect ? 55 : 25) : isCorrect ? 15 : 0
    return {
      id: crypto.randomUUID(),
      studentId,
      topicId,
      subjectCode,
      score,
      level: getMasteryLevel(score),
      totalAttempts: 1,
      correctAttempts: isCorrect ? 1 : 0,
      lastStudiedAt: Date.now(),
      nextReviewAt: Date.now() + REVIEW_INTERVALS[0] * 24 * 60 * 60 * 1000,
      reviewIntervalDays: REVIEW_INTERVALS[0],
      updatedAt: Date.now(),
    }
  }

  const total = existing.totalAttempts + 1
  const correct = existing.correctAttempts + (isCorrect ? 1 : 0)
  const accuracy = correct / total

  // Elo + SM-2 güncellemesi
  const newScore = calculateEloScore(existing.score, 50, isCorrect)
  const sm2 = calculateSM2NextReview(
    existing.reviewIntervalDays || REVIEW_INTERVALS[0],
    2.5,
    isCorrect ? (accuracy > 0.8 ? 5 : 4) : 1
  )

  return {
    ...existing,
    score: newScore,
    level: getMasteryLevel(newScore),
    totalAttempts: total,
    correctAttempts: correct,
    lastStudiedAt: Date.now(),
    nextReviewAt: sm2.nextReviewAt,
    reviewIntervalDays: sm2.intervalDays,
    updatedAt: Date.now(),
  }
}

export async function updateTopicMastery(
  studentId: string,
  topicId: string,
  subjectCode: SubjectCode,
  isCorrect: boolean,
  isLevelTest = false
): Promise<TopicMastery> {
  const existing = await studentRepository.getTopicMastery(studentId, topicId)
  const updated = nextTopicMastery(existing, studentId, topicId, subjectCode, isCorrect, isLevelTest)
  await studentRepository.saveTopicMastery(updated)
  return updated
}

function getMasteryLevel(score: number): TopicMastery['level'] {
  if (score < 20) return 'beginner'
  if (score < 40) return 'developing'
  if (score < 60) return 'intermediate'
  if (score < 80) return 'good'
  return 'master'
}

export async function recordMistake(
  studentId: string,
  questionId: string,
  topicId: string,
  subjectCode: SubjectCode,
  mistakeType: MistakeType
): Promise<void> {
  const { data: existing } = await sb
    .from('mistake_records')
    .select('id, review_count, consecutive_correct')
    .eq('student_id', studentId)
    .eq('question_id', questionId)
    .single()

  const nextReviewAt = new Date(Date.now() + REVIEW_INTERVALS[0] * 24 * 60 * 60 * 1000).toISOString()

  if (existing) {
    await sb.from('mistake_records').update({
      type:                mistakeType,
      last_encountered_at: new Date().toISOString(),
      next_review_at:      nextReviewAt,
      review_count:        ((existing as Record<string, number>).review_count ?? 0) + 1,
      consecutive_correct: 0,
      is_solved:           false,
    }).eq('student_id', studentId).eq('question_id', questionId)
  } else {
    await sb.from('mistake_records').insert({
      id:                  crypto.randomUUID(),
      student_id:          studentId,
      question_id:         questionId,
      subject_code:        subjectCode,
      topic_id:            topicId,
      type:                mistakeType,
      last_encountered_at: new Date().toISOString(),
      next_review_at:      nextReviewAt,
      review_count:        1,
      consecutive_correct: 0,
      is_solved:           false,
    })
  }
}

interface OpenMistake { id: string; consecutive_correct: number | null; last_encountered_at: string }

/**
 * Yanlış defterindeki soru doğru çözülünce: ilk doğru işaretlenir, başka bir gün yeniden doğru çözülünce kapanır.
 * Yeniden yanlış yapılırsa recordMistake kaydı tekrar açar.
 */
export function splitReviewed(open: OpenMistake[], now = new Date()): { first: string[]; solved: string[] } {
  const isFirst = (m: OpenMistake) => !m.consecutive_correct
  return {
    first: open.filter(isFirst).map((m) => m.id),
    solved: open.filter((m) => !isFirst(m) && new Date(m.last_encountered_at).toDateString() !== now.toDateString()).map((m) => m.id),
  }
}

export async function recordCorrectReviews(studentId: string, questionIds: string[]): Promise<void> {
  if (!questionIds.length) return
  const { data } = await sb
    .from('mistake_records')
    .select('id, consecutive_correct, last_encountered_at')
    .eq('student_id', studentId)
    .eq('is_solved', false)
    .in('question_id', questionIds)
  const { first, solved } = splitReviewed((data ?? []) as OpenMistake[])
  const now = new Date().toISOString()
  if (first.length) {
    await sb.from('mistake_records').update({
      consecutive_correct: 1,
      last_encountered_at: now,
      next_review_at: new Date(Date.now() + REVIEW_INTERVALS[1] * 24 * 60 * 60 * 1000).toISOString(),
    }).in('id', first)
  }
  if (solved.length) {
    await sb.from('mistake_records').update({ consecutive_correct: 2, last_encountered_at: now, is_solved: true }).in('id', solved)
  }
}

export interface ExamAnswerRecord {
  question: Question
  isCorrect: boolean
  timeSpentSeconds: number
  /** Oturumun son dakikalarında cevaplandı */
  late?: boolean
}

/** Deneme cevaplarını konu puanına ve yanlış defterine toplu işler, her cevabın teşhisini döndürür. Boş sorular gönderilmez. */
export async function recordExamAnswers(studentId: string, answers: ExamAnswerRecord[]): Promise<ReviewItem[]> {
  if (!answers.length) return []
  const mastery = new Map((await studentRepository.getAllTopicMastery(studentId)).map((m) => [m.topicId, m]))
  const before = new Map([...mastery].map(([id, m]): [string, TopicStat] => [id, { total: m.totalAttempts, correct: m.correctAttempts }]))
  const changed = new Set<string>()
  for (const { question: q, isCorrect } of answers) {
    if (!q.topicId) continue
    mastery.set(q.topicId, nextTopicMastery(mastery.get(q.topicId), studentId, q.topicId, q.subjectCode, isCorrect))
    changed.add(q.topicId)
  }
  const wrong = answers.filter((a) => !a.isCorrect)
  const [types] = await Promise.all([
    recordMistakes(studentId, wrong, before),
    studentRepository.saveTopicMasteries([...changed].map((id) => mastery.get(id)!)),
    recordCorrectReviews(studentId, answers.filter((a) => a.isCorrect).map((a) => a.question.id)),
  ])
  return answers.map(({ question: q, isCorrect }) => ({ questionId: q.id, topicId: q.topicId, isCorrect, type: types.get(q.id) }))
}

async function recordMistakes(studentId: string, wrong: ExamAnswerRecord[], before: Map<string, TopicStat>): Promise<Map<string, MistakeType>> {
  const types = new Map<string, MistakeType>()
  if (!wrong.length) return types
  const { data } = await sb
    .from('mistake_records')
    .select('id, question_id, review_count')
    .eq('student_id', studentId)
    .in('question_id', wrong.map((w) => w.question.id))
  const existing = new Map(((data ?? []) as Array<{ id: string; question_id: string; review_count: number | null }>).map((r) => [r.question_id, r]))
  for (const { question: q, timeSpentSeconds, late } of wrong) {
    const signal: AnswerSignal = { questionId: q.id, topicId: q.topicId, subjectCode: q.subjectCode, isCorrect: false, seconds: timeSpentSeconds, awaySeconds: 0, hinted: false, rushLimit: rushLimit(q) }
    types.set(q.id, diagnoseMistake(signal, { topic: q.topicId ? before.get(q.topicId) : undefined, wrongBefore: existing.has(q.id), late }).type)
  }
  const row = ({ question: q }: ExamAnswerRecord) => ({
    id:                  existing.get(q.id)?.id ?? crypto.randomUUID(),
    student_id:          studentId,
    question_id:         q.id,
    subject_code:        q.subjectCode,
    topic_id:            q.topicId ?? '',
    type:                types.get(q.id)!,
    last_encountered_at: new Date().toISOString(),
    next_review_at:      new Date(Date.now() + REVIEW_INTERVALS[0] * 24 * 60 * 60 * 1000).toISOString(),
    review_count:        (existing.get(q.id)?.review_count ?? 0) + 1,
    consecutive_correct: 0,
    is_solved:           false,
  })
  // Konusu olmayan sorular ayrı yazılır; biri kaydedilemezse diğerleri etkilenmesin
  for (const group of [wrong.filter((w) => w.question.topicId), wrong.filter((w) => !w.question.topicId)]) {
    if (group.length) await sb.from('mistake_records').upsert(group.map(row))
  }
  return types
}

/**
 * Bugün tekrar edilmesi gereken (nextReviewAt <= now) konu ustalıklarını döndürür.
 */
export async function getDueReviewTopics(studentId: string, nowMs = Date.now()): Promise<TopicMastery[]> {
  const all = await studentRepository.getAllTopicMastery(studentId)
  return all
    .filter((m) => m.nextReviewAt > 0 && m.nextReviewAt <= nowMs)
    .sort((a, b) => a.score - b.score || a.nextReviewAt - b.nextReviewAt)
}
