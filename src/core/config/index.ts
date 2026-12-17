import type { AppConfig, FeatureFlags } from '@core/types'

export const APP_VERSION = '1.0.0'
export const CONTENT_VERSION = '2026.09'

export const featureFlags: FeatureFlags = {
  ENABLE_AI: import.meta.env.VITE_ENABLE_AI === 'true',
  ENABLE_PARENT: import.meta.env.VITE_ENABLE_PARENT !== 'false',
  ENABLE_TEACHER: import.meta.env.VITE_ENABLE_TEACHER !== 'false',
  ENABLE_SYNC: import.meta.env.VITE_ENABLE_SYNC === 'true',
  ENABLE_TV_MODE: import.meta.env.VITE_ENABLE_TV_MODE !== 'false',
  ENABLE_ONLINE_CONTENT: import.meta.env.VITE_ENABLE_ONLINE_CONTENT === 'true',
  ENABLE_ADMIN: import.meta.env.VITE_ENABLE_ADMIN === 'true',
  ENABLE_DEMO: import.meta.env.DEV,
  ENABLE_SOUND: import.meta.env.VITE_ENABLE_SOUND !== 'false',
}

export const appConfig: AppConfig = {
  appName: import.meta.env.VITE_APP_NAME ?? 'LGS Eğitim Platformu',
  appVersion: APP_VERSION,
  contentVersion: CONTENT_VERSION,
  licenseServerUrl: import.meta.env.VITE_LICENSE_SERVER_URL,
  contentEndpointUrl: import.meta.env.VITE_CONTENT_ENDPOINT_URL,
  supportEmail: import.meta.env.VITE_SUPPORT_EMAIL ?? 'destek@lgsplatform.com',
  defaultLgsExamDate: import.meta.env.VITE_LGS_EXAM_DATE ?? '2027-06-15',
  features: featureFlags,
  theme: {
    defaultMode: 'system',
    primaryColor: '#6366f1',
    accentColor: '#f97316',
  },
}

// License grace period in milliseconds (30 days)
export const LICENSE_GRACE_PERIOD_MS = 30 * 24 * 60 * 60 * 1000

// Minimum activity to count as "active day" for streak
export const MIN_DAILY_QUESTIONS = 5
export const MIN_DAILY_MINUTES = 5

// Spaced repetition intervals in days
export const REVIEW_INTERVALS = [1, 3, 7, 14, 30, 60, 90]

// XP rewards
export const XP_REWARDS = {
  correct_easy: 5,
  correct_medium: 10,
  correct_hard: 20,
  correct_very_hard: 35,
  quiz_complete: 15,
  exam_complete: 50,
  daily_task: 30,
  weekly_task: 100,
  streak_7: 50,
  streak_30: 200,
  topic_mastery: 40,
  badge_earned: 25,
  hint_penalty: -5,
  boss_victory: 100,
  surprise_correct: 50,
} as const

// Mastery score thresholds
export const MASTERY_THRESHOLDS = {
  beginner: 0,
  developing: 21,
  intermediate: 41,
  good: 61,
  master: 81,
} as const

// TV mode detection: viewport width threshold
export const TV_MODE_MIN_WIDTH = 1280

// Maximum questions loaded into memory at once
export const MAX_QUESTIONS_IN_MEMORY = 500
