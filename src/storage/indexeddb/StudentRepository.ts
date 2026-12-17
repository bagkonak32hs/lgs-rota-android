import { db } from './db'
import type { IStudentRepository } from '@storage/interfaces/IStudentRepository'
import type { StudentProfile, StudentStats, TopicMastery, StreakData } from '@core/types'

export class IndexedDBStudentRepository implements IStudentRepository {
  async getById(id: string): Promise<StudentProfile | undefined> {
    return db.studentProfiles.get(id)
  }

  async getByUserId(userId: string): Promise<StudentProfile | undefined> {
    return db.studentProfiles.where('userId').equals(userId).first()
  }

  async getAll(): Promise<StudentProfile[]> {
    return db.studentProfiles.toArray()
  }

  async save(profile: StudentProfile): Promise<void> {
    await db.studentProfiles.put(profile)
  }

  async update(id: string, patch: Partial<StudentProfile>): Promise<void> {
    await db.studentProfiles.update(id, { ...patch, updatedAt: Date.now() })
  }

  async delete(id: string): Promise<void> {
    await db.studentProfiles.delete(id)
  }

  async getStats(studentId: string): Promise<StudentStats | undefined> {
    return db.studentStats.get(studentId)
  }

  async saveStats(stats: StudentStats): Promise<void> {
    await db.studentStats.put(stats)
  }

  async getTopicMastery(studentId: string, topicId: string): Promise<TopicMastery | undefined> {
    return db.topicMastery
      .where('[studentId+topicId]')
      .equals([studentId, topicId])
      .first()
      .catch(() =>
        db.topicMastery
          .filter((m) => m.studentId === studentId && m.topicId === topicId)
          .first()
      )
  }

  async getAllTopicMastery(studentId: string): Promise<TopicMastery[]> {
    return db.topicMastery.where('studentId').equals(studentId).toArray()
  }

  async saveTopicMastery(mastery: TopicMastery): Promise<void> {
    await db.topicMastery.put(mastery)
  }

  async getStreak(studentId: string): Promise<StreakData | undefined> {
    return db.streakData.where('studentId').equals(studentId).first()
  }

  async saveStreak(streak: StreakData): Promise<void> {
    await db.streakData.put(streak)
  }
}

export const studentRepository = new IndexedDBStudentRepository()
