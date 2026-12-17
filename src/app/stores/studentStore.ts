import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { immer } from 'zustand/middleware/immer'
import type { StudentProfile, StudentStats, StreakData, DailyTask, WeeklyTask } from '@core/types'

interface StudentState {
  profile: StudentProfile | null
  stats: StudentStats | null
  streak: StreakData | null
  todayTask: DailyTask | null
  weeklyTask: WeeklyTask | null

  setProfile: (profile: StudentProfile | null) => void
  setStats: (stats: StudentStats | null) => void
  setStreak: (streak: StreakData | null) => void
  setTodayTask: (task: DailyTask | null) => void
  setWeeklyTask: (task: WeeklyTask | null) => void
  setStudentData: (data: {
    profile?: StudentProfile | null
    stats?: StudentStats | null
    streak?: StreakData | null
    todayTask?: DailyTask | null
    weeklyTask?: WeeklyTask | null
  }) => void
  reset: () => void

  updateXP: (amount: number) => void
  updateStats: (patch: Partial<StudentStats>) => void
}

export const useStudentStore = create<StudentState>()(
  persist(
    immer((set) => ({
      profile: null,
      stats: null,
      streak: null,
      todayTask: null,
      weeklyTask: null,

      setProfile: (profile) =>
        set((s) => { s.profile = profile }),

      setStats: (stats) =>
        set((s) => { s.stats = stats }),

      setStreak: (streak) =>
        set((s) => { s.streak = streak }),

      setTodayTask: (task) =>
        set((s) => { s.todayTask = task }),

      setWeeklyTask: (task) =>
        set((s) => { s.weeklyTask = task }),

      setStudentData: (data) =>
        set((s) => {
          if ('profile' in data) s.profile = data.profile ?? null
          if ('stats' in data) s.stats = data.stats ?? null
          if ('streak' in data) s.streak = data.streak ?? null
          if ('todayTask' in data) s.todayTask = data.todayTask ?? null
          if ('weeklyTask' in data) s.weeklyTask = data.weeklyTask ?? null
        }),

      reset: () =>
        set((s) => {
          s.profile = null
          s.stats = null
          s.streak = null
          s.todayTask = null
          s.weeklyTask = null
        }),

      updateXP: (amount) =>
        set((s) => {
          if (s.stats) {
            s.stats.currentXP += amount
            s.stats.totalXP += amount
          }
        }),

      updateStats: (patch) =>
        set((s) => {
          if (s.stats) Object.assign(s.stats, patch)
        }),
    })),
    {
      name: 'lgs-student-store',
      partialize: (state) => ({
        profile: state.profile,
        stats: state.stats,
        streak: state.streak,
      }),
    }
  )
)
