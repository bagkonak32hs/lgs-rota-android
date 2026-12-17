import type { Level, StudentProfile, StudentStats, Grade } from '@core/types'

export const LEVELS: Level[] = [
  { number: 1, name: 'Çaylak', requiredXP: 0 },
  { number: 2, name: 'Başlangıç', requiredXP: 100 },
  { number: 3, name: 'Öğrenci', requiredXP: 300 },
  { number: 4, name: 'Çalışkan', requiredXP: 600 },
  { number: 5, name: 'Azimli', requiredXP: 1000 },
  { number: 6, name: 'Kararlı', requiredXP: 1500 },
  { number: 7, name: 'Deneyimli', requiredXP: 2200 },
  { number: 8, name: 'Usta', requiredXP: 3000 },
  { number: 9, name: 'Uzman', requiredXP: 4000 },
  { number: 10, name: 'Şampiyon', requiredXP: 5500 },
  { number: 11, name: 'Efsane', requiredXP: 7500 },
  { number: 12, name: 'LGS Ustası', requiredXP: 10000 },
]

export function getLevelForXP(totalXP: number): Level {
  let level = LEVELS[0]
  for (const l of LEVELS) {
    if (totalXP >= l.requiredXP) {
      level = l
    } else {
      break
    }
  }
  return level
}

export function getXPToNextLevel(totalXP: number): { current: number; required: number; next: Level | null } {
  const currentLevel = getLevelForXP(totalXP)
  const nextLevel = LEVELS.find((l) => l.number === currentLevel.number + 1) ?? null
  if (!nextLevel) {
    return { current: totalXP, required: 0, next: null }
  }
  return {
    current: totalXP - currentLevel.requiredXP,
    required: nextLevel.requiredXP - currentLevel.requiredXP,
    next: nextLevel,
  }
}

export function generateStudentId(): string {
  return crypto.randomUUID()
}

export function createDefaultStudentProfile(name: string, grade: Grade): StudentProfile {
  return {
    id: generateStudentId(),
    name,
    grade,
    dailyGoalMinutes: 30,
    avatar: {
      baseId: 'default',
      accessories: [],
      themeId: 'default',
    },
    onboardingCompleted: true,
    goal: grade === 8 ? 'lgs' : 'school',
    createdAt: Date.now(),
    updatedAt: Date.now(),
  }
}

export function createDefaultStudentStats(studentId: string): StudentStats {
  return {
    studentId,
    totalQuestions: 0,
    totalCorrect: 0,
    totalWrong: 0,
    totalEmpty: 0,
    accuracy: 0,
    totalStudySeconds: 0,
    averageTimePerQuestion: 0,
    currentLevel: 1,
    currentXP: 0,
    totalXP: 0,
    currentStreak: 0,
    longestStreak: 0,
    totalBadges: 0,
    subjectStats: [],
    updatedAt: Date.now(),
  }
}
