import { supabase as _supabase } from '@storage/supabase/client'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const sb = _supabase as any

export interface PendingSyncItem {
  id: string
  table: string
  payload: Record<string, unknown>
  createdAt: number
}

const QUEUE_KEY = 'sk_offline_sync_queue_v1'

export function getOfflineQueue(): PendingSyncItem[] {
  try {
    const raw = localStorage.getItem(QUEUE_KEY)
    return raw ? (JSON.parse(raw) as PendingSyncItem[]) : []
  } catch {
    return []
  }
}

export function enqueueOfflineSync(table: string, payload: Record<string, unknown>): void {
  const queue = getOfflineQueue()
  queue.push({
    id: crypto.randomUUID(),
    table,
    payload,
    createdAt: Date.now(),
  })
  try {
    localStorage.setItem(QUEUE_KEY, JSON.stringify(queue))
  } catch {
    // ignore quota errors
  }
}

export async function flushOfflineQueue(): Promise<{ synced: number; failed: number }> {
  const queue = getOfflineQueue()
  if (queue.length === 0) return { synced: 0, failed: 0 }

  const remaining: PendingSyncItem[] = []
  let synced = 0

  for (const item of queue) {
    try {
      const { error } = await sb.from(item.table).upsert(item.payload)
      if (error) {
        remaining.push(item)
      } else {
        synced += 1
      }
    } catch {
      remaining.push(item)
    }
  }

  try {
    localStorage.setItem(QUEUE_KEY, JSON.stringify(remaining))
  } catch {
    // ignore
  }

  return { synced, failed: remaining.length }
}
