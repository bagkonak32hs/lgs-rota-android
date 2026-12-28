import TOPICS from '@data/questionTopics.json'
import type { Grade, Question } from '@core/types'

const topics = TOPICS as Record<string, string | null>

/** Konusu 7. ve 8. sınıf programında olmayan sorular; sınıf 0 yeni testlere girmez, eski sonuçlarda görünür (curriculum_7_8.sql ile aynı liste). */
export const OFF_CURRICULUM_IDS = new Set([
  'lgs-mat-004', 'lgs-mat-005', 'q-mat-003', 'lgs-mat-016', 'lgs-mat-009', 'lgs-mat-019',
  'q-mat-018', 'lgs-fen-001', 'q-fen-001', 'lgs-fen-006', 'lgs-fen-005', 'q-fen-005',
  'lgs-fen-010', 'q-fen-7-001',
])

/** Hazır soru dosyalarındaki eski konu etiketleri yerine elle denetlenmiş etiketleri koyar (question_topics.sql ile aynı liste). */
export function withCorrectTopics(questions: Question[]): Question[] {
  return questions.map((q) => {
    if (OFF_CURRICULUM_IDS.has(q.id)) return { ...q, topicId: (topics[q.id] ?? q.topicId) as Question['topicId'], grade: 0 as Grade }
    if (!(q.id in topics)) return q
    const topicId = topics[q.id]
    return { ...q, topicId: (topicId ?? undefined) as Question['topicId'], ...(topicId ? { grade: Number(topicId[0]) as Grade } : {}) }
  })
}
