import Dexie, { type Table } from 'dexie'
import type {
  User,
  StudentProfile,
  ParentProfile,
  Subject,
  Unit,
  Topic,
  LearningOutcome,
  Question,
  QuestionImage,
  ExamDefinition,
  ExamAttempt,
  ExamResult,
  QuizAttempt,
  QuizAnswer,
  MistakeRecord,
  FavoriteQuestion,
  TopicMastery,
  StudySession,
  XPTransaction,
  Level,
  Badge,
  StudentBadge,
  StreakData,
  DailyTask,
  WeeklyTask,
  StudentStats,
  LicenseActivation,
  ContentManifest,
} from '@core/types'

// Lightweight settings record
interface AppSetting {
  key: string
  value: unknown
  updatedAt: number
}

// License storage (separate from server response)
interface StoredLicense {
  id: string
  raw: string
  activationId: string
  expiresAt: number
  lastValidatedAt: number
  lastSeenAt: number
  machineId: string
}

// Sync state tracking
interface SyncState {
  tableName: string
  lastSyncedAt: number
  version: number
}

// Question report from student
interface QuestionReport {
  id: string
  questionId: string
  studentId: string
  type: string
  note?: string
  createdAt: number
  synced: boolean
}

// Content version tracking
interface ContentVersion {
  id: string
  version: string
  hash: string
  installedAt: number
  source: string
}

export class LGSDatabase extends Dexie {
  // User management
  users!: Table<User>
  studentProfiles!: Table<StudentProfile>
  parentProfiles!: Table<ParentProfile>

  // Curriculum
  subjects!: Table<Subject>
  units!: Table<Unit>
  topics!: Table<Topic>
  learningOutcomes!: Table<LearningOutcome>

  // Questions
  questions!: Table<Question>
  questionImages!: Table<QuestionImage>

  // Exams
  examDefinitions!: Table<ExamDefinition>
  examAttempts!: Table<ExamAttempt>
  examResults!: Table<ExamResult>

  // Quiz
  quizAttempts!: Table<QuizAttempt>
  quizAnswers!: Table<QuizAnswer>

  // Progress
  mistakeRecords!: Table<MistakeRecord>
  favoriteQuestions!: Table<FavoriteQuestion>
  topicMastery!: Table<TopicMastery>
  studySessions!: Table<StudySession>

  // Gamification
  xpTransactions!: Table<XPTransaction>
  levels!: Table<Level>
  badges!: Table<Badge>
  studentBadges!: Table<StudentBadge>
  streakData!: Table<StreakData>
  dailyTasks!: Table<DailyTask>
  weeklyTasks!: Table<WeeklyTask>

  // Analytics
  studentStats!: Table<StudentStats>

  // License
  storedLicenses!: Table<StoredLicense>
  licenseActivations!: Table<LicenseActivation>

  // Content
  contentManifest!: Table<ContentManifest>
  contentVersions!: Table<ContentVersion>

  // System
  appSettings!: Table<AppSetting>
  syncState!: Table<SyncState>
  questionReports!: Table<QuestionReport>

  constructor() {
    super('LGSEgitimPlatformu')

    this.version(1).stores({
      // User management
      users: 'id, role, createdAt',
      studentProfiles: 'id, userId, grade, createdAt',
      parentProfiles: 'id, userId',

      // Curriculum
      subjects: 'id, gradeId, grade, code, isLGSSubject',
      units: 'id, subjectId, order',
      topics: 'id, unitId, order',
      learningOutcomes: 'id, topicId, code',

      // Questions
      questions:
        'id, topicId, subjectCode, grade, type, difficulty, reviewStatus, createdAt, updatedAt',
      questionImages: 'id, questionId',

      // Exams
      examDefinitions: 'id, type, isActive, createdAt',
      examAttempts: 'id, examDefinitionId, studentId, state, startedAt',
      examResults: 'id, attemptId, studentId, examDefinitionId, completedAt',

      // Quiz
      quizAttempts: 'id, studentId, type, state, startedAt',
      quizAnswers: 'id, quizAttemptId, questionId, isCorrect, createdAt',

      // Progress
      mistakeRecords: 'id, studentId, questionId, subjectCode, topicId, nextReviewAt, isSolved',
      favoriteQuestions: 'id, studentId, questionId, addedAt',
      topicMastery: 'id, studentId, topicId, subjectCode, score, level, lastStudiedAt',
      studySessions: 'id, studentId, startedAt',

      // Gamification
      xpTransactions: 'id, studentId, source, createdAt',
      levels: 'number',
      badges: 'id, category, rarity',
      studentBadges: 'id, studentId, badgeId, earnedAt',
      streakData: 'id, studentId',
      dailyTasks: 'id, studentId, date',
      weeklyTasks: 'id, studentId, weekStart',

      // Analytics
      studentStats: 'studentId, updatedAt',

      // License
      storedLicenses: 'id, activationId',
      licenseActivations: 'id, licenseId, machineId',

      // Content
      contentManifest: 'contentVersion',
      contentVersions: 'id, version, installedAt',

      // System
      appSettings: 'key',
      syncState: 'tableName',
      questionReports: 'id, questionId, studentId, synced, createdAt',
    })

    // Version 2: add compound index for subject+grade lookups used by getBySubject()
    this.version(2).stores({
      questions:
        'id, topicId, subjectCode, grade, [subjectCode+grade], type, difficulty, reviewStatus, createdAt, updatedAt',
    })
  }
}

export const db = new LGSDatabase()

// Convenience: get/set typed settings
export async function getSetting<T>(key: string, defaultValue: T): Promise<T> {
  const record = await db.appSettings.get(key)
  return record ? (record.value as T) : defaultValue
}

export async function setSetting(key: string, value: unknown): Promise<void> {
  await db.appSettings.put({ key, value, updatedAt: Date.now() })
}
