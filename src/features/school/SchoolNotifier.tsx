import { useEffect } from 'react'
import { useNotificationStore } from '@app/stores/notificationStore'
import { useStudentStore } from '@app/stores/studentStore'
import { schoolApi } from './schoolApi'
import { liveApi } from './liveApi'
import { insightApi } from './insightApi'
import { staffApi } from './staffApi'
import { formatDate, formatDateTime } from './schoolUtils'

const REFRESH_MS = 5 * 60_000

async function sync(studentId: string, isCancelled: () => boolean): Promise<void> {
  const [home, tests, analysis, live] = await Promise.all([
    schoolApi.studentHome(studentId), staffApi.myTests(studentId).catch(() => []), insightApi.mine(studentId).catch(() => null),
    liveApi.mine(studentId).catch(() => []),
  ])
  if (isCancelled() || !home) return
  const key = `sk_school_seen_${studentId}`
  const seen = new Set<string>(JSON.parse(localStorage.getItem(key) ?? '[]') as string[])
  const items = [
    ...home.announcements.map((n) => ({ id: n.id, title: n.title, body: n.body, icon: '📢' })),
    ...home.exams.filter((e) => !e.attempt_id && new Date(e.ends_at) > new Date())
      .map((e) => ({ id: e.id, title: `Okul denemesi: ${e.title}`, body: `Başlangıç: ${formatDateTime(e.starts_at)}`, icon: '🏆' })),
    ...home.assignments.filter((a) => !a.done_at)
      .map((a) => ({ id: a.id, title: `Yeni ödev: ${a.title}`, body: `Son gün: ${formatDate(a.due_at)}`, icon: '📚' })),
    ...tests.filter((t) => !t.submitted_at)
      .map((t) => ({ id: t.id, title: `Yeni okul testi: ${t.title}`, body: `${t.question_count} soru · Son gün: ${formatDate(t.due_at)}`, icon: '📝' })),
    ...(analysis?.tasks ?? []).filter((t) => t.answered < t.target)
      .map((t) => ({ id: t.id, title: `Sana özel görev: ${t.topic_name}`, body: `${t.target} soru · Son gün: ${formatDate(t.due_at)}`, icon: '🎯' })),
    ...live.filter((e) => e.status !== 'over' && !e.submitted)
      .map((e) => ({ id: e.id, title: `Canlı sınav: ${e.title}`, body: `${e.question_count} soru · ${e.planned_at ? formatDateTime(e.planned_at) : 'Öğretmenin başlatacak'}`, icon: '🔴' })),
  ]
  for (const i of items) {
    const target = { link: `/okulum?id=${i.id}`, school: { ref: i.id, studentId } }
    if (!seen.has(i.id)) {
      useNotificationStore.getState().addNotification({ type: 'system', title: i.title, body: i.body, icon: i.icon, ...target })
    } else {
      // Bağlantı eklenmeden önce gelmiş bildirimler de tıklanabilir olsun
      useNotificationStore.setState((s) => s.notifications.some((n) => !n.link && n.title === i.title && n.body === i.body)
        ? { notifications: s.notifications.map((n) => !n.link && n.title === i.title && n.body === i.body ? { ...n, ...target } : n) }
        : s)
    }
    seen.add(i.id)
  }
  localStorage.setItem(key, JSON.stringify([...seen].slice(-200)))
}

/** Yeni ödev, deneme ve duyuruları uygulamanın bildirim ziline bir kez ekler; uygulama açıkken de yeniler. */
export default function SchoolNotifier() {
  const studentId = useStudentStore((s) => s.profile?.id)
  useEffect(() => {
    if (!studentId) return
    let cancelled = false
    let last = 0
    const refresh = () => {
      if (document.hidden || Date.now() - last < REFRESH_MS - 1000) return
      last = Date.now()
      sync(studentId, () => cancelled).catch(() => { /* bildirimler isteğe bağlı; Okulum sayfası hatayı ayrıca gösterir */ })
    }
    refresh()
    const timer = setInterval(refresh, REFRESH_MS)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      cancelled = true
      clearInterval(timer)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [studentId])
  return null
}
