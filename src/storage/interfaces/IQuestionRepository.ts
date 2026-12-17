import type { Question, SubjectCode, Difficulty, Grade, QuestionType } from '@core/types'

export interface QuestionFilter {
  subjectCode?: SubjectCode
  grade?: Grade
  topicId?: string
  unitId?: string
  difficulty?: Difficulty | Difficulty[]
  type?: QuestionType | QuestionType[]
  tags?: string[]
  skills?: string[]
  excludeIds?: string[]
  onlyApproved?: boolean
  search?: string
  limit?: number
  offset?: number
}

export interface IQuestionRepository {
  getById(id: string): Promise<Question | undefined>
  getByIds(ids: string[]): Promise<Question[]>
  getFiltered(filter: QuestionFilter): Promise<Question[]>
  count(filter: QuestionFilter): Promise<number>
  save(question: Question): Promise<void>
  saveBatch(questions: Question[]): Promise<void>
  update(id: string, patch: Partial<Question>): Promise<void>
  delete(id: string): Promise<void>
  getByTopic(topicId: string, limit?: number): Promise<Question[]>
  getBySubject(subjectCode: SubjectCode, grade: Grade, limit?: number): Promise<Question[]>
  getForAdaptive(
    studentId: string,
    subjectCode: SubjectCode,
    count: number,
    excludeIds?: string[]
  ): Promise<Question[]>
  search(query: string, limit?: number): Promise<Question[]>
  getTotalCount(): Promise<number>
}
