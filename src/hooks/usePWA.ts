import { useState, useEffect, useRef } from 'react'
import { isNativeAndroid } from '@platform/index'

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

export function usePWA() {
  const [needRefresh, setNeedRefresh] = useState(false)
  const [canInstall, setCanInstall] = useState(false)
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const updateSWRef = useRef<((reload?: boolean) => Promise<void>) | null>(null)
  const nativeAndroid = isNativeAndroid()

  // Register service worker after mount — errors are swallowed so app never crashes
  useEffect(() => {
    if (nativeAndroid) return
    import('virtual:pwa-register')
      .then(({ registerSW }) => {
        const updateSW = registerSW({
          onNeedRefresh() { setNeedRefresh(true) },
          onRegistered(r) {
            if (r) setInterval(() => r.update(), 60 * 60 * 1000)
          },
        })
        updateSWRef.current = updateSW
      })
      .catch(() => { /* SW unavailable in dev or unsupported browser */ })
  }, [nativeAndroid])

  // Install prompt
  useEffect(() => {
    if (nativeAndroid) return
    const handler = (e: Event) => {
      e.preventDefault()
      setDeferredPrompt(e as BeforeInstallPromptEvent)
      setCanInstall(true)
    }
    window.addEventListener('beforeinstallprompt', handler)
    window.addEventListener('appinstalled', () => { setCanInstall(false) })
    return () => window.removeEventListener('beforeinstallprompt', handler)
  }, [nativeAndroid])

  const install = async () => {
    if (!deferredPrompt) return
    deferredPrompt.prompt()
    const { outcome } = await deferredPrompt.userChoice
    if (outcome === 'accepted') setCanInstall(false)
    setDeferredPrompt(null)
  }

  const dismissUpdate = () => setNeedRefresh(false)
  const applyUpdate = () => { updateSWRef.current?.(true) }

  return { canInstall, install, needRefresh, dismissUpdate, applyUpdate }
}
