import { supabase as _supabase } from '@storage/supabase/client'
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const sb = _supabase as any
import { studentRepository } from '@storage/supabase/SupabaseStudentRepository'
import type { TopicMastery, SubjectCode, MistakeType } from '@core/types'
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

export async function updateTopicMastery(
  studentId: string,
  topicId: string,
  subjectCode: SubjectCode,
  isCorrect: boolean
): Promise<TopicMastery> {
  const existing = await studentRepository.getTopicMastery(studentId, topicId)

  if (!existing) {
    const newMastery: TopicMastery = {
      id: crypto.randomUUID(),
      studentId,
      topicId,
      subjectCode,
      score: isCorrect ? 15 : 0,
      level: 'beginner',
      totalAttempts: 1,
      correctAttempts: isCorrect ? 1 : 0,
      lastStudiedAt: Date.now(),
      nextReviewAt: Date.now() + REVIEW_INTERVALS[0] * 24 * 60 * 60 * 1000,
      reviewIntervalDays: REVIEW_INTERVALS[0],
      updatedAt: Date.now(),
    }
    newMastery.level = getMasteryLevel(newMastery.score)
    await studentRepository.saveTopicMastery(newMastery)
    return newMastery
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

  const updated: TopicMastery = {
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

/**
 * Bugün tekrar edilmesi gereken (nextReviewAt <= now) konu ustalıklarını döndürür.
 */
export async function getDueReviewTopics(studentId: string, nowMs = Date.now()): Promise<TopicMastery[]> {
  const all = await studentRepository.getAllTopicMastery(studentId)
  return all
    .filter((m) => m.nextReviewAt > 0 && m.nextReviewAt <= nowMs)
    .sort((a, b) => a.score - b.score || a.nextReviewAt - b.nextReviewAt)
}
