import { useEffect } from 'react'
import { useAppStore } from './stores/appStore'

interface ProvidersProps {
  children: React.ReactNode
}

export function Providers({ children }: ProvidersProps) {
  const themeMode = useAppStore((s) => s.themeMode)
  const resolvedTheme = useAppStore((s) => s.resolvedTheme)
  const setIsOnline = useAppStore((s) => s.setIsOnline)
  const isTVMode = useAppStore((s) => s.isTVMode)

  // Apply theme on mount and changes
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', resolvedTheme)
  }, [resolvedTheme])

  // Apply TV mode class
  useEffect(() => {
    if (isTVMode) {
      document.documentElement.classList.add('tv-mode')
    } else {
      document.documentElement.classList.remove('tv-mode')
    }
  }, [isTVMode])

  // Online/offline listeners
  useEffect(() => {
    function handleOnline() { setIsOnline(true) }
    function handleOffline() { setIsOnline(false) }

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)

    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [setIsOnline])

  // System theme change listener
  useEffect(() => {
    if (themeMode !== 'system') return

    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    function handleChange(e: MediaQueryListEvent) {
      const theme = e.matches ? 'dark' : 'light'
      document.documentElement.setAttribute('data-theme', theme)
    }

    mq.addEventListener('change', handleChange)
    return () => mq.removeEventListener('change', handleChange)
  }, [themeMode])

  // Global keyboard shortcuts
  useEffect(() => {
    function handleKeydown(e: KeyboardEvent) {
      // Skip if user is in input/textarea
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return

      // Alt+T → toggle theme
      if (e.altKey && e.key === 't') {
        const store = useAppStore.getState()
        const next = store.resolvedTheme === 'dark' ? 'light' : 'dark'
        store.setThemeMode(next)
      }
    }

    window.addEventListener('keydown', handleKeydown)
    return () => window.removeEventListener('keydown', handleKeydown)
  }, [])

  return <>{children}</>
}
