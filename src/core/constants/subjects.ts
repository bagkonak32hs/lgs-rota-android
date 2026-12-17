import type { SubjectCode } from '@core/types'
import { LGS_RULES } from '@core/config/examRules'

export interface SubjectDefinition {
  code: SubjectCode
  name: string
  shortName: string
  color: string
  lightBg: string
  darkBg: string
  icon: string
  isLGSSubject: boolean
}

export const SUBJECTS: Record<SubjectCode, SubjectDefinition> = {
  matematik: {
    code: 'matematik',
    name: 'Matematik',
    shortName: 'Mat',
    color: '#6366f1',
    lightBg: '#eef2ff',
    darkBg: '#1e1b4b',
    icon: '📐',
    isLGSSubject: true,
  },
  turkce: {
    code: 'turkce',
    name: 'Türkçe',
    shortName: 'Tür',
    color: '#ec4899',
    lightBg: '#fdf2f8',
    darkBg: '#500724',
    icon: '📖',
    isLGSSubject: true,
  },
  fen: {
    code: 'fen',
    name: 'Fen Bilimleri',
    shortName: 'Fen',
    color: '#10b981',
    lightBg: '#ecfdf5',
    darkBg: '#064e3b',
    icon: '🔬',
    isLGSSubject: true,
  },
  tarih: {
    code: 'tarih',
    name: 'T.C. İnkılap Tarihi',
    shortName: 'Tarih',
    color: '#f59e0b',
    lightBg: '#fffbeb',
    darkBg: '#451a03',
    icon: '🏛️',
    isLGSSubject: true,
  },
  din: {
    code: 'din',
    name: 'Din Kültürü',
    shortName: 'Din',
    color: '#8b5cf6',
    lightBg: '#f5f3ff',
    darkBg: '#2e1065',
    icon: '🕌',
    isLGSSubject: true,
  },
  ingilizce: {
    code: 'ingilizce',
    name: 'İngilizce',
    shortName: 'İng',
    color: '#0ea5e9',
    lightBg: '#f0f9ff',
    darkBg: '#0c4a6e',
    icon: '🌍',
    isLGSSubject: true,
  },
  sosyal: {
    code: 'sosyal',
    name: 'Sosyal Bilgiler',
    shortName: 'Sos',
    color: '#f97316',
    lightBg: '#fff7ed',
    darkBg: '#431407',
    icon: '🗺️',
    isLGSSubject: false,
  },
  diger: {
    code: 'diger',
    name: 'Diğer',
    shortName: 'Diğ',
    color: '#64748b',
    lightBg: '#f8fafc',
    darkBg: '#0f172a',
    icon: '📚',
    isLGSSubject: false,
  },
}

export const LGS_SUBJECTS: SubjectCode[] = [
  'turkce',
  'matematik',
  'fen',
  'tarih',
  'din',
  'ingilizce',
]

export const LGS_SAYISAL_SUBJECTS: SubjectCode[] = ['matematik', 'fen']

export const LGS_SOZEL_SUBJECTS: SubjectCode[] = ['turkce', 'tarih', 'din', 'ingilizce']

// LGS official question counts per subject (from single source of truth)
export const LGS_QUESTION_COUNTS: Record<SubjectCode, number> = LGS_RULES.QUESTION_COUNTS

export const LGS_SESSIONS = {
  sozel: {
    name: LGS_RULES.SESSIONS.sozel.shortName,
    subjects: LGS_SOZEL_SUBJECTS,
    totalQuestions: LGS_RULES.SESSIONS.sozel.totalQuestions,
    timeLimitMinutes: LGS_RULES.SESSIONS.sozel.timeLimitMinutes,
  },
  sayisal: {
    name: LGS_RULES.SESSIONS.sayisal.shortName,
    subjects: LGS_SAYISAL_SUBJECTS,
    totalQuestions: LGS_RULES.SESSIONS.sayisal.totalQuestions,
    timeLimitMinutes: LGS_RULES.SESSIONS.sayisal.timeLimitMinutes,
  },
} as const
