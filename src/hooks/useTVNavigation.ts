import { useEffect, useRef, useCallback } from 'react'

type Direction = 'up' | 'down' | 'left' | 'right' | 'enter' | 'back'

interface TVNavigationOptions {
  onNavigate?: (dir: Direction) => void
  enabled?: boolean
}

const KEY_MAP: Record<string, Direction> = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  Enter: 'enter',
  ' ': 'enter',
  Escape: 'back',
  Backspace: 'back',
}

export function useTVNavigation({ onNavigate, enabled = true }: TVNavigationOptions = {}) {
  const callbackRef = useRef(onNavigate)
  callbackRef.current = onNavigate

  useEffect(() => {
    if (!enabled) return

    function handleKeyDown(e: KeyboardEvent) {
      const dir = KEY_MAP[e.key]
      if (!dir) return
      if (dir === 'enter' && e.target instanceof HTMLButtonElement) return
      callbackRef.current?.(dir)
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [enabled])
}

export function useFocusTrap(containerRef: React.RefObject<HTMLElement | null>, enabled = true) {
  useEffect(() => {
    if (!enabled || !containerRef.current) return
    const el = containerRef.current
    const focusable = el.querySelectorAll<HTMLElement>(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    )
    if (focusable.length === 0) return
    const first = focusable[0]
    const last = focusable[focusable.length - 1]

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key !== 'Tab') return
      if (e.shiftKey) {
        if (document.activeElement === first) {
          e.preventDefault()
          last.focus()
        }
      } else {
        if (document.activeElement === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }

    el.addEventListener('keydown', handleKeyDown)
    first.focus()
    return () => el.removeEventListener('keydown', handleKeyDown)
  }, [enabled, containerRef])
}

export function useFocusableGrid(
  containerRef: React.RefObject<HTMLElement | null>,
  cols: number,
  enabled = true
) {
  const currentIndex = useRef(0)

  const focusItem = useCallback(
    (index: number) => {
      if (!containerRef.current) return
      const items = containerRef.current.querySelectorAll<HTMLElement>('[data-grid-item]')
      if (index < 0 || index >= items.length) return
      currentIndex.current = index
      items[index].focus()
    },
    [containerRef]
  )

  useTVNavigation({
    enabled,
    onNavigate: (dir) => {
      const idx = currentIndex.current
      if (dir === 'right') focusItem(idx + 1)
      else if (dir === 'left') focusItem(idx - 1)
      else if (dir === 'down') focusItem(idx + cols)
      else if (dir === 'up') focusItem(idx - cols)
    },
  })

  return { focusItem }
}
