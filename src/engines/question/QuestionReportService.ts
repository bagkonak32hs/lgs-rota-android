import { getSetting, setSetting } from '@storage/supabase'

export type QuestionReportReason =
  | 'broken_text'
  | 'missing_image'
  | 'wrong_answer'
  | 'wrong_topic'
  | 'other'

export interface QuestionReport {
  id: string
  questionId: string
  subjectCode: string
  topicId?: string
  reason: QuestionReportReason
  note?: string
  reportedBy?: string
  status: 'open' | 'quarantined' | 'resolved' | 'archived'
  createdAt: number
}

const STORAGE_KEY = 'sk_question_reports'
const CLOUD_SETTING_KEY = 'question_reports'

export const REPORT_REASON_LABELS: Record<QuestionReportReason, string> = {
  broken_text: 'Metin / Matematik ifadesi bozuk',
  missing_image: 'Şekil / Görsel eksik',
  wrong_answer: 'Cevap anahtarı yanlış',
  wrong_topic: 'Yanlış konuya bağlı',
  other: 'Diğer sorun',
}

function saveLocalReports(list: QuestionReport[]): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list))
    }
  } catch { /* ignore */ }
}

export function getQuestionReports(): QuestionReport[] {
  try {
    if (typeof localStorage === 'undefined') return []
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? (JSON.parse(raw) as QuestionReport[]) : []
  } catch {
    return []
  }
}

export async function fetchQuestionReports(): Promise<QuestionReport[]> {
  const local = getQuestionReports()
  try {
    const cloud = await getSetting<QuestionReport[]>(CLOUD_SETTING_KEY, [])
    if (!Array.isArray(cloud) || cloud.length === 0) {
      if (local.length > 0) {
        await setSetting(CLOUD_SETTING_KEY, local)
      }
      return local
    }
    const byId = new Map<string, QuestionReport>()
    for (const r of cloud) byId.set(r.id, r)
    for (const r of local) {
      if (!byId.has(r.id)) byId.set(r.id, r)
    }
    const merged = Array.from(byId.values()).sort((a, b) => b.createdAt - a.createdAt)
    saveLocalReports(merged)
    if (merged.length !== cloud.length) {
      await setSetting(CLOUD_SETTING_KEY, merged)
    }
    return merged
  } catch {
    return local
  }
}

export function submitQuestionReport(input: Omit<QuestionReport, 'id' | 'status' | 'createdAt'>): QuestionReport {
  const report: QuestionReport = {
    ...input,
    id: crypto.randomUUID(),
    status: 'open',
    createdAt: Date.now(),
  }
  const existing = getQuestionReports()
  const updated = [report, ...existing]
  saveLocalReports(updated)

  if (typeof window !== 'undefined') {
    void (async () => {
      try {
        const cloud = await getSetting<QuestionReport[]>(CLOUD_SETTING_KEY, [])
        const base = Array.isArray(cloud) ? cloud : []
        if (!base.some((r) => r.id === report.id)) {
          const next = [report, ...base]
          saveLocalReports(next)
          await setSetting(CLOUD_SETTING_KEY, next)
        }
      } catch { /* ignore */ }
    })()
  }

  return report
}

export function updateQuestionReportStatus(reportId: string, status: QuestionReport['status']): QuestionReport[] {
  const updated = getQuestionReports().map((r) => (r.id === reportId ? { ...r, status } : r))
  saveLocalReports(updated)
  if (typeof window !== 'undefined') {
    void setSetting(CLOUD_SETTING_KEY, updated).catch(() => {})
  }
  return updated
}

export function deleteQuestionReport(reportId: string): QuestionReport[] {
  const updated = getQuestionReports().filter((r) => r.id !== reportId)
  saveLocalReports(updated)
  if (typeof window !== 'undefined') {
    void setSetting(CLOUD_SETTING_KEY, updated).catch(() => {})
  }
  return updated
}
