// Central TypeScript type definitions
// All domain types are defined here to ensure consistency

// ─── Enums ────────────────────────────────────────────────────────────────────

export type Grade = 7 | 8

export type SubjectCode =
  | 'matematik'
  | 'turkce'
  | 'fen'
  | 'tarih'
  | 'din'
  | 'ingilizce'
  | 'sosyal'
  | 'diger'

export type QuestionType =
  | 'multiple_choice'
  | 'true_false'
  | 'matching'
  | 'ordering'
  | 'multi_select'
  | 'fill_blank'
  | 'visual'
  | 'paragraph'
  | 'problem'
  | 'graph_table'
  | 'drag_drop'

export type Difficulty = 'easy' | 'medium' | 'hard' | 'very_hard'

export type SkillTag =
  | 'reading'
  | 'reasoning'
  | 'problem_solving'
  | 'analysis'
  | 'interpretation'
  | 'critical_thinking'

export type QuestionTag = 'standard' | 'new_generation' | 'visual' | 'table' | 'graph' | 'paragraph'

export type MistakeType =
  | 'knowledge_gap'
  | 'calculation_error'
  | 'careless'
  | 'misread'
  | 'time_pressure'
  | 'concept_confusion'
  | 'formula_forgotten'
  | 'interpretation'
  | 'inference'
  | 'strategy'
  | 'unknown'

export type LicenseType = 'free' | 'student' | 'family' | 'school' | 'teacher' | 'portable_tv'

export type QuestionReviewStatus = 'draft' | 'review' | 'approved' | 'rejected' | 'quarantined'

export type TopicMasteryLevel = 'beginner' | 'developing' | 'intermediate' | 'good' | 'master'

export type UserRole = 'student' | 'parent' | 'teacher' | 'admin'

export type PlatformMode = 'desktop' | 'web' | 'tv'

// ─── Core Domain Models ────────────────────────────────────────────────────────

export interface User {
  id: string
  name: string
  role: UserRole
  createdAt: number
  updatedAt: number
}

export interface StudentProfile {
  id: string
  userId?: string
  name: string
  grade: Grade
  targetSchool?: string
  dailyGoalMinutes: number
  avatar: AvatarConfig
  onboardingCompleted: boolean
  lgsExamDate?: number
  goal: 'lgs' | 'school' | 'both'
  createdAt: number
  updatedAt: number
}

export interface ParentProfile {
  id: string
  userId: string
  linkedStudentIds: string[]
  createdAt: number
}

export interface AvatarConfig {
  baseId: string
  accessories: string[]
  themeId: string
}

// ─── Curriculum ───────────────────────────────────────────────────────────────

export interface CurriculumGrade {
  id: string
  level: Grade
  year: string
  source: string
  sourceTitle: string
  sourceDate: string
  version: string
}

export interface Subject {
  id: string
  gradeId: string
  grade: Grade
  code: SubjectCode
  name: string
  shortName: string
  color: string
  icon: string
  isLGSSubject: boolean
  order: number
}

export interface Unit {
  id: string
  subjectId: string
  name: string
  order: number
  estimatedHours?: number
  metadata?: Record<string, unknown>
}

export interface Topic {
  id: string
  unitId: string
  name: string
  order: number
  outcomes: LearningOutcome[]
  estimatedMinutes?: number
  metadata?: Record<string, unknown>
}

export interface LearningOutcome {
  id: string
  topicId: string
  code: string
  description: string
  skills: SkillTag[]
}

// ─── Questions ────────────────────────────────────────────────────────────────

export interface Question {
  id: string
  topicId: string
  learningOutcomeCode?: string
  subjectCode: SubjectCode
  grade: Grade
  type: QuestionType
  content: QuestionContent
  options?: QuestionOption[]
  correctAnswer: string | string[]
  difficulty: Difficulty
  calibratedDifficulty?: number
  skills: SkillTag[]
  tags: QuestionTag[]
  points: number
  estimatedSeconds: number
  solution?: QuestionSolution
  images?: QuestionImage[]
  metadata: QuestionMetadata
  reviewStatus: QuestionReviewStatus
  quarantineReason?: string
  version: number
  createdAt: number
  updatedAt: number
}

export interface QuestionContent {
  text: string
  richText?: string
  imageIds?: string[]
  tableData?: string[][]
  graphData?: unknown
}

export interface QuestionOption {
  id: string
  label: string
  text: string
  imageId?: string
}

export interface QuestionSolution {
  correctOptionLabel?: string
  explanation: string
  whyCorrect: string
  whyIncorrect?: Record<string, string>
  steps?: string[]
  hints: string[]
  relatedTopics?: string[]
}

export interface QuestionImage {
  id: string
  questionId: string
  url?: string
  base64?: string
  alt: string
  caption?: string
}

export interface QuestionMetadata {
  source?: string
  sourceAuthority?: string
  sourceYear?: number
  sourceType?: string
  sourceReference?: string
  lgsYear?: number
  lgsSession?: 'sozel' | 'sayisal'
  lgsBooklet?: string
  lgsQuestionNumber?: number
  isOriginal?: boolean
}

// ─── Exams ────────────────────────────────────────────────────────────────────

export interface ExamDefinition {
  id: string
  type: ExamType
  title: string
  description?: string
  subjects: SubjectCode[]
  questionCount: number
  timeLimitSeconds: number
  sessions: ExamSession[]
  metadata: ExamMetadata
  isActive: boolean
  createdAt: number
}

export type ExamType =
  | 'quick'
  | 'daily'
  | 'subject'
  | 'topic'
  | 'new_generation'
  | 'mixed'
  | 'lgs_mini'
  | 'lgs_full'
  | 'lgs_archive'

export interface ExamSession {
  name: string
  subjects: SubjectCode[]
  questionCount: number
  timeLimitSeconds: number
}

export interface ExamMetadata {
  lgsYear?: number
  official?: boolean
  source?: string
}

export interface ExamAttempt {
  id: string
  examDefinitionId: string
  studentId: string
  state: ExamAttemptState
  startedAt: number
  completedAt?: number
  answers: ExamAnswer[]
  currentQuestionIndex: number
  currentSessionIndex: number
  timeRemainingSeconds: number
  isTimerPaused: boolean
  crashRecoveryData?: string
}

export type ExamAttemptState = 'in_progress' | 'completed' | 'abandoned' | 'recovered'

export interface ExamAnswer {
  questionId: string
  selectedOption?: string
  selectedOptions?: string[]
  isMarked: boolean
  isSkipped: boolean
  timeSpentSeconds: number
}

export interface ExamResult {
  id: string
  attemptId: string
  studentId: string
  examDefinitionId: string
  completedAt: number
  totalQuestions: number
  correct: number
  wrong: number
  empty: number
  netScore: number
  rawScore: number
  percentile?: number
  subjectResults: SubjectResult[]
  topicResults: TopicResult[]
  timeAnalysis: TimeAnalysis
  mistakeAnalysis: MistakeAnalysis
}

export interface SubjectResult {
  subjectCode: SubjectCode
  total: number
  correct: number
  wrong: number
  empty: number
  net: number
  percentage: number
  timeSpentSeconds: number
}

export interface TopicResult {
  topicId: string
  topicName: string
  total: number
  correct: number
  wrong: number
  percentage: number
}

export interface TimeAnalysis {
  totalSeconds: number
  averagePerQuestion: number
  fastestQuestion: number
  slowestQuestion: number
  bySubject: Record<string, number>
}

export interface MistakeAnalysis {
  byType: Record<MistakeType, number>
  bySubject: Record<string, number>
  byDifficulty: Record<Difficulty, number>
}

// ─── Student Progress ─────────────────────────────────────────────────────────

export interface QuizAttempt {
  id: string
  sessionId?: string
  studentId: string
  type: QuizType
  mode?: string
  subjectCode?: SubjectCode
  topicId?: string | null
  questionIds: string[]
  startedAt: number
  endedAt?: number
  completedAt?: number
  state: 'in_progress' | 'completed'
  totalSeconds: number
  questionCount: number
  answeredCount: number
  correctCount: number
  wrongCount: number
  xpEarned: number
}

export type QuizType =
  | 'study'
  | 'topic_end'
  | 'wrong_review'
  | 'favorites'
  | 'adaptive'
  | 'speed'
  | 'boss'

export interface QuizAnswer {
  id: string
  quizAttemptId: string
  questionId: string
  studentAnswer?: string
  isCorrect: boolean
  timeSpentSeconds: number
  mistakeType?: MistakeType
  hintUsed: boolean
  hintLevel: number
  createdAt: number
}

export interface MistakeRecord {
  id: string
  studentId: string
  questionId: string
  subjectCode: SubjectCode
  topicId: string
  type: MistakeType
  notes?: string
  lastEncounteredAt: number
  nextReviewAt: number
  reviewCount: number
  consecutiveCorrect: number
  isSolved: boolean
}

export interface FavoriteQuestion {
  id: string
  studentId: string
  questionId: string
  addedAt: number
  note?: string
}

export interface TopicMastery {
  id: string
  studentId: string
  topicId: string
  subjectCode: SubjectCode
  score: number
  level: TopicMasteryLevel
  totalAttempts: number
  correctAttempts: number
  lastStudiedAt: number
  nextReviewAt: number
  reviewIntervalDays: number
  updatedAt: number
}

export interface StudySession {
  id: string
  studentId: string
  startedAt: number
  endedAt?: number
  subjects: SubjectCode[]
  questionCount: number
  correctCount: number
  xpEarned: number
  mode: string
}

// ─── Gamification ─────────────────────────────────────────────────────────────

export interface XPTransaction {
  id: string
  studentId: string
  amount: number
  source: XPSource
  sourceId?: string
  description: string
  createdAt: number
}

export type XPSource =
  | 'correct_answer'
  | 'quiz_complete'
  | 'exam_complete'
  | 'daily_task'
  | 'weekly_task'
  | 'streak'
  | 'badge'
  | 'topic_mastery'
  | 'challenge'
  | 'bonus'
  | 'hint_penalty'

export interface Level {
  number: number
  name: string
  requiredXP: number
  rewards?: string[]
  icon?: string
}

export interface Badge {
  id: string
  name: string
  description: string
  icon: string
  category: BadgeCategory
  criteria: BadgeCriteria
  rarity: 'common' | 'rare' | 'epic' | 'legendary'
  isSecret?: boolean
  xpReward?: number
}

export type BadgeCategory =
  | 'progress'
  | 'milestone'
  | 'streak'
  | 'subject'
  | 'performance'
  | 'level'
  | 'special'

export interface BadgeCriteria {
  type: string
  threshold?: number
  value?: number
  subject?: SubjectCode
  days?: number
}

export interface StudentBadge {
  id: string
  studentId: string
  badgeId: string
  earnedAt: number
  progress?: number
}

export interface StreakData {
  id: string
  studentId: string
  currentStreak: number
  longestStreak: number
  lastActiveDate: string
  totalActiveDays: number
}

export interface DailyTask {
  id: string
  studentId: string
  date: string
  tasks: TaskItem[]
  completedAt?: number
  xpReward: number
}

export interface TaskItem {
  id: string
  type: TaskType
  title: string
  description: string
  target: number
  progress: number
  completed: boolean
  xpReward: number
  subjectCode?: SubjectCode
  /** Doluysa görev yalnızca bu konudan çözülen testle ilerler */
  topicId?: string
}

export type TaskType =
  | 'solve_questions'
  | 'study_minutes'
  | 'topic_review'
  | 'correct_streak'
  | 'speed_round'
  | 'wrong_review'
  | 'exam'

export interface WeeklyTask {
  id: string
  studentId: string
  weekStart: string
  tasks: TaskItem[]
  completedAt?: number
  xpReward: number
}

// ─── Analytics ────────────────────────────────────────────────────────────────

export interface StudentStats {
  studentId: string
  totalQuestions: number
  totalCorrect: number
  totalWrong: number
  totalEmpty: number
  accuracy: number
  totalStudySeconds: number
  averageTimePerQuestion: number
  currentLevel: number
  currentXP: number
  totalXP: number
  currentStreak: number
  longestStreak: number
  totalBadges: number
  subjectStats: SubjectStats[]
  updatedAt: number
}

export interface SubjectStats {
  subjectCode: SubjectCode
  totalQuestions: number
  correct: number
  wrong: number
  accuracy: number
  masteryAverage: number
  totalSeconds: number
}

export interface PerformanceTrend {
  date: string
  accuracy: number
  questionsCount: number
  xpEarned: number
}

// ─── License ──────────────────────────────────────────────────────────────────

export interface LicenseData {
  product: string
  edition: LicenseType
  licenseId: string
  customerId: string
  customerName?: string
  issueDate: string
  expiryDate: string
  allowedDevices: number
  features: FeatureSet
  activationId: string
  signature: string
  contentKey?: string
}

export interface FeatureSet {
  quiz: boolean
  mockExam: boolean
  lgsArchive: boolean
  aiAnalysis: boolean
  statistics: boolean
  tvMode: boolean
  teacherDashboard: boolean
  parentDashboard: boolean
  multiProfile: boolean
  contentImport: boolean
  advancedAnalytics: boolean
  cloudSync: boolean
  curriculumAccess: boolean
  maxStudents: number
  maxDailyQuestions: number
}

export interface LicenseActivation {
  id: string
  licenseId: string
  machineId: string
  activatedAt: number
  lastValidatedAt: number
  lastSeenAt: number
  isCurrentDevice: boolean
}

// ─── Content Package ──────────────────────────────────────────────────────────

export interface ContentManifest {
  contentVersion: string
  packageVersion: string
  hash: string
  signature: string
  createdAt: string
  source: string
  grades: Grade[]
  subjects: SubjectCode[]
  questionCount: number
  lgsYears: number[]
}

// ─── App Config ───────────────────────────────────────────────────────────────

export interface AppConfig {
  appName: string
  appVersion: string
  contentVersion: string
  licenseServerUrl?: string
  contentEndpointUrl?: string
  supportEmail: string
  defaultLgsExamDate: string
  features: FeatureFlags
  theme: ThemeConfig
}

export interface FeatureFlags {
  ENABLE_AI: boolean
  ENABLE_PARENT: boolean
  ENABLE_TEACHER: boolean
  ENABLE_SYNC: boolean
  ENABLE_TV_MODE: boolean
  ENABLE_ONLINE_CONTENT: boolean
  ENABLE_ADMIN: boolean
  ENABLE_DEMO: boolean
  ENABLE_SOUND: boolean
}

export interface ThemeConfig {
  defaultMode: 'light' | 'dark' | 'system'
  primaryColor: string
  accentColor: string
}

// ─── UI State ─────────────────────────────────────────────────────────────────

export interface Toast {
  id: string
  type: 'success' | 'error' | 'warning' | 'info'
  title: string
  message?: string
  duration?: number
  action?: { label: string; onClick: () => void }
}

export interface Modal {
  id: string
  component: string
  props?: Record<string, unknown>
}
