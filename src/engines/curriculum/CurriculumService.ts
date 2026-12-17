import { supabase as _supabase } from '@storage/supabase/client'
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const supabase = _supabase as any
import type { Subject, Unit, Topic, Grade, SubjectCode } from '@core/types'
import { CURRICULUM_DATA } from '@data/curriculum'

export class CurriculumService {
  async initialize(): Promise<void> {
    // Supabase'de kaç konu var?
    const { count } = await supabase
      .from('topics').select('*', { count: 'exact', head: true })

    const expectedTopics = CURRICULUM_DATA.reduce((sum, g) =>
      sum + g.subjects.reduce((s2, sub) =>
        s2 + sub.units.reduce((s3, u) => s3 + u.topics.length, 0), 0), 0)

    if ((count ?? 0) >= expectedTopics) return
    await this.seedCurriculum()
  }

  private async seedCurriculum(): Promise<void> {
    console.log('[CurriculumService] Müfredat Supabase\'e yükleniyor...')
    const allSubjects: Record<string, unknown>[] = []
    const allUnits:    Record<string, unknown>[] = []
    const allTopics:   Record<string, unknown>[] = []
    const allOutcomes: Record<string, unknown>[] = []

    for (const gradeData of CURRICULUM_DATA) {
      for (const subjectData of gradeData.subjects) {
        const subjectId = `${gradeData.grade}-${subjectData.code}`
        allSubjects.push({
          id:            subjectId,
          grade:         gradeData.grade,
          code:          subjectData.code,
          name:          subjectData.name,
          short_name:    subjectData.shortName ?? null,
          color:         subjectData.color ?? null,
          icon:          subjectData.icon ?? null,
          is_lgs_subject: subjectData.isLGSSubject ?? false,
          order:         subjectData.order ?? 0,
        })

        for (const [ui, unitData] of subjectData.units.entries()) {
          const unitId = `${subjectId}-u${ui + 1}`
          allUnits.push({ id: unitId, subject_id: subjectId, name: unitData.name, order: ui + 1 })

          for (const [ti, topicData] of unitData.topics.entries()) {
            const topicId = `${unitId}-t${ti + 1}`
            allTopics.push({ id: topicId, unit_id: unitId, name: topicData.name, order: ti + 1 })

            for (const [oi, outcome] of (topicData.outcomes ?? []).entries()) {
              allOutcomes.push({
                id:          `${topicId}-o${oi + 1}`,
                topic_id:    topicId,
                code:        topicData.outcomeCodes?.[oi] ?? `${subjectData.code.toUpperCase()}.${gradeData.grade}.${ui + 1}.${ti + 1}.${oi + 1}`,
                description: outcome,
              })
            }
          }
        }
      }
    }

    // Upsert sırayla (FK bağımlılıkları nedeniyle)
    await supabase.from('subjects').upsert(allSubjects)
    await supabase.from('units').upsert(allUnits)
    await supabase.from('topics').upsert(allTopics)
    if (allOutcomes.length) await supabase.from('outcomes').upsert(allOutcomes)
    console.log('[CurriculumService] Müfredat yüklendi.')
  }

  async getSubjectsForGrade(grade: Grade): Promise<Subject[]> {
    const { data } = await supabase
      .from('subjects').select('*').eq('grade', grade).order('order')
    return (data ?? []).map(this.rowToSubject)
  }

  async getUnitsForSubject(subjectId: string): Promise<Unit[]> {
    const { data } = await supabase
      .from('units').select('*').eq('subject_id', subjectId).order('order')
    return (data ?? []).map(this.rowToUnit)
  }

  async getTopicsForUnit(unitId: string): Promise<Topic[]> {
    const { data } = await supabase
      .from('topics').select('*').eq('unit_id', unitId).order('order')
    return (data ?? []).map(this.rowToTopic)
  }

  async getTopicsForSubject(subjectId: string): Promise<Topic[]> {
    const units = await this.getUnitsForSubject(subjectId)
    const all: Topic[] = []
    for (const unit of units) {
      all.push(...await this.getTopicsForUnit(unit.id))
    }
    return all
  }

  async getTopicById(topicId: string): Promise<Topic | undefined> {
    const { data } = await supabase.from('topics').select('*').eq('id', topicId).single()
    return data ? this.rowToTopic(data) : undefined
  }

  async getAllTopicsFlat(grade: Grade): Promise<Array<Topic & { subjectCode: SubjectCode; unitName: string }>> {
    const subjects = await this.getSubjectsForGrade(grade)
    const result: Array<Topic & { subjectCode: SubjectCode; unitName: string }> = []
    for (const subject of subjects) {
      const units = await this.getUnitsForSubject(subject.id)
      for (const unit of units) {
        const topics = await this.getTopicsForUnit(unit.id)
        for (const topic of topics) {
          result.push({ ...topic, subjectCode: subject.code, unitName: unit.name })
        }
      }
    }
    return result
  }

  private rowToSubject(row: Record<string, unknown>): Subject {
    return {
      id:           row.id as string,
      gradeId:      `grade-${row.grade}`,
      grade:        row.grade as Grade,
      code:         row.code as SubjectCode,
      name:         row.name as string,
      shortName:    (row.short_name as string) ?? '',
      color:        (row.color as string) ?? '#6366f1',
      icon:         (row.icon as string) ?? '📚',
      isLGSSubject: (row.is_lgs_subject as boolean) ?? false,
      order:        (row.order as number) ?? 0,
    }
  }

  private rowToUnit(row: Record<string, unknown>): Unit {
    return {
      id:        row.id as string,
      subjectId: row.subject_id as string,
      name:      row.name as string,
      order:     (row.order as number) ?? 0,
    }
  }

  private rowToTopic(row: Record<string, unknown>): Topic {
    return {
      id:       row.id as string,
      unitId:   row.unit_id as string,
      name:     row.name as string,
      order:    (row.order as number) ?? 0,
      outcomes: [],
    }
  }
}

export const curriculumService = new CurriculumService()
