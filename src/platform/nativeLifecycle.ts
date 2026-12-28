import { App } from '@capacitor/app'
import { Browser } from '@capacitor/browser'
import { StatusBar, Style } from '@capacitor/status-bar'
import { SplashScreen } from '@capacitor/splash-screen'
import { LocalNotifications } from '@capacitor/local-notifications'
import { supabase } from '@storage/supabase/client'
import { stopAmbientFocusSound } from '@utils/ambientFocusAudio'
import { stopSpeaking } from '@engines/audio/FocusAudioService'
import { isNativeAndroid } from './index'
import { getBackGuard } from './backGuard'

let initialized = false
let lastBackPress = 0
let lastGuardPress = 0

export interface NativeLifecycleHandlers {
  onNavigate: (path: string) => void
  onShowToast?: (message: string) => void
  getCurrentPath: () => string
}

export function initNativeLifecycle(handlers: NativeLifecycleHandlers): () => void {
  if (!isNativeAndroid() || initialized) return () => {}
  initialized = true

  void StatusBar.setStyle({ style: Style.Dark }).catch(() => {})
  void StatusBar.setBackgroundColor({ color: '#0f0f1a' }).catch(() => {})
  void SplashScreen.hide().catch(() => {})

  const urlSub = App.addListener('appUrlOpen', async ({ url }) => {
    try {
      await Browser.close().catch(() => {})
      const parsed = new URL(url)

      // Handle OAuth callback: com.lgsrota.app://auth/callback?code=... or #access_token=...
      if (url.includes('auth/callback')) {
        const code = parsed.searchParams.get('code')
        if (code) {
          await supabase.auth.exchangeCodeForSession(code)
        } else if (parsed.hash) {
          const hashParams = new URLSearchParams(parsed.hash.replace(/^#/, ''))
          const accessToken = hashParams.get('access_token')
          const refreshToken = hashParams.get('refresh_token')
          if (accessToken && refreshToken) {
            await supabase.auth.setSession({
              access_token: accessToken,
              refresh_token: refreshToken,
            })
          }
        }
        handlers.onNavigate('/auth/callback')
        return
      }

      // Handle App Links: https://lgsrota.app/quiz/practice -> /quiz/practice
      if (parsed.protocol === 'https:' && parsed.pathname) {
        handlers.onNavigate(`${parsed.pathname}${parsed.search}`)
      }
    } catch {
      // Ignore malformed deep links
    }
  })

  const backSub = App.addListener('backButton', () => {
    // 0. Tam ekran video: yalnızca tam ekrandan çık, sayfada kal
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => {})
      return
    }

    // 1. Close any open modal/dialog first
    const openDialog = [...document.querySelectorAll('[role="dialog"], [data-modal-open="true"]')].at(-1)
    if (openDialog) {
      // Pencerenin kendisine gönderilir: tuşu kendi içinde dinleyen de window'da dinleyen de duyar
      openDialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
      return
    }

    // 2. Süren sınav gibi sayfalardan yanlışlıkla çıkılmasın
    const warning = getBackGuard()
    if (warning) {
      const pressed = Date.now()
      if (pressed - lastGuardPress >= 2000) {
        lastGuardPress = pressed
        handlers.onShowToast?.(warning)
        return
      }
      lastGuardPress = 0
    }

    const path = handlers.getCurrentPath()
    const isRoot = path === '/home' || path === '/login' || path === '/'

    if (!isRoot && window.history.length > 1) {
      window.history.back()
      return
    }

    // Double-tap to exit on root screens
    const now = Date.now()
    if (now - lastBackPress < 2000) {
      void App.exitApp()
    } else {
      lastBackPress = now
      handlers.onShowToast?.('Çıkmak için tekrar geri tuşuna basın')
    }
  })

  const stateSub = App.addListener('appStateChange', ({ isActive }) => {
    if (!isActive) {
      stopAmbientFocusSound()
      stopSpeaking()
    }
  })

  return () => {
    void urlSub.then((h) => h.remove())
    void backSub.then((h) => h.remove())
    void stateSub.then((h) => h.remove())
    initialized = false
  }
}

export async function requestNotificationPermission(): Promise<boolean> {
  if (!isNativeAndroid()) return false
  try {
    const perm = await LocalNotifications.checkPermissions()
    if (perm.display === 'granted') return true
    const req = await LocalNotifications.requestPermissions()
    return req.display === 'granted'
  } catch {
    return false
  }
}

export async function scheduleStudyReminder(opts: {
  id: number
  title: string
  body: string
  hour: number
  minute: number
}): Promise<boolean> {
  if (!isNativeAndroid()) return false
  try {
    const granted = await requestNotificationPermission()
    if (!granted) return false
    await LocalNotifications.schedule({
      notifications: [
        {
          id: opts.id,
          title: opts.title,
          body: opts.body,
          schedule: {
            on: { hour: opts.hour, minute: opts.minute },
            repeats: true,
            allowWhileIdle: true,
          },
        },
      ],
    })
    return true
  } catch {
    return false
  }
}
