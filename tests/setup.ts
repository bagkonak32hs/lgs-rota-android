// fake-indexeddb/auto → globalThis.indexedDB + IDBKeyRange + IDBCursor vb. tümünü patch'ler
// Bu import setup'ta EN BAŞTA olmalı; Dexie açılmadan önce IDB hazır olur
import 'fake-indexeddb/auto'

import { vi } from 'vitest'

// crypto.randomUUID + getRandomValues (jsdom'da eksik olabilir)
if (!globalThis.crypto?.randomUUID) {
  Object.defineProperty(globalThis, 'crypto', {
    value: {
      randomUUID: () => `${Math.random().toString(36).slice(2)}-${Date.now().toString(36)}`,
      getRandomValues: (arr: Uint8Array) => {
        for (let i = 0; i < arr.length; i++) arr[i] = Math.floor(Math.random() * 256)
        return arr
      },
      subtle: {} as SubtleCrypto,
    },
    configurable: true,
    writable: true,
  })
}

// matchMedia (jsdom'da yok)
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: vi.fn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
})

// URL.createObjectURL / revokeObjectURL (jsdom'da yok)
if (!globalThis.URL.createObjectURL) {
  globalThis.URL.createObjectURL = vi.fn(() => 'blob:mock-url')
  globalThis.URL.revokeObjectURL = vi.fn()
}
