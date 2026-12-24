import { getSetting } from '@storage/supabase'
import { supabase as _supabase } from '@storage/supabase/client'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const sb = _supabase as any

export type AnalyticsEventName =
  | 'session_start'
  | 'task_completed'
  | 'quiz_completed'
  | 'exam_completed'
  | 'paywall_viewed'
  | 'ai_coach_used'
  | 'streak_frozen'

export interface AnalyticsEvent {
  name: AnalyticsEventName
  timestamp: number
  props?: Record<string, string | number | boolean>
}

const STORAGE_KEY = 'sk_analytics_events'
const CLOUD_SETTING_KEY = 'analytics_events'
const MAX_EVENTS = 200

export function trackEvent(
  name: AnalyticsEventName,
  props?: Record<string, string | number | boolean>
): void {
  try {
    if (typeof localStorage === 'undefined') return
    const raw = localStorage.getItem(STORAGE_KEY)
    const list = raw ? (JSON.parse(raw) as AnalyticsEvent[]) : []
    list.unshift({ name, timestamp: Date.now(), props })
    if (list.length > MAX_EVENTS) list.length = MAX_EVENTS
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list))

    if (typeof window !== 'undefined') {
      void sb.rpc('track_analytics_event', { p_name: name, p_props: props ?? null }).then(() => {}, () => {})
    }
  } catch { /* ignore */ }
}

export function getTrackedEvents(): AnalyticsEvent[] {
  try {
    if (typeof localStorage === 'undefined') return []
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? (JSON.parse(raw) as AnalyticsEvent[]) : []
  } catch {
    return []
  }
}

export async function fetchTrackedEvents(): Promise<AnalyticsEvent[]> {
  const local = getTrackedEvents()
  try {
    const cloud = await getSetting<AnalyticsEvent[]>(CLOUD_SETTING_KEY, [])
    if (!Array.isArray(cloud) || cloud.length === 0) return local
    return cloud
  } catch {
    return local
  }
}
