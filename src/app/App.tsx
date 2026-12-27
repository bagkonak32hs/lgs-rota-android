import { useEffect } from 'react'
import { RouterProvider } from 'react-router-dom'
import { router } from './routes'
import { Providers } from './providers'
import { initNativeLifecycle } from '@platform/nativeLifecycle'
import { useAppStore } from './stores/appStore'

export default function App() {
  useEffect(() => {
    return initNativeLifecycle({
      onNavigate: (path) => {
        void router.navigate(path)
      },
      onShowToast: (title) => useAppStore.getState().addToast({ type: 'warning', title, duration: 2000 }),
      getCurrentPath: () => router.state.location.pathname,
    })
  }, [])

  return (
    <Providers>
      <RouterProvider router={router} />
    </Providers>
  )
}
