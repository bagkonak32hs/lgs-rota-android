import { supabase as _supabase } from '@storage/supabase/client'
import { studentRepository } from '@storage/supabase/SupabaseStudentRepository'
import type { StudentProfile } from '@core/types'
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const sb = _supabase as any

export interface BackupManifest {
  version: '2.0'
  appVersion: string
  createdAt: string
  studentId: string
  studentName: string
}

export interface BackupBundle {
  manifest: BackupManifest
  profiles: StudentProfile[]
  quizSessions: unknown[]
  studentAchievements: unknown[]
  xpLog: unknown[]
  topicMastery: unknown[]
  mistakeRecords: unknown[]
  favoriteQuestions: unknown[]
  studentSettings: unknown
}

export class BackupService {
  async exportBackup(studentId: string): Promise<string> {
    const profile = await studentRepository.getById(studentId)
    if (!profile) throw new Error('Profil bulunamadı')

    const [
      { data: quizSessions },
      { data: studentAchievements },
      { data: xpLog },
      { data: topicMastery },
      { data: mistakeRecords },
      { data: favoriteQuestions },
      { data: studentRow },
    ] = await Promise.all([
      sb.from('quiz_sessions').select('*').eq('student_id', studentId),
      sb.from('student_achievements').select('*').eq('student_id', studentId),
      sb.from('xp_log').select('*').eq('student_id', studentId),
      sb.from('topic_mastery').select('*').eq('student_id', studentId),
      sb.from('mistake_records').select('*').eq('student_id', studentId),
      sb.from('favorite_questions').select('*').eq('student_id', studentId),
      sb.from('students').select('settings, xp, level, streak').eq('id', studentId).single(),
    ])

    const bundle: BackupBundle = {
      manifest: {
        version: '2.0',
        appVersion: '2.0.0',
        createdAt: new Date().toISOString(),
        studentId,
        studentName: profile.name,
      },
      profiles: [profile],
      quizSessions: quizSessions ?? [],
      studentAchievements: studentAchievements ?? [],
      xpLog: xpLog ?? [],
      topicMastery: topicMastery ?? [],
      mistakeRecords: mistakeRecords ?? [],
      favoriteQuestions: favoriteQuestions ?? [],
      studentSettings: studentRow ?? {},
    }

    return JSON.stringify(bundle)
  }

  async importBackup(json: string): Promise<{ studentId: string; studentName: string }> {
    const bundle: BackupBundle = JSON.parse(json)
    if (bundle.manifest?.version !== '2.0') {
      throw new Error('Desteklenmeyen yedek formatı (v2.0 gerekli)')
    }

    const { studentId } = bundle.manifest

    await Promise.all([
      bundle.profiles?.length
        ? sb.from('students').upsert(bundle.profiles.map((p: StudentProfile) => ({
            id: p.id, name: p.name, grade: p.grade, avatar: p.avatar,
          })))
        : Promise.resolve(),
      bundle.quizSessions?.length
        ? sb.from('quiz_sessions').upsert(bundle.quizSessions)
        : Promise.resolve(),
      bundle.studentAchievements?.length
        ? sb.from('student_achievements').upsert(bundle.studentAchievements)
        : Promise.resolve(),
      bundle.xpLog?.length
        ? sb.from('xp_log').upsert(bundle.xpLog)
        : Promise.resolve(),
      bundle.topicMastery?.length
        ? sb.from('topic_mastery').upsert(bundle.topicMastery)
        : Promise.resolve(),
      bundle.mistakeRecords?.length
        ? sb.from('mistake_records').upsert(bundle.mistakeRecords)
        : Promise.resolve(),
      bundle.favoriteQuestions?.length
        ? sb.from('favorite_questions').upsert(bundle.favoriteQuestions)
        : Promise.resolve(),
    ])

    if (bundle.studentSettings) {
      const s = bundle.studentSettings as Record<string, unknown>
      await sb.from('students').update({
        settings: s.settings,
        xp: s.xp ?? 0,
        level: s.level ?? 1,
        streak: s.streak ?? 0,
      }).eq('id', studentId)
    }

    return { studentId: bundle.manifest.studentId, studentName: bundle.manifest.studentName }
  }

  downloadFile(content: string, filename: string): void {
    const blob = new Blob([content], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    a.click()
    URL.revokeObjectURL(url)
  }
}

export const backupService = new BackupService()
