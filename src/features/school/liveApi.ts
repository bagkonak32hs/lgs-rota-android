import { rpc } from './schoolApi'
import type { QuestionContent } from './staffApi'

/** Okul modülü 6: canlı sınav. Zamanlar sunucu saatine göre milisaniyedir. */

export type LiveFormat = 'tam_lgs' | 'sayisal' | 'sozel' | 'mini_karma'
export type LiveStatus = 'waiting' | 'running' | 'over'

export interface LiveExam {
  id: string
  title: string
  author_name: string
  duration_minutes: number
  question_count: number
  class_names: string | null
  planned_at: string | null
  started_at: string | null
  created_at: string
  status: LiveStatus
  student_count: number
  joined_count: number
  can_control: boolean
}

export interface LiveBoardRow {
  record_id: string
  full_name: string
  class_name: string
  joined: boolean
  online: boolean
  current_pos: number | null
  answered: number | null
  extra_minutes: number
  left_count: number
  submitted: boolean
}

export interface LiveBoard {
  id: string
  title: string
  duration_minutes: number
  planned_at: string | null
  question_count: number
  now: number
  starts_at: number | null
  ends_at: number | null
  over: boolean
  can_control: boolean
  rows: LiveBoardRow[]
}

export interface LiveScore {
  correct: number
  wrong: number
  empty: number
  net: number
}

export type LiveResultRow = { record_id: string; full_name: string; class_name: string; rank: number | null; subjects: Record<string, number> | null }
  & { [K in keyof LiveScore]: number | null }

export interface LiveQuestion extends QuestionContent {
  pos: number
  subject_code: string
  keep_order?: boolean
  /** correct ve solution yalnızca sınav herkes için bitince gelir */
  correct?: number
  solution?: string | null
}

export interface LiveResultQuestion extends LiveQuestion {
  topic: string | null
  correct: number
  right_count: number
  wrong_count: number
  empty_count: number
}

export interface MyLiveExam {
  id: string
  title: string
  duration_minutes: number
  question_count: number
  planned_at: string | null
  status: LiveStatus
  joined: boolean
  submitted: boolean
  correct: number | null
  wrong: number | null
  empty: number | null
  net: number | null
}

export interface LiveState {
  now: number
  starts_at: number | null
  ends_at: number | null
  finished: boolean
  submitted: boolean
  extra_minutes: number
  over: boolean
}

export interface OpenLiveExam extends LiveState {
  id: string
  title: string
  duration_minutes: number
  shuffle: boolean
  planned_at: string | null
  joined: boolean
  left_count: number
  question_count: number
  answers: Array<number | null> | null
  result: LiveScore | null
  questions: LiveQuestion[] | null
}

export interface NewLiveExam {
  school: string
  classIds: string[]
  title: string
  duration: number
  shuffle: boolean
  plannedAt: string | null
  format: LiveFormat | null
  questionIds: string[]
}

export const liveApi = {
  list: (school: string) => rpc<LiveExam[]>('school_live_list', { p_school: school }),
  async create(e: NewLiveExam): Promise<string> {
    // Yalnızca sayfası tek tek doğrulanmış çıkmış sorular; public/lgs-pages haritasında yanlış eşleşmeler var
    const pages: Record<string, string> | null = e.format
      ? await import('./lgsPages.json').then((m) => m.default, () => { throw new Error('Soru sayfaları yüklenemedi. Bağlantınızı kontrol edip tekrar deneyin.') })
      : null
    return rpc<string>('school_live_create', {
      p_school: e.school, p_classes: e.classIds, p_title: e.title, p_duration: e.duration, p_shuffle: e.shuffle, p_planned: e.plannedAt,
      p_format: e.format, p_questions: e.format ? null : e.questionIds, p_pages: pages,
    })
  },
  start: (id: string) => rpc<void>('school_live_start', { p_exam: id }),
  finish: (id: string) => rpc<void>('school_live_finish', { p_exam: id }),
  /** record null ise herkese */
  extra: (id: string, record: string | null, minutes: number) => rpc<void>('school_live_extra', { p_exam: id, p_record: record, p_minutes: minutes }),
  board: (id: string) => rpc<LiveBoard>('school_live_board', { p_exam: id }),
  results: (id: string) => rpc<{ rows: LiveResultRow[]; questions: LiveResultQuestion[] }>('school_live_results', { p_exam: id }),
  remove: (id: string) => rpc<string[]>('school_live_delete', { p_exam: id }),

  mine: (student: string) => rpc<MyLiveExam[]>('school_live_mine', { p_student: student }),
  open: (id: string, student: string) => rpc<OpenLiveExam>('school_live_open', { p_exam: id, p_student: student }),
  ping: (id: string, student: string, p: { answers: Array<number | null> | null; pos: number | null; left: number; submit: boolean }) =>
    rpc<LiveState & { saved: boolean }>('school_live_ping', {
      p_exam: id, p_student: student, p_answers: p.answers, p_pos: p.pos, p_left: p.left, p_submit: p.submit,
    }),
}
