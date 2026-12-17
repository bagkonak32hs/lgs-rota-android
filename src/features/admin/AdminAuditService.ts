import { getSetting, setSetting } from '@storage/supabase'

export interface AdminAuditEntry {
  id: string
  action: string
  detail: string
  createdAt: string
}

const AUDIT_KEY = 'admin_audit_log'
const MAX_AUDIT = 100

export async function fetchAdminAuditLog(): Promise<AdminAuditEntry[]> {
  try {
    const list = await getSetting<AdminAuditEntry[]>(AUDIT_KEY, [])
    return Array.isArray(list) ? list : []
  } catch {
    return []
  }
}

export async function logAdminAction(action: string, detail: string): Promise<void> {
  try {
    const existing = await fetchAdminAuditLog()
    const next: AdminAuditEntry[] = [
      {
        id: crypto.randomUUID(),
        action,
        detail,
        createdAt: new Date().toISOString(),
      },
      ...existing,
    ].slice(0, MAX_AUDIT)
    await setSetting(AUDIT_KEY, next)
  } catch { /* ignore */ }
}
