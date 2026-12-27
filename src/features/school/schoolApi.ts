import { MAIL_WORKER_URL } from '@engines/support/SupportMailService'
import { supabase } from '@storage/supabase/client'

// Okul tabloları üretilmiş Database tipinde yok; tipler aşağıda elle tanımlıdır.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const sb = supabase as any

export type SchoolEdition = 'pro' | 'premium'
export type SchoolRole = 'platform_admin' | 'manager' | 'teacher'

export interface SchoolSummary {
  id: string
  name: string
  my_role: SchoolRole
  edition: SchoolEdition
  student_quota: number
  students_used: number
  students_joined: number
  expires_at: string
  is_writable: boolean
}

export interface SchoolRecord {
  id: string
  name: string
  contact_name: string | null
  contact_email: string | null
  contact_phone: string | null
  edition: SchoolEdition
  student_quota: number
  expires_at: string
  is_active: boolean
}

export interface SchoolMember {
  user_id: string
  role: 'manager' | 'teacher'
  display_name: string
}

export interface SchoolInvite {
  id: string
  role: 'manager' | 'teacher'
  display_name: string
  code: string
  email: string | null
  expires_at: string
}

export interface SchoolClass {
  id: string
  name: string
  grade: number
}

export interface RosterRow {
  id: string
  join_code: string | null
  code_expires_at: string | null
}

export interface ClassReportRow {
  record_id: string
  full_name: string
  joined: boolean
  last_active_at: string | null
  quizzes_30d: number
  exam_count: number
  avg_net: number | null
  last_net: number | null
  mastery_avg: number | null
}

export interface WeakTopic {
  topic_id: string
  topic_name: string
  subject_code: string
  avg_score: number
  student_count: number
}

export interface Enrollment {
  school_name: string
  class_name: string
  edition: SchoolEdition
  expires_at: string
  is_licensed: boolean
}

export interface AddedStudent {
  record_id: string
  student_name: string
  code: string
}

export interface SaveSchoolInput {
  id: string | null
  name: string
  quota: number
  expiresAt: string
  edition: SchoolEdition
  isActive: boolean
  contactName: string
  contactEmail: string
  contactPhone: string
}

export interface TopicOption {
  topic_id: string
  topic_name: string
  subject_code: string
  question_count: number
}

export interface AssignmentSummary {
  id: string
  title: string
  topic_name: string | null
  is_test: boolean
  target: number
  due_at: string
  created_at: string
  student_count: number
  done_count: number
}

export interface AssignmentProgress {
  record_id: string
  full_name: string
  answered: number
  correct: number
  done_at: string | null
  is_late: boolean
}

export type ExamFormat = 'tam_lgs' | 'sayisal' | 'sozel' | 'mini_karma'

export interface SchoolExam {
  id: string
  title: string
  format: ExamFormat
  starts_at: string
  ends_at: string
  class_names: string | null
  student_count: number
  done_count: number
  can_delete: boolean
}

export interface SchoolExamResult {
  record_id: string
  full_name: string
  class_name: string
  correct: number | null
  wrong: number | null
  empty: number | null
  net: number | null
  rank: number | null
}

export interface Announcement {
  id: string
  class_name: string | null
  title: string
  body: string
  author_name: string
  created_at: string
  can_delete: boolean
}

export interface ClassComparison {
  class_id: string
  class_name: string
  students: number
  joined: number
  active_7d: number
  quizzes_30d: number
  avg_net: number | null
  mastery_avg: number | null
  assignment_done_pct: number | null
}

export interface SentReport {
  id: string
  class_name: string
  note: string | null
  author_name: string
  created_at: string
  read_at: string | null
  snapshot: { students: ClassReportRow[]; weak_topics: WeakTopic[]; assignments: AssignmentSummary[] }
}

export interface StudentDetailData {
  full_name: string
  grade: number
  xp: number
  level: number
  streak: number
  last_active_at: string | null
  achievements: number
  totals: { quizzes: number; answered: number; correct: number; seconds: number }
  daily: Array<{ day: string; answered: number; correct: number }>
  topics: Array<{ topic_id: string; topic_name: string; subject_code: string; score: number; total_attempts: number; correct_attempts: number; last_studied_at: string | null }>
  exams: Array<{ id: string; title: string; correct: number; wrong: number; empty: number; net_score: number; created_at: string; subject_results: unknown }>
  quizzes: Array<{ id: string; mode: string | null; subject_code: string | null; topic_name: string | null; completed_at: string; answered: number; correct: number }>
  mistakes: Array<{ id: string; question_id: string; subject_code: string | null; topic_name: string | null; type: string | null; review_count: number; is_solved: boolean; last_encountered_at: string; content_text: string | null; correct_answer: string | null }>
  assignments: Array<{ id: string; title: string; due_at: string; target: number; answered: number; correct: number; done_at: string | null }>
}

export interface StudentHome {
  needs_consent: boolean
  assignments: Array<{ id: string; title: string; topic_id: string | null; topic_name: string | null; question_ids: string[] | null; target: number; due_at: string; answered: number; correct: number; done_at: string | null }>
  exams: Array<{ id: string; title: string; format: ExamFormat; starts_at: string; ends_at: string; attempt_id: string | null; net: number | null; rank: number | null; participants: number | null }>
  announcements: Array<{ id: string; title: string; body: string; author_name: string; created_at: string }>
}

interface DbError { code?: string; message?: string }

export function toSchoolError(error: DbError): Error {
  // P0001 ve elle verilen 42501 mesajları SQL dosyasında Türkçe yazılıdır.
  if (error.code === 'P0001') return new Error(error.message)
  if (error.code === '42501') {
    return new Error(/permission denied/i.test(error.message ?? '') ? 'Bu işlem için yetkiniz yok' : error.message)
  }
  if (error.code === '23505') return new Error('Bu kayıt zaten var')
  if (error.code === '23514' || error.code === '23502') return new Error('Girilen bilgiler geçersiz veya eksik')
  if (error.code === '23503') return new Error('Seçilen kayıt bu okula ait değil')
  return new Error('İşlem tamamlanamadı. Bağlantınızı kontrol edip tekrar deneyin.')
}

export async function rpc<T>(name: string, args: Record<string, unknown> = {}): Promise<T> {
  const { data, error } = await sb.rpc(name, args)
  if (error) throw toSchoolError(error)
  return data as T
}

async function select<T>(table: string, columns: string, column: string, value: string, order: string): Promise<T[]> {
  const { data, error } = await sb.from(table).select(columns).eq(column, value).order(order)
  if (error) throw toSchoolError(error)
  return (data ?? []) as T[]
}

const orNull = (s: string) => s.trim() || null

export const schoolApi = {
  isPlatformAdmin: () => rpc<boolean>('school_is_platform_admin'),
  overview: () => rpc<SchoolSummary[]>('school_overview'),

  async getSchool(id: string): Promise<SchoolRecord> {
    const { data, error } = await sb.from('schools').select('*').eq('id', id).single()
    if (error) throw toSchoolError(error)
    return data as SchoolRecord
  },
  saveSchool: (s: SaveSchoolInput) =>
    rpc<string>('school_admin_save', {
      p_id: s.id, p_name: s.name, p_quota: s.quota, p_expires_at: s.expiresAt,
      p_edition: s.edition, p_is_active: s.isActive, p_contact_name: orNull(s.contactName),
      p_contact_email: orNull(s.contactEmail), p_contact_phone: orNull(s.contactPhone),
    }),

  members: (school: string) =>
    select<SchoolMember>('school_members', 'user_id, role, display_name', 'school_id', school, 'display_name'),
  invites: (school: string) =>
    select<SchoolInvite>('school_invites', 'id, role, display_name, code, email, expires_at', 'school_id', school, 'created_at'),
  createInvite: (school: string, role: 'manager' | 'teacher', name: string, email: string) =>
    rpc<string>('school_create_invite', { p_school: school, p_role: role, p_display_name: name, p_email: email }),
  sendInviteMail: async (code: string): Promise<void> => {
    const { data: { session } } = await sb.auth.getSession()
    const res = await fetch(`${MAIL_WORKER_URL}/school-invite`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session?.access_token ?? ''}` },
      body: JSON.stringify({ code }),
    }).catch(() => null)
    if (res?.ok) return
    const body = await res?.json().catch(() => null)
    throw new Error(body?.error ?? 'E-posta gönderilemedi')
  },
  acceptInvite: (code: string) => rpc<string>('school_accept_invite', { p_code: code }),
  revokeInvite: (invite: string) => rpc<void>('school_revoke_invite', { p_invite: invite }),
  removeMember: (school: string, user: string) =>
    rpc<void>('school_remove_member', { p_school: school, p_user: user }),

  classes: (school: string) =>
    select<SchoolClass>('school_classes', 'id, name, grade', 'school_id', school, 'name'),
  createClass: (school: string, name: string, grade: number) =>
    rpc<string>('school_create_class', { p_school: school, p_name: name, p_grade: grade }),
  deleteClass: (id: string) => rpc<void>('school_delete_class', { p_class: id }),
  async classTeacherIds(classId: string): Promise<string[]> {
    const rows = await select<{ user_id: string }>('school_class_teachers', 'user_id', 'class_id', classId, 'user_id')
    return rows.map((r) => r.user_id)
  },
  setClassTeacher: (classId: string, user: string, assigned: boolean) =>
    rpc<void>('school_set_class_teacher', { p_class: classId, p_user: user, p_assigned: assigned }),

  roster: (classId: string) =>
    select<RosterRow>('school_students', 'id, join_code, code_expires_at', 'class_id', classId, 'full_name'),
  addStudents: (classId: string, names: string[]) =>
    rpc<AddedStudent[]>('school_add_students', { p_class: classId, p_names: names }),
  renewCode: (record: string) => rpc<string>('school_renew_code', { p_record: record }),
  moveStudent: (record: string, classId: string) =>
    rpc<void>('school_move_student', { p_record: record, p_class: classId }),
  removeStudent: (record: string) => rpc<void>('school_remove_student', { p_record: record }),

  classReport: (classId: string) => rpc<ClassReportRow[]>('school_class_report', { p_class: classId }),
  weakTopics: (classId: string) => rpc<WeakTopic[]>('school_class_weak_topics', { p_class: classId }),

  topicOptions: (grade: number) => rpc<TopicOption[]>('school_topic_options', { p_grade: grade }),
  assignments: (classId: string) => rpc<AssignmentSummary[]>('school_class_assignments', { p_class: classId }),
  assignmentProgress: (id: string) => rpc<AssignmentProgress[]>('school_assignment_progress', { p_assignment: id }),
  createAssignment: (a: { classId: string; title: string; topicId: string; questionIds: string[] | null; target: number; dueAt: string }) =>
    rpc<string>('school_create_assignment', {
      p_class: a.classId, p_title: a.title, p_topic: a.topicId, p_question_ids: a.questionIds, p_target: a.target, p_due: a.dueAt,
    }),
  deleteAssignment: (id: string) => rpc<void>('school_delete_assignment', { p_assignment: id }),

  exams: (school: string) => rpc<SchoolExam[]>('school_exams_list', { p_school: school }),
  examResults: (id: string) => rpc<SchoolExamResult[]>('school_exam_results', { p_exam: id }),
  createExam: (e: { school: string; classIds: string[]; title: string; format: ExamFormat; startsAt: string; endsAt: string }) =>
    rpc<string>('school_create_exam', {
      p_school: e.school, p_classes: e.classIds, p_title: e.title, p_format: e.format, p_starts: e.startsAt, p_ends: e.endsAt,
    }),
  deleteExam: (id: string) => rpc<void>('school_delete_exam', { p_exam: id }),
  async startExam(id: string, student: string): Promise<{ id: string; title: string; format: ExamFormat }> {
    const rows = await rpc<Array<{ id: string; title: string; format: ExamFormat }>>('school_exam_start', { p_exam: id, p_student: student })
    return rows[0]
  },

  announcements: (school: string) => rpc<Announcement[]>('school_announcements_list', { p_school: school }),
  announce: (school: string, classId: string | null, title: string, body: string) =>
    rpc<string>('school_announce', { p_school: school, p_class: classId, p_title: title, p_body: body }),
  deleteAnnouncement: (id: string) => rpc<void>('school_delete_announcement', { p_announcement: id }),

  comparison: (school: string) => rpc<ClassComparison[]>('school_class_comparison', { p_school: school }),
  studentDetail: (record: string) => rpc<StudentDetailData>('school_student_detail', { p_record: record }),
  sendClassReport: (classId: string, note: string) =>
    rpc<string>('school_send_class_report', { p_class: classId, p_note: note }),
  reports: (school: string) => rpc<SentReport[]>('school_reports_inbox', { p_school: school }),
  markReportRead: (id: string) => rpc<void>('school_mark_report_read', { p_report: id }),
  deleteReport: (id: string) => rpc<void>('school_delete_report', { p_report: id }),

  studentHome: (student: string) => rpc<StudentHome | null>('school_student_home', { p_student: student }),
  renewConsent: (student: string) => rpc<void>('school_renew_consent', { p_student: student }),

  join: (code: string, student: string, consent: boolean) =>
    rpc<void>('school_join', { p_code: code, p_student: student, p_guardian_consent: consent }),
  leave: (student: string) => rpc<void>('school_leave', { p_student: student }),
  async myEnrollment(student: string): Promise<Enrollment | null> {
    const rows = await rpc<Enrollment[]>('school_my_enrollment', { p_student: student })
    return rows?.[0] ?? null
  },
}
