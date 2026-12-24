import { useCallback, useEffect, useRef, useState } from 'react'
import { errorText } from './schoolUtils'

/** Veriyi yükler; bağımlılık değişince veya reload çağrılınca yeniler. Eski yanıtlar yok sayılır. */
export function useAsync<T>(load: () => Promise<T>, key: string) {
  const loadRef = useRef(load)
  useEffect(() => { loadRef.current = load })
  const [tick, setTick] = useState(0)
  const [state, setState] = useState<{ key: string; data?: T; error?: string }>({ key })

  useEffect(() => {
    let stale = false
    loadRef.current().then(
      (data) => { if (!stale) setState({ key, data }) },
      (e: unknown) => { if (!stale) setState((s) => ({ key, data: s.key === key ? s.data : undefined, error: errorText(e) })) },
    )
    return () => { stale = true }
  }, [key, tick])

  const reload = useCallback(() => setTick((t) => t + 1), [])
  const current = state.key === key ? state : { key }
  return { data: current.data as T | undefined, error: current.error as string | undefined, reload }
}

/** Yazma işlemlerini çalıştırır; hata ve bekleme durumunu tutar. Başarılıysa true döner. */
export function useAction() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const run = useCallback(async (fn: () => Promise<unknown>): Promise<boolean> => {
    setBusy(true)
    setError(null)
    try {
      await fn()
      return true
    } catch (e) {
      setError(errorText(e))
      return false
    } finally {
      setBusy(false)
    }
  }, [])
  return { busy, error, run }
}
