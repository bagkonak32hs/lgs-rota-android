import { supabase as _supabase } from './client'
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const supabase = _supabase as any
import type { IQuestionRepository, QuestionFilter } from '@storage/interfaces/IQuestionRepository'
import type { Question, SubjectCode, Grade } from '@core/types'
import { isQuestionApproved } from '@engines/question/QuestionQuality'

// Supabase satırı → uygulama Question tipi
function rowToQuestion(row: Record<string, unknown>): Question {
  return {
    id: row.id as string,
    content: {
      text: row.content_text as string,
      imageUrl: (row.content_image as string) ?? undefined,
    },
    options: row.options as Question['options'],
    correctAnswer: row.correct_answer as string,
    subjectCode: row.subject_code as SubjectCode,
    grade: row.grade as Grade,
    topicId: (row.topic_id as string) ?? undefined,
    difficulty: (row.difficulty as Question['difficulty']) ?? 'medium',
    reviewStatus: 'approved' as const,
    source: (row.source as string) ?? undefined,
    tags: (row.tags as string[]) ?? [],
    explanation: (row.explanation as string) ?? undefined,
    solution: rowToSolution(row.explanation),
    pageImageUrl: (row.page_image_url as string) ?? undefined,
    createdAt: row.created_at ? new Date(row.created_at as string).getTime() : Date.now(),
    updatedAt: Date.now(),
    type: 'multiple_choice' as const,
  } as unknown as Question
}

/** "LGS 2022 … Soru 1" gibi yalnızca kaynağı yazan kayıtlar çözüm sayılmaz. */
function rowToSolution(explanation: unknown): Question['solution'] | undefined {
  const text = typeof explanation === 'string' ? explanation.trim() : ''
  return text && !/^LGS \d{4}\b.*Soru \d+$/.test(text) ? ({ explanation: text } as Question['solution']) : undefined
}

// Uygulama Question tipi → Supabase satırı
function questionToRow(q: Question) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const qa = q as any
  return {
    id: q.id,
    subject_code: q.subjectCode,
    grade: q.grade,
    topic_id: (q as unknown as Record<string, unknown>).topicId ?? null,
    difficulty: q.difficulty ?? 'medium',
    content_text: q.content.text,
    content_image: qa.content?.imageUrl ?? null,
    options: q.options,
    correct_answer: typeof q.correctAnswer === 'string' ? q.correctAnswer : (q.correctAnswer as string[])[0],
    explanation: qa.explanation ?? q.solution?.explanation ?? null,
    source: qa.source ?? q.metadata?.source ?? null,
    tags: (q as unknown as Record<string, unknown>).tags as string[] ?? [],
    page_image_url: qa.pageImageUrl ?? null,
  }
}

export class SupabaseQuestionRepository implements IQuestionRepository {
  async getById(id: string): Promise<Question | undefined> {
    const { data } = await supabase.from('questions').select('*').eq('id', id).single()
    return data ? rowToQuestion(data) : undefined
  }

  async getByIds(ids: string[]): Promise<Question[]> {
    const { data } = await supabase.from('questions').select('*').in('id', ids)
    return (data ?? []).map(rowToQuestion)
  }

  async getFiltered(filter: QuestionFilter): Promise<Question[]> {
    let query = supabase.from('questions').select('*')

    if (filter.subjectCode) query = query.eq('subject_code', filter.subjectCode)
    if (filter.grade)       query = query.eq('grade', filter.grade)
    if (filter.topicId)     query = query.eq('topic_id', filter.topicId)
    if (filter.difficulty) {
      const difficulties = Array.isArray(filter.difficulty) ? filter.difficulty : [filter.difficulty]
      query = query.in('difficulty', difficulties)
    }
    if (filter.excludeIds?.length) query = query.not('id', 'in', `(${filter.excludeIds.join(',')})`)
    if (filter.search) query = query.ilike('content_text', `%${filter.search}%`)

    const limit  = filter.limit  ?? 200
    const offset = filter.offset ?? 0
    query = query.range(offset, offset + limit - 1)

    const { data } = await query
    const mapped = (data ?? []).map(rowToQuestion)
    return filter.onlyApproved === false ? mapped : mapped.filter(isQuestionApproved)
  }

  async count(filter: QuestionFilter): Promise<number> {
    if (filter.topicId) {
      // Konuda gerçekten çözülebilen sorular: karantinadakiler testte çıkmaz, sayılmaz
      const { data } = await supabase.from('questions').select('id').eq('topic_id', filter.topicId)
      return ((data ?? []) as Array<{ id: string }>).filter((r) => isQuestionApproved({ id: r.id, reviewStatus: 'approved' } as Question)).length
    }
    let query = supabase.from('questions').select('*', { count: 'exact', head: true })
    if (filter.subjectCode) query = query.eq('subject_code', filter.subjectCode)
    if (filter.grade)       query = query.eq('grade', filter.grade)
    const { count } = await query
    return count ?? 0
  }

  async save(question: Question): Promise<void> {
    await supabase.from('questions').upsert(questionToRow(question))
  }

  async saveBatch(questions: Question[]): Promise<void> {
    // Deduplicate by id — same id in multiple data files causes ON CONFLICT error within a single chunk
    const seen = new Set<string>()
    const unique = questions.filter(q => { if (seen.has(q.id)) return false; seen.add(q.id); return true })
    const rows = unique.map(questionToRow)
    for (let i = 0; i < rows.length; i += 500) {
      const { error } = await supabase.from('questions').upsert(rows.slice(i, i + 500))
      if (error) throw new Error(error.message)
    }
  }

  async update(id: string, patch: Partial<Question>): Promise<void> {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const pa = patch as any
    const row: Record<string, unknown> = {}
    if (patch.content?.text)    row.content_text  = patch.content.text
    if (pa.content?.imageUrl)   row.content_image = pa.content.imageUrl
    if (patch.difficulty)       row.difficulty     = patch.difficulty
    if (pa.explanation)         row.explanation    = pa.explanation
    if (pa.tags)                row.tags           = pa.tags
    await supabase.from('questions').update(row).eq('id', id)
  }

  async delete(id: string): Promise<void> {
    await supabase.from('questions').delete().eq('id', id)
  }

  async getByTopic(topicId: string, limit = 50): Promise<Question[]> {
    const { data } = await supabase
      .from('questions').select('*')
      .eq('topic_id', topicId)
      .limit(limit)
    return (data ?? []).map(rowToQuestion).filter(isQuestionApproved)
  }

  async getBySubject(subjectCode: SubjectCode, grade: Grade, limit = 100): Promise<Question[]> {
    const { data } = await supabase
      .from('questions').select('*')
      .eq('subject_code', subjectCode)
      .eq('grade', grade)
      .limit(limit)
    return (data ?? []).map(rowToQuestion).filter(isQuestionApproved)
  }

  async getForAdaptive(
    _studentId: string,
    subjectCode: SubjectCode,
    count: number,
    excludeIds: string[] = []
  ): Promise<Question[]> {
    let query = supabase
      .from('questions').select('*')
      .eq('subject_code', subjectCode)
      .limit(count * 3) // fazla çek, karıştır, kes

    if (excludeIds.length) {
      query = query.not('id', 'in', `(${excludeIds.join(',')})`)
    }

    const { data } = await query
    const all = (data ?? []).map(rowToQuestion).filter(isQuestionApproved)

    // Karıştır
    for (let i = all.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[all[i], all[j]] = [all[j], all[i]]
    }

    return all.slice(0, count)
  }

  async search(query: string, limit = 20): Promise<Question[]> {
    const { data } = await supabase
      .from('questions').select('*')
      .ilike('content_text', `%${query}%`)
      .limit(limit)
    return (data ?? []).map(rowToQuestion).filter(isQuestionApproved)
  }

  async getTotalCount(): Promise<number> {
    const { count } = await supabase
      .from('questions').select('*', { count: 'exact', head: true })
    return count ?? 0
  }
}

export const questionRepository = new SupabaseQuestionRepository()
