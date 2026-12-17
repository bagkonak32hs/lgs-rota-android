import { useEffect, useState } from 'react'
import { Activity, RefreshCw } from 'lucide-react'
import { fetchTrackedEvents, type AnalyticsEvent, type AnalyticsEventName } from '@engines/analytics/EventTracker'
import { supabase as _supabase } from '@storage/supabase/client'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const sb = _supabase as any

const EVENT_LABELS: Record<AnalyticsEventName, { label: string; color: string }> = {
  session_start: { label: 'Oturum Başlangıcı', color: '#818cf8' },
  quiz_completed: { label: 'Test Tamamlama', color: '#10b981' },
  exam_completed: { label: 'Deneme Tamamlama', color: '#f59e0b' },
  task_completed: { label: 'Görev Tamamlama', color: '#38bdf8' },
  ai_coach_used: { label: 'AI Koç Kullanımı', color: '#c084fc' },
  streak_frozen: { label: 'Seri Dondurma', color: '#22d3ee' },
  paywall_viewed: { label: 'Lisans Ekranı', color: '#f43f5e' },
}

export function AdminAnalyticsPanel() {
  const [events, setEvents] = useState<AnalyticsEvent[]>([])
  const [mistakeBySubject, setMistakeBySubject] = useState<Array<{ subject: string; count: number }>>([])
  const [loading, setLoading] = useState(true)

  async function loadAnalytics() {
    setLoading(true)
    try {
      const [evList, { data: mistakes }] = await Promise.all([
        fetchTrackedEvents(),
        sb.from('mistake_records').select('subject_code').limit(500),
      ])
      setEvents(evList)

      const counts: Record<string, number> = {}
      for (const m of (mistakes ?? []) as Array<{ subject_code?: string }>) {
        const sc = (m.subject_code || 'diğer').toUpperCase()
        counts[sc] = (counts[sc] ?? 0) + 1
      }
      setMistakeBySubject(
        Object.entries(counts)
          .map(([subject, count]) => ({ subject, count }))
          .sort((a, b) => b.count - a.count)
          .slice(0, 6)
      )
    } catch {
      // ignore
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadAnalytics()
  }, [])

  const countsByName: Record<string, number> = {}
  for (const e of events) {
    countsByName[e.name] = (countsByName[e.name] ?? 0) + 1
  }

  // Last 7 days event distribution
  const days: Array<{ label: string; iso: string; count: number }> = []
  for (let i = 6; i >= 0; i--) {
    const d = new Date()
    d.setDate(d.getDate() - i)
    const iso = d.toISOString().slice(0, 10)
    days.push({
      iso,
      label: d.toLocaleDateString('tr-TR', { weekday: 'short' }),
      count: events.filter((e) => new Date(e.timestamp).toISOString().slice(0, 10) === iso).length,
    })
  }
  const maxDay = Math.max(1, ...days.map((d) => d.count))
  const maxMistake = Math.max(1, ...mistakeBySubject.map((m) => m.count))

  return (
    <div className="rounded-2xl border border-(--border-default) bg-(--bg-surface) p-5 space-y-4 mt-6">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-indigo-500/15 flex items-center justify-center">
            <Activity size={16} className="text-indigo-500" />
          </div>
          <div>
            <h3 className="text-sm font-black text-(--text-primary)">
              Öğrenci Davranış &amp; Analitik Panosu
            </h3>
            <p className="text-[11px] text-(--text-muted)">
              Bulut olay kayıtları ({events.length} olay) ve en çok hata yapılan dersler
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={loadAnalytics}
          className="px-2.5 py-1.5 rounded-xl bg-(--bg-subtle) border border-(--border-default) text-xs font-semibold text-(--text-primary) inline-flex items-center gap-1"
        >
          <RefreshCw size={12} className={loading ? 'animate-spin' : ''} />
          Yenile
        </button>
      </div>

      {/* Event counts */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
        {(Object.keys(EVENT_LABELS) as AnalyticsEventName[]).map((key) => {
          const meta = EVENT_LABELS[key]
          return (
            <div
              key={key}
              className="rounded-xl bg-(--bg-subtle) border border-(--border-default) p-2.5 text-center"
            >
              <p className="text-lg font-black tabular-nums" style={{ color: meta.color }}>
                {countsByName[key] ?? 0}
              </p>
              <p className="text-[10px] font-semibold text-(--text-muted) leading-tight mt-0.5">
                {meta.label}
              </p>
            </div>
          )
        })}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* 7-day activity */}
        <div className="rounded-xl bg-(--bg-subtle) border border-(--border-default) p-3.5">
          <p className="text-xs font-bold text-(--text-primary) mb-3">Son 7 Günlük Aktivite</p>
          <div className="flex items-end gap-2 h-24">
            {days.map((d) => (
              <div key={d.iso} className="flex-1 flex flex-col items-center gap-1">
                <div className="w-full flex items-end justify-center h-16">
                  <div
                    className="w-full max-w-[26px] rounded-t-md bg-indigo-500/80 transition-all"
                    style={{ height: `${Math.max(6, (d.count / maxDay) * 100)}%` }}
                    title={`${d.label}: ${d.count} olay`}
                  />
                </div>
                <span className="text-[10px] font-semibold text-(--text-muted)">{d.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Top mistake subjects */}
        <div className="rounded-xl bg-(--bg-subtle) border border-(--border-default) p-3.5">
          <p className="text-xs font-bold text-(--text-primary) mb-3">En Çok Hata Yapılan Dersler</p>
          {mistakeBySubject.length === 0 ? (
            <p className="text-xs text-(--text-muted) py-6 text-center">Henüz hata kaydı yok.</p>
          ) : (
            <div className="space-y-2">
              {mistakeBySubject.map((m) => (
                <div key={m.subject} className="space-y-0.5">
                  <div className="flex justify-between text-[11px] font-bold">
                    <span className="text-(--text-primary)">{m.subject}</span>
                    <span className="text-rose-500 tabular-nums">{m.count} hata</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-rose-500"
                      style={{ width: `${(m.count / maxMistake) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
