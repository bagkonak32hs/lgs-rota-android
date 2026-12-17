import { useEffect } from 'react'
import { RouterProvider } from 'react-router-dom'
import { router } from './routes'
import { Providers } from './providers'
import { PasswordGate } from '@components/PasswordGate'
import { initNativeLifecycle } from '@platform/nativeLifecycle'

export default function App() {
  useEffect(() => {
    return initNativeLifecycle({
      onNavigate: (path) => {
        void router.navigate(path)
      },
      getCurrentPath: () => router.state.location.pathname,
    })
  }, [])

  return (
    <PasswordGate>
      <Providers>
        <RouterProvider router={router} />
      </Providers>
    </PasswordGate>
  )
}
