import { useEffect, useRef, useState } from 'react'
import { Eraser, Highlighter, PenTool, X, Eye, EyeOff } from 'lucide-react'

interface ScratchpadOverlayProps {
  open: boolean
  onClose: () => void
}

const PEN_COLORS = [
  { label: 'Siyah', value: '#0f172a' },
  { label: 'Mavi', value: '#2563eb' },
  { label: 'Kırmızı', value: '#dc2626' },
  { label: 'Yeşil', value: '#16a34a' },
]

const HIGHLIGHTER_COLORS = [
  { label: 'Sarı Fosforlu', value: '#fde047' },
  { label: 'Pembe Fosforlu', value: '#f472b6' },
  { label: 'Camgöbeği Fosforlu', value: '#67e8f9' },
]

export function ScratchpadOverlay({ open, onClose }: ScratchpadOverlayProps) {
  const penCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const highlighterCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const drawingRef = useRef(false)
  const [tool, setTool] = useState<'pen' | 'highlighter'>('pen')
  const [color, setColor] = useState(PEN_COLORS[0].value)
  const [transparentBg, setTransparentBg] = useState(true)

  useEffect(() => {
    if (!open) return
    const setupCanvas = (canvas: HTMLCanvasElement | null) => {
      if (!canvas) return
      const dpr = window.devicePixelRatio || 1
      const rect = canvas.parentElement?.getBoundingClientRect()
      const w = rect?.width ?? window.innerWidth
      const h = rect?.height ?? window.innerHeight
      canvas.width = w * dpr
      canvas.height = h * dpr
      canvas.style.width = `${w}px`
      canvas.style.height = `${h}px`
      const ctx = canvas.getContext('2d')
      if (ctx) {
        ctx.scale(dpr, dpr)
        ctx.lineCap = 'round'
        ctx.lineJoin = 'round'
      }
    }
    const resize = () => {
      setupCanvas(highlighterCanvasRef.current)
      setupCanvas(penCanvasRef.current)
    }
    resize()
    window.addEventListener('resize', resize)
    return () => window.removeEventListener('resize', resize)
  }, [open])

  if (!open) return null

  function getPoint(e: React.PointerEvent<HTMLCanvasElement>) {
    const rect = e.currentTarget.getBoundingClientRect()
    return { x: e.clientX - rect.left, y: e.clientY - rect.top }
  }

  function getActiveCtx() {
    const target = tool === 'highlighter' ? highlighterCanvasRef.current : penCanvasRef.current
    return target?.getContext('2d') ?? null
  }

  function handlePointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    const ctx = getActiveCtx()
    if (!ctx) return
    e.currentTarget.setPointerCapture(e.pointerId)
    const { x, y } = getPoint(e)
    ctx.globalAlpha = 1
    ctx.strokeStyle = color
    ctx.lineWidth = tool === 'highlighter' ? 20 : 2.5
    ctx.beginPath()
    ctx.moveTo(x, y)
    drawingRef.current = true
  }

  function handlePointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawingRef.current) return
    const ctx = getActiveCtx()
    if (!ctx) return
    const { x, y } = getPoint(e)
    ctx.lineTo(x, y)
    ctx.stroke()
  }

  function handlePointerUp() {
    drawingRef.current = false
  }

  function clearCanvas() {
    for (const canvas of [penCanvasRef.current, highlighterCanvasRef.current]) {
      const ctx = canvas?.getContext('2d')
      if (canvas && ctx) {
        ctx.clearRect(0, 0, canvas.width, canvas.height)
      }
    }
  }

  return (
    <div
      className="fixed inset-0 z-[1050] flex flex-col"
      style={{
        backgroundColor: transparentBg ? 'rgba(255, 255, 255, 0.04)' : 'rgba(255, 255, 255, 0.96)',
        backdropFilter: transparentBg ? 'none' : 'blur(4px)',
      }}
    >
      {/* Toolbar */}
      <div className="relative z-10 flex items-center justify-between gap-2 px-4 py-2.5 bg-white/95 dark:bg-slate-900/95 border-b border-slate-200 dark:border-slate-700 shadow-sm">
        <div className="flex items-center gap-2">
          <PenTool size={15} className="text-indigo-600" />
          <span className="text-xs font-bold text-slate-800 dark:text-slate-100">Karalama Tahtası</span>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center rounded-lg bg-slate-100 dark:bg-slate-800 p-0.5 mr-1">
            <button
              type="button"
              onClick={() => {
                setTool('pen')
                setColor(PEN_COLORS[0].value)
              }}
              className={`flex items-center gap-1 px-2 py-1 rounded-md text-xs font-semibold transition ${
                tool === 'pen'
                  ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-300 shadow-xs'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <PenTool size={12} />
              Kalem
            </button>
            <button
              type="button"
              onClick={() => {
                setTool('highlighter')
                setColor(HIGHLIGHTER_COLORS[0].value)
              }}
              className={`flex items-center gap-1 px-2 py-1 rounded-md text-xs font-semibold transition ${
                tool === 'highlighter'
                  ? 'bg-amber-200 text-amber-950 shadow-xs'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Highlighter size={12} />
              Fosforlu
            </button>
          </div>

          {(tool === 'pen' ? PEN_COLORS : HIGHLIGHTER_COLORS).map((c) => (
            <button
              key={c.value}
              type="button"
              aria-label={c.label}
              onClick={() => setColor(c.value)}
              className="w-6 h-6 rounded-full border-2 transition-transform"
              style={{
                backgroundColor: c.value,
                borderColor: color === c.value ? '#6366f1' : '#e2e8f0',
                transform: color === c.value ? 'scale(1.15)' : 'scale(1)',
              }}
            />
          ))}

          <button
            type="button"
            onClick={() => setTransparentBg((v) => !v)}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200"
            title={transparentBg ? 'Opak kağıda geç' : 'Soruyu gör (Şeffaf)'}
          >
            {transparentBg ? <Eye size={13} /> : <EyeOff size={13} />}
            <span className="hidden sm:inline">{transparentBg ? 'Şeffaf' : 'Kağıt'}</span>
          </button>

          <button
            type="button"
            onClick={clearCanvas}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-amber-50 text-amber-700 hover:bg-amber-100"
          >
            <Eraser size={13} />
            Temizle
          </button>

          <button
            type="button"
            onClick={onClose}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold bg-slate-900 text-white hover:bg-slate-700"
          >
            <X size={13} />
            Kapat
          </button>
        </div>
      </div>

      {/* Stacked responsive drawing canvases (highlighter layer keeps text underneath crisp) */}
      <div className="relative flex-1 w-full h-full overflow-hidden">
        <canvas
          ref={highlighterCanvasRef}
          className="pointer-events-none absolute inset-0 w-full h-full"
          style={{
            opacity: 0.36,
            mixBlendMode: transparentBg ? 'multiply' : 'normal',
          }}
        />
        <canvas
          ref={penCanvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="absolute inset-0 w-full h-full cursor-crosshair"
          style={{ touchAction: 'none' }}
        />
      </div>
    </div>
  )
}
