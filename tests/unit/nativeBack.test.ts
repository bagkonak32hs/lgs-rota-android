import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const listeners = vi.hoisted(() => ({} as Record<string, (e: unknown) => void>))
const exitApp = vi.hoisted(() => vi.fn())
vi.mock('@capacitor/core', async (original) => ({
  ...(await original<typeof import('@capacitor/core')>()),
  Capacitor: { isNativePlatform: () => true, getPlatform: () => 'android' },
}))
vi.mock('@capacitor/app', () => ({
  App: { exitApp, addListener: async (name: string, fn: (e: unknown) => void) => { listeners[name] = fn; return { remove: async () => {} } } },
}))
vi.mock('@capacitor/browser', () => ({ Browser: {} }))
vi.mock('@capacitor/status-bar', () => ({ StatusBar: { setStyle: async () => {}, setBackgroundColor: async () => {} }, Style: { Dark: 'DARK' } }))
vi.mock('@capacitor/splash-screen', () => ({ SplashScreen: { hide: async () => {} } }))
vi.mock('@capacitor/local-notifications', () => ({ LocalNotifications: {} }))
vi.mock('@storage/supabase/client', () => ({ supabase: { auth: {} } }))

import { initNativeLifecycle } from '@platform/nativeLifecycle'
import { setBackGuard } from '@platform/backGuard'

describe('Android geri tuşu', () => {
  const toast = vi.fn()
  let path = '/okulum/sinav/1'
  let stop: () => void
  const press = () => listeners.backButton!({})
  const back = vi.spyOn(window.history, 'back').mockImplementation(() => {})

  beforeEach(() => {
    vi.useFakeTimers({ now: 1_000_000 })
    path = '/okulum/sinav/1'
    window.history.pushState({}, '', path)
    toast.mockClear(); back.mockClear(); exitApp.mockClear()
    stop = initNativeLifecycle({ onNavigate: () => {}, onShowToast: toast, getCurrentPath: () => path })
  })
  afterEach(() => { stop(); setBackGuard(null); document.body.innerHTML = ''; vi.advanceTimersByTime(10_000); vi.useRealTimers() })

  it('sınav sürerken önce uyarır, iki saniye içindeki ikinci basışta çıkar', () => {
    setBackGuard('Sınavdan çıkmak için tekrar basın')
    press()
    expect(toast).toHaveBeenCalledWith('Sınavdan çıkmak için tekrar basın')
    expect(back).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1500)
    press()
    expect(back).toHaveBeenCalledTimes(1)
  })

  it('iki saniye geçince yeniden uyarır', () => {
    setBackGuard('uyarı')
    vi.advanceTimersByTime(5000)
    press(); vi.advanceTimersByTime(2500); press()
    expect(toast).toHaveBeenCalledTimes(2)
    expect(back).not.toHaveBeenCalled()
  })

  it('uyarı yoksa eskisi gibi doğrudan geri gider', () => {
    press()
    expect(back).toHaveBeenCalledTimes(1)
    expect(toast).not.toHaveBeenCalled()
  })

  it('açık pencereyi kapatır; sınavdan çıkarmaz ve uyarı saymaz', () => {
    setBackGuard('uyarı')
    document.body.innerHTML = '<div role="dialog" id="alt"></div><div role="dialog" id="ust"></div>'
    const own = vi.fn(), global = vi.fn()
    document.getElementById('ust')!.addEventListener('keydown', (e) => own(e.key))
    window.addEventListener('keydown', global, { once: true })
    press()
    expect(own).toHaveBeenCalledWith('Escape')
    expect(global).toHaveBeenCalled()
    expect(toast).not.toHaveBeenCalled()
    expect(back).not.toHaveBeenCalled()
  })

  it('tam ekran videoda ilk basış yalnızca tam ekranı kapatır, ikincisi geri gider', () => {
    const exit = vi.fn(async () => { Reflect.deleteProperty(document, 'fullscreenElement') })
    Object.defineProperty(document, 'fullscreenElement', { value: document.body, configurable: true })
    Object.defineProperty(document, 'exitFullscreen', { value: exit, configurable: true })
    press()
    expect(exit).toHaveBeenCalledTimes(1)
    expect(back).not.toHaveBeenCalled()
    press()
    expect(exit).toHaveBeenCalledTimes(1)
    expect(back).toHaveBeenCalledTimes(1)
    Reflect.deleteProperty(document, 'exitFullscreen')
  })

  it('kök sayfada ilk basış uyarır, ikincisi uygulamayı kapatır', () => {
    path = '/home'
    press()
    expect(toast).toHaveBeenCalledTimes(1)
    expect(exitApp).not.toHaveBeenCalled()
    press()
    expect(exitApp).toHaveBeenCalled()
  })
})
