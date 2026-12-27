import { rpc, type AssignmentSummary, type ClassReportRow, type SentReport, type WeakTopic } from './schoolApi'
import type { StudyFacts } from './insights'

/** Okul modülü 5: çalışma analizi, kişisel görevler ve gelişmiş sınıf raporu. */

export interface StudentTask {
  id: string
  topic_id: string
  topic_name: string
  subject_code: string | null
  target: number
  due_at: string
  created_at: string
  author_name: string
  answered: number
  correct: number
  before_answered: number
  before_correct: number
}

export interface InsightRow { record_id: string; full_name: string; facts: StudyFacts | null }
export interface StudentInsight { facts: StudyFacts | null; tasks: StudentTask[] }

export interface ClassSummary {
  students: number
  joined: number
  active_7d: number
  answered: number
  correct: number
  answered_prev: number
  correct_prev: number
}

/** Eski raporlarda version ve sonrası bulunmaz. */
export interface ReportSnapshot {
  version?: number
  students: Array<ClassReportRow & { facts?: StudyFacts | null; teacher_note?: string }>
  weak_topics: WeakTopic[]
  assignments: AssignmentSummary[]
  summary?: ClassSummary
  exams?: Array<{ id: string; title: string; starts_at: string; student_count: number; done_count: number; class_net: number | null; school_net: number | null }>
  teacher?: { successes: string | null; concerns: string | null; requests: string | null; urgent: boolean }
  previous?: { created_at: string; summary: ClassSummary } | null
}

export interface OwnReport extends SentReport {
  class_id: string
  reply: string | null
  reply_author: string | null
  reply_at: string | null
}

export interface ReportReply { report_id: string; body: string; author_name: string; created_at: string }

export interface ReportForm { successes: string; concerns: string; requests: string; urgent: boolean; students: Record<string, string> }

export const insightApi = {
  classInsights: (classId: string) => rpc<InsightRow[]>('school_class_insights', { p_class: classId }),
  student: (record: string) => rpc<StudentInsight>('school_student_insight', { p_record: record }),
  createTask: (record: string, topic: string, target: number, dueAt: string) =>
    rpc<string>('school_create_task', { p_record: record, p_topic: topic, p_target: target, p_due: dueAt }),
  deleteTask: (id: string) => rpc<void>('school_delete_task', { p_task: id }),
  mine: (student: string) => rpc<StudentInsight | null>('school_my_analysis', { p_student: student }),
  setConsent: (student: string, on: boolean) => rpc<void>('school_set_analysis_consent', { p_student: student, p_on: on }),

  reportPreview: (classId: string) => rpc<ReportSnapshot>('school_report_preview', { p_class: classId }),
  sendReport: (classId: string, note: string, form: ReportForm) =>
    rpc<string>('school_send_report', { p_class: classId, p_note: note, p_data: form }),
  sentReports: (school: string) => rpc<OwnReport[]>('school_reports_sent', { p_school: school }),
  replies: (school: string) => rpc<ReportReply[]>('school_report_reply_list', { p_school: school }),
  reply: (report: string, body: string) => rpc<void>('school_reply_report', { p_report: report, p_body: body }),
}
