import { db } from './db'
import type { IQuestionRepository, QuestionFilter } from '@storage/interfaces/IQuestionRepository'
import type { Question, SubjectCode, Grade } from '@core/types'
import { isQuestionApproved } from '@engines/question/QuestionQuality'

export class IndexedDBQuestionRepository implements IQuestionRepository {
  async getById(id: string): Promise<Question | undefined> {
    return db.questions.get(id)
  }

  async getByIds(ids: string[]): Promise<Question[]> {
    return db.questions.where('id').anyOf(ids).toArray()
  }

  async getFiltered(filter: QuestionFilter): Promise<Question[]> {
    let collection = db.questions.toCollection()

    if (filter.onlyApproved !== false) {
      collection = db.questions.where('reviewStatus').equals('approved')
    }

    if (filter.subjectCode) {
      collection = db.questions.where('subjectCode').equals(filter.subjectCode)
    }

    if (filter.grade) {
      collection = db.questions.where('grade').equals(filter.grade)
    }

    if (filter.topicId) {
      collection = db.questions.where('topicId').equals(filter.topicId)
    }

    const results = await collection.toArray()

    return results
      .filter((q) => {
        if (filter.onlyApproved !== false && !isQuestionApproved(q)) return false
        if (filter.difficulty) {
          const difficulties = Array.isArray(filter.difficulty)
            ? filter.difficulty
            : [filter.difficulty]
          if (!difficulties.includes(q.difficulty)) return false
        }
        if (filter.type) {
          const types = Array.isArray(filter.type) ? filter.type : [filter.type]
          if (!types.includes(q.type)) return false
        }
        if (filter.excludeIds?.includes(q.id)) return false
        if (filter.search) {
          const s = filter.search.toLowerCase()
          if (!q.content.text.toLowerCase().includes(s)) return false
        }
        return true
      })
      .slice(filter.offset ?? 0, (filter.offset ?? 0) + (filter.limit ?? 9999))
  }

  async count(filter: QuestionFilter): Promise<number> {
    const results = await this.getFiltered({ ...filter, limit: undefined, offset: undefined })
    return results.length
  }

  async save(question: Question): Promise<void> {
    await db.questions.put(question)
  }

  async saveBatch(questions: Question[]): Promise<void> {
    await db.questions.bulkPut(questions)
  }

  async update(id: string, patch: Partial<Question>): Promise<void> {
    await db.questions.update(id, { ...patch, updatedAt: Date.now() })
  }

  async delete(id: string): Promise<void> {
    await db.questions.delete(id)
  }

  async getByTopic(topicId: string, limit = 50): Promise<Question[]> {
    return db.questions
      .where('topicId')
      .equals(topicId)
      .filter((q) => isQuestionApproved(q))
      .limit(limit)
      .toArray()
  }

  async getBySubject(subjectCode: SubjectCode, grade: Grade, limit = 100): Promise<Question[]> {
    return db.questions
      .where('[subjectCode+grade]')
      .equals([subjectCode, grade])
      .filter((q) => q.reviewStatus === 'approved')
      .limit(limit)
      .toArray()
  }

  async getForAdaptive(
    _studentId: string,
    subjectCode: SubjectCode,
    count: number,
    excludeIds: string[] = []
  ): Promise<Question[]> {
    const all = await db.questions
      .where('subjectCode')
      .equals(subjectCode)
      .filter((q) => q.reviewStatus === 'approved' && !excludeIds.includes(q.id))
      .toArray()

    // Shuffle and return count
    for (let i = all.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[all[i], all[j]] = [all[j], all[i]]
    }

    return all.slice(0, count)
  }

  async search(query: string, limit = 20): Promise<Question[]> {
    const q = query.toLowerCase()
    return db.questions
      .filter((question) => question.content.text.toLowerCase().includes(q))
      .limit(limit)
      .toArray()
  }

  async getTotalCount(): Promise<number> {
    return db.questions.count()
  }
}

export const questionRepository = new IndexedDBQuestionRepository()
