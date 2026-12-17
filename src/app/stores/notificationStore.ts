import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type NotificationType =
  | 'xp_gain'
  | 'badge'
  | 'daily_complete'
  | 'weekly_complete'
  | 'quiz_complete'
  | 'level_up'
  | 'streak'
  | 'system'

export interface AppNotification {
  id: string
  type: NotificationType
  title: string
  body: string
  icon: string
  createdAt: number
  read: boolean
}

interface NotificationState {
  notifications: AppNotification[]
  addNotification: (n: Omit<AppNotification, 'id' | 'createdAt' | 'read'>) => void
  markAllRead: () => void
  markRead: (id: string) => void
  clearAll: () => void
}

export const useNotificationStore = create<NotificationState>()(
  persist(
    (set) => ({
      notifications: [],
      addNotification: (n) =>
        set((s) => ({
          notifications: [
            { ...n, id: crypto.randomUUID(), createdAt: Date.now(), read: false },
            ...s.notifications,
          ].slice(0, 50),
        })),
      markAllRead: () =>
        set((s) => ({ notifications: s.notifications.map((n) => ({ ...n, read: true })) })),
      markRead: (id) =>
        set((s) => ({
          notifications: s.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
        })),
      clearAll: () => set({ notifications: [] }),
    }),
    { name: 'sk-notifications', partialize: (s) => ({ notifications: s.notifications }) }
  )
)
