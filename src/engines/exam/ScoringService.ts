import type {
  ExamAttempt,
  ExamDefinition,
  ExamResult,
  SubjectResult,
  Question,
  SubjectCode,
} from '@core/types'

import { LGS_RULES } from '@core/config/examRules'

/**
 * LGS net formula: correct − (wrong / 3)
 * 3 yanlış 1 doğruyu götürür (resmi MEB LGS kuralı).
 */
export function calculateNet(correct: number, wrong: number): number {
  const raw = correct - wrong / LGS_RULES.WRONG_PENALTY_DIVISOR
  return Math.max(0, Math.round(raw * 100) / 100)
}

export function scoreExam(
  attempt: ExamAttempt,
  definition: ExamDefinition,
  questions: Question[]
): Omit<ExamResult, 'id' | 'attemptId' | 'studentId' | 'examDefinitionId' | 'percentile'> {
  const questionMap = new Map(questions.map((q) => [q.id, q]))

  let totalCorrect = 0
  let totalWrong = 0
  let totalEmpty = 0
  let totalTimeSeconds = 0

  const subjectMap = new Map<SubjectCode, SubjectResult>()

  for (const session of definition.sessions) {
    for (const sc of session.subjects) {
      if (!subjectMap.has(sc)) {
        subjectMap.set(sc, {
          subjectCode: sc,
          total: 0,
          correct: 0,
          wrong: 0,
          empty: 0,
          net: 0,
          percentage: 0,
          timeSpentSeconds: 0,
        })
      }
    }
  }

  for (const ans of attempt.answers) {
    const q = questionMap.get(ans.questionId)
    if (!q) continue

    const isSkipped = ans.isSkipped || !ans.selectedOption
    const correctAnswer = Array.isArray(q.correctAnswer) ? q.correctAnswer[0] : q.correctAnswer
    const isCorrect = !isSkipped && ans.selectedOption === correctAnswer
    const isWrong = !isSkipped && !isCorrect

    totalTimeSeconds += ans.timeSpentSeconds

    if (isSkipped) totalEmpty++
    else if (isCorrect) totalCorrect++
    else totalWrong++

    const sr = subjectMap.get(q.subjectCode)
    if (sr) {
      sr.total++
      if (isCorrect) sr.correct++
      else if (isWrong) sr.wrong++
      else sr.empty++
      sr.timeSpentSeconds += ans.timeSpentSeconds
    }
  }

  const totalQuestions = attempt.answers.length
  const netScore = calculateNet(totalCorrect, totalWrong)
  const rawScore = totalCorrect

  // Finalize subject results
  const subjectResults: SubjectResult[] = []
  for (const sr of subjectMap.values()) {
    sr.net = calculateNet(sr.correct, sr.wrong)
    sr.percentage = sr.total > 0 ? Math.round((sr.correct / sr.total) * 100) : 0
    subjectResults.push(sr)
  }

  const avgTime = totalQuestions > 0 ? Math.round(totalTimeSeconds / totalQuestions) : 0

  return {
    completedAt: Date.now(),
    totalQuestions,
    correct: totalCorrect,
    wrong: totalWrong,
    empty: totalEmpty,
    netScore,
    rawScore,
    subjectResults,
    topicResults: [],
    timeAnalysis: {
      totalSeconds: totalTimeSeconds,
      averagePerQuestion: avgTime,
      fastestQuestion: 0,
      slowestQuestion: 0,
      bySubject: {},
    },
    mistakeAnalysis: {
      byType: {} as Record<string, number>,
      bySubject: {},
      byDifficulty: {} as Record<string, number>,
    },
  }
}
