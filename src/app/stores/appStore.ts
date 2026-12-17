import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { PlatformMode, Toast } from '@core/types'

type ThemeMode = 'light' | 'dark' | 'system'

interface AppState {
  // Theme
  themeMode: ThemeMode
  resolvedTheme: 'light' | 'dark'
  setThemeMode: (mode: ThemeMode) => void

  // Accessibility
  dyslexicFont: boolean
  setDyslexicFont: (enabled: boolean) => void

  // Platform
  platformMode: PlatformMode
  isTVMode: boolean
  setTVMode: (enabled: boolean) => void

  // Current student
  currentStudentId: string | null
  setCurrentStudentId: (id: string | null) => void

  // Online status
  isOnline: boolean
  setIsOnline: (online: boolean) => void

  // Toasts
  toasts: Toast[]
  addToast: (toast: Omit<Toast, 'id'>) => void
  removeToast: (id: string) => void

  // App ready
  isReady: boolean
  setIsReady: (ready: boolean) => void

  // License status
  hasValidLicense: boolean
  setHasValidLicense: (valid: boolean) => void
}

function detectPlatform(): PlatformMode {
  // @ts-ignore - Tauri specific
  if (typeof window.__TAURI__ !== 'undefined') return 'desktop'
  if (window.innerWidth >= 1280 && !('ontouchstart' in window)) return 'tv'
  return 'web'
}

function resolveTheme(mode: ThemeMode): 'light' | 'dark' {
  if (mode === 'system') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  }
  return mode
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      themeMode: 'system',
      resolvedTheme: resolveTheme('system'),
      setThemeMode: (mode) => {
        const resolved = resolveTheme(mode)
        document.documentElement.setAttribute('data-theme', resolved)
        set({ themeMode: mode, resolvedTheme: resolved })
      },

      dyslexicFont: false,
      setDyslexicFont: (enabled) => {
        if (enabled) document.documentElement.setAttribute('data-font', 'dyslexic')
        else document.documentElement.removeAttribute('data-font')
        set({ dyslexicFont: enabled })
      },

      platformMode: detectPlatform(),
      isTVMode: false,
      setTVMode: (enabled) => {
        if (enabled) {
          document.documentElement.classList.add('tv-mode')
        } else {
          document.documentElement.classList.remove('tv-mode')
        }
        set({ isTVMode: enabled })
      },

      currentStudentId: null,
      setCurrentStudentId: (id) => set({ currentStudentId: id }),

      isOnline: navigator.onLine,
      setIsOnline: (online) => set({ isOnline: online }),

      toasts: [],
      addToast: (toast) => {
        const id = crypto.randomUUID()
        const newToast = { ...toast, id }
        set((s) => ({ toasts: [...s.toasts, newToast] }))
        if (toast.duration !== 0) {
          setTimeout(() => get().removeToast(id), toast.duration ?? 4000)
        }
      },
      removeToast: (id) =>
        set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

      isReady: false,
      setIsReady: (ready) => set({ isReady: ready }),

      hasValidLicense: false,
      setHasValidLicense: (valid) => set({ hasValidLicense: valid }),
    }),
    {
      name: 'lgs-app-store',
      partialize: (state) => ({
        themeMode: state.themeMode,
        isTVMode: state.isTVMode,
        currentStudentId: state.currentStudentId,
      }),
    }
  )
)
