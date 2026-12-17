import type { StudentProfile, StudentStats, TopicMastery, StreakData } from '@core/types'

export interface IStudentRepository {
  getById(id: string): Promise<StudentProfile | undefined>
  getByUserId(userId: string): Promise<StudentProfile | undefined>
  getAll(): Promise<StudentProfile[]>
  save(profile: StudentProfile): Promise<void>
  update(id: string, patch: Partial<StudentProfile>): Promise<void>
  delete(id: string): Promise<void>

  getStats(studentId: string): Promise<StudentStats | undefined>
  saveStats(stats: StudentStats): Promise<void>

  getTopicMastery(studentId: string, topicId: string): Promise<TopicMastery | undefined>
  getAllTopicMastery(studentId: string): Promise<TopicMastery[]>
  saveTopicMastery(mastery: TopicMastery): Promise<void>

  getStreak(studentId: string): Promise<StreakData | undefined>
  saveStreak(streak: StreakData): Promise<void>
}
