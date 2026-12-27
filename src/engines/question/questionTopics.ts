import TOPICS from '@data/questionTopics.json'
import type { Question } from '@core/types'

const topics = TOPICS as Record<string, string | null>

/** Hazır soru dosyalarındaki eski konu etiketleri yerine elle denetlenmiş etiketleri koyar (question_topics.sql ile aynı liste). */
export function withCorrectTopics(questions: Question[]): Question[] {
  return questions.map((q) => (q.id in topics ? { ...q, topicId: (topics[q.id] ?? undefined) as Question['topicId'] } : q))
}
