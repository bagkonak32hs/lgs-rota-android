import { studentRepository } from '@storage/supabase/SupabaseStudentRepository'
import { questionRepository } from '@storage/supabase/SupabaseQuestionRepository'
import { curriculumService } from '@engines/curriculum/CurriculumService'
import { gamificationService } from '@engines/gamification/GamificationService'
import type { StudentProfile } from '@core/types'
import { SAMPLE_QUESTIONS } from '@data/sampleQuestions'
import { LGS_QUESTIONS } from '@data/lgsQuestions'
import { LGS_REAL_QUESTIONS } from '@data/lgsRealQuestions'
import { useStudentStore } from '@app/stores/studentStore'
import { useAppStore } from '@app/stores/appStore'
import { supabase as _supabase } from '@storage/supabase/client'
const _sb = _supabase as any

const ALL_QUESTIONS = [...SAMPLE_QUESTIONS, ...LGS_QUESTIONS, ...LGS_REAL_QUESTIONS]

export class StudentService {
  async initializeApp(): Promise<void> {
    await curriculumService.initialize()
    await this.seedQuestionsIfNeeded()
  }

  private async seedQuestionsIfNeeded(): Promise<void> {
    const count = await questionRepository.getTotalCount()
    if (count >= ALL_QUESTIONS.length) return
    console.log(`[Seed] ${count} soru var, ${ALL_QUESTIONS.length} yükleniyor...`)
    await questionRepository.saveBatch(ALL_QUESTIONS)
    console.log('[Seed] Sorular Supabase\'e yüklendi.')
  }

  async loginStudent(studentId: string): Promise<void> {
    const profile = await studentRepository.getById(studentId)
    if (!profile) throw new Error(`Student not found: ${studentId}`)

    const [stats, streak, dailyTask, weeklyTask] = await Promise.all([
      gamificationService.getOrCreateStats(studentId),
      studentRepository.getStreak(studentId),
      gamificationService.getOrCreateDailyTask(studentId, profile.grade),
      gamificationService.getOrCreateWeeklyTask(studentId, profile.grade),
    ])

    const { setStudentData } = useStudentStore.getState()
    setStudentData({ profile, stats, streak, todayTask: dailyTask, weeklyTask })
    useAppStore.getState().setCurrentStudentId(studentId)
  }

  async createStudent(name: string, grade: 7 | 8): Promise<StudentProfile> {
    const { createDefaultStudentProfile } = await import('@engines/gamification/levels')
    const profile = createDefaultStudentProfile(name, grade)
    await studentRepository.save(profile)
    await gamificationService.getOrCreateStats(profile.id)
    await gamificationService.getOrCreateDailyTask(profile.id, grade)
    return profile
  }

  /** Supabase Auth ile kayıt olan öğrenci için — önce app_users'a kayıt, sonra student profili oluşturur */
  async createStudentWithAuth(name: string, grade: 7 | 8, userId: string, email: string): Promise<StudentProfile> {
    // 1. app_users'a kaydet (metadata amaçlı — FK artık auth.users.id referans alıyor)
    // Email çakışması olabilir (farklı auth yöntemiyle önceki kayıt) — engelleme
    await _sb.from('app_users').upsert(
      { id: userId, email, role: 'student' },
      { onConflict: 'id' }
    ).then(({ error }: { error: unknown }) => {
      if (error) console.warn('[app_users upsert]', (error as { message?: string })?.message)
    })

    // 2. Öğrenci profili oluştur
    const { createDefaultStudentProfile } = await import('@engines/gamification/levels')
    const profile = { ...createDefaultStudentProfile(name, grade), userId }
    const { error } = await _sb.from('students').upsert({
      id: profile.id,
      user_id: userId,
      name: profile.name,
      grade: profile.grade,
      avatar: typeof profile.avatar === 'string' ? profile.avatar : JSON.stringify(profile.avatar ?? null),
      xp: 0, level: 1, streak: 0,
      last_active_at: new Date().toISOString(),
      settings: {},
    }, { onConflict: 'id' })

    if (error) throw new Error(`Öğrenci kaydedilemedi: ${error.message}`)

    await gamificationService.getOrCreateStats(profile.id)
    await gamificationService.getOrCreateDailyTask(profile.id, grade)
    return profile
  }

  async getAllProfiles(): Promise<StudentProfile[]> {
    return studentRepository.getAll()
  }

  async getProfile(studentId: string): Promise<StudentProfile | undefined> {
    return studentRepository.getById(studentId)
  }

  async updateProfile(studentId: string, updates: Partial<StudentProfile>): Promise<void> {
    await studentRepository.update(studentId, updates)
    const profile = await studentRepository.getById(studentId)
    if (profile) {
      useStudentStore.getState().setStudentData({ profile })
    }
  }

  async deleteStudent(studentId: string): Promise<void> {
    await studentRepository.delete(studentId)
    const appStore = useAppStore.getState()
    if (appStore.currentStudentId === studentId) {
      appStore.setCurrentStudentId(null)
      useStudentStore.getState().reset()
    }
  }
}

export const studentService = new StudentService()
