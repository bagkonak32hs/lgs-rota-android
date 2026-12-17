import type { SubjectCode } from '@core/types'

/**
 * Resmi MEB LGS Sınav Kuralları — Tek Doğruluk Kaynağı
 * Kaynak: MEB Merkezî Sınav Başvuru ve Uygulama Kılavuzu
 */
export const LGS_RULES = {
  /** 3 yanlış 1 doğruyu götürür (Doğru - Yanlış / 3) */
  WRONG_PENALTY_DIVISOR: 3,
  /** Her soru 4 seçeneklidir (A, B, C, D) */
  OPTIONS_COUNT: 4,
  TOTAL_QUESTIONS: 90,
  TOTAL_TIME_MINUTES: 155,
  TOTAL_TIME_SECONDS: 155 * 60,
  NET_FORMULA_LABEL: 'Net = Doğru − (Yanlış / 3)',
  NET_PENALTY_LABEL: '3 yanlış 1 doğruyu götürür',
  QUESTION_COUNTS: {
    turkce: 20,
    tarih: 10,
    din: 10,
    ingilizce: 10,
    matematik: 20,
    fen: 20,
    sosyal: 0,
    diger: 0,
  } as Record<SubjectCode, number>,
  SESSIONS: {
    sozel: {
      key: 'sozel' as const,
      name: 'Sözel Oturum',
      shortName: 'Sözel',
      subjects: ['turkce', 'tarih', 'din', 'ingilizce'] as SubjectCode[],
      totalQuestions: 50,
      timeLimitMinutes: 75,
      timeLimitSeconds: 75 * 60,
    },
    sayisal: {
      key: 'sayisal' as const,
      name: 'Sayısal Oturum',
      shortName: 'Sayısal',
      subjects: ['matematik', 'fen'] as SubjectCode[],
      totalQuestions: 40,
      timeLimitMinutes: 80,
      timeLimitSeconds: 80 * 60,
    },
  },
} as const
