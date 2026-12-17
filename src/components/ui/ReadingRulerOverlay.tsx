import { useEffect, useState } from 'react'

interface ReadingRulerOverlayProps {
  active: boolean
}

export function ReadingRulerOverlay({ active }: ReadingRulerOverlayProps) {
  const [y, setY] = useState(() => (typeof window !== 'undefined' ? window.innerHeight * 0.42 : 300))

  useEffect(() => {
    if (!active) return
    const onMove = (e: PointerEvent) => {
      setY(e.clientY)
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => window.removeEventListener('pointermove', onMove)
  }, [active])

  if (!active) return null

  const bandHalf = 28
  const topHeight = Math.max(0, y - bandHalf)

  return (
    <div className="pointer-events-none fixed inset-0 z-[900]" aria-hidden="true">
      {/* Top dim */}
      <div
        className="w-full bg-slate-950/28 transition-[height] duration-75"
        style={{ height: `${topHeight}px` }}
      />
      {/* Active bright reading spotlight band */}
      <div
        className="w-full border-y border-indigo-400/50 bg-indigo-500/[0.04] shadow-[0_0_24px_rgba(99,102,241,0.12)]"
        style={{ height: `${bandHalf * 2}px` }}
      />
      {/* Bottom dim */}
      <div className="w-full flex-1 h-full bg-slate-950/28" />
    </div>
  )
}
