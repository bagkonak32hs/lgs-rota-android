import { useState, useRef, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Pencil, Eraser, Trash2, Calculator, Type } from 'lucide-react'

interface MathToolsPanelProps {
  open: boolean
  onClose: () => void
}

// ── Expression evaluator ──────────────────────────────────────────────────────

function evalExpr(raw: string): string {
  try {
    let js = raw
      .replace(/×/g, '*')
      .replace(/÷/g, '/')
      .replace(/−/g, '-')
      .replace(/\^/g, '**')
      .replace(/π/g, String(Math.PI))
      .replace(/(\d+\.?\d*)%/g, '($1/100)')

    for (let i = 0; i < 3; i++) {
      js = js
        .replace(/sin\(([^()]+)\)/g, (_, a) => `Math.sin((${a})*Math.PI/180)`)
        .replace(/cos\(([^()]+)\)/g, (_, a) => `Math.cos((${a})*Math.PI/180)`)
        .replace(/tan\(([^()]+)\)/g, (_, a) => `Math.tan((${a})*Math.PI/180)`)
        .replace(/log\(([^()]+)\)/g, (_, a) => `Math.log10(${a})`)
        .replace(/√\(([^()]+)\)/g, (_, a) => `Math.sqrt(${a})`)
    }

    // eslint-disable-next-line no-new-func
    const result = Function('"use strict"; return (' + js + ')')()
    if (typeof result !== 'number' || !isFinite(result)) return 'Hata'
    return parseFloat(result.toFixed(10)).toString()
  } catch {
    return 'Hata'
  }
}

// ── Scientific Calculator ─────────────────────────────────────────────────────

const BUTTON_ROWS = [
  ['sin(', 'cos(', 'tan(', 'log('],
  ['√(',   'x²',   'π',    'AC' ],
  ['%',    '(',    ')',    '⌫'  ],
  ['7',    '8',    '9',    '÷'  ],
  ['4',    '5',    '6',    '×'  ],
  ['1',    '2',    '3',    '−'  ],
  ['±',    '0',    '.',    '+'  ],
] as const

function btnStyle(key: string, dark: boolean): string {
  const base = 'flex items-center justify-center rounded-xl font-bold select-none active:scale-95 transition-all duration-75 text-sm'
  if (key === 'AC') return `${base} bg-rose-500 text-white`
  if (key === '⌫') return `${base} ${dark ? 'bg-orange-900/40 text-orange-400' : 'bg-orange-100 text-orange-700'}`
  if (/^(sin\(|cos\(|tan\(|log\(|√\()$/.test(key))
    return `${base} ${dark ? 'bg-indigo-900/40 text-indigo-400' : 'bg-indigo-100 text-indigo-700'} text-xs`
  if (/^(x²|π)$/.test(key))
    return `${base} ${dark ? 'bg-indigo-900/20 text-indigo-400' : 'bg-indigo-50 text-indigo-600'}`
  if (/^[()%±]$/.test(key))
    return `${base} ${dark ? 'bg-white/5 text-white/50' : 'bg-[var(--bg-subtle)] text-[var(--text-muted)]'}`
  if (/^[÷×−+]$/.test(key))
    return `${base} ${dark ? 'bg-amber-900/30 text-amber-400' : 'bg-amber-100 text-amber-700'}`
  return `${base} ${dark
    ? 'bg-white/8 text-white border border-white/10'
    : 'bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-default)]'}`
}

function ScientificCalculator() {
  const [expr, setExpr] = useState('0')
  const afterEvalRef = useRef(false)

  const [dark, setDark] = useState(false)
  useEffect(() => {
    const check = () =>
      setDark(
        document.documentElement.dataset.theme === 'dark' ||
        (!document.documentElement.dataset.theme &&
          window.matchMedia('(prefers-color-scheme: dark)').matches)
      )
    check()
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    mq.addEventListener('change', check)
    const mo = new MutationObserver(check)
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    return () => { mq.removeEventListener('change', check); mo.disconnect() }
  }, [])

  const press = useCallback((key: string) => {
    setExpr((prev) => {
      const ae = afterEvalRef.current
      switch (key) {
        case 'AC':
          afterEvalRef.current = false
          return '0'
        case '⌫':
          afterEvalRef.current = false
          if (prev.length <= 1) return '0'
          for (const t of ['sin(', 'cos(', 'tan(', 'log(', '√(']) {
            if (prev.endsWith(t)) return prev.slice(0, -t.length) || '0'
          }
          return prev.slice(0, -1) || '0'
        case '=': {
          afterEvalRef.current = true
          return evalExpr(prev)
        }
        case '±':
          afterEvalRef.current = false
          return prev.startsWith('-') ? prev.slice(1) : '-' + prev
        case 'x²':
          afterEvalRef.current = false
          return `(${prev})^2`
        case 'π':
          afterEvalRef.current = false
          return prev === '0' || ae ? 'π' : prev + 'π'
        default: {
          afterEvalRef.current = false
          const isNum = /[0-9.]/.test(key)
          const isOp = /[+\-×÷]/.test(key)
          if (prev === '0' && isNum && key !== '.') return key
          if (ae && isOp) return prev + key
          if (ae && isNum) return key
          return prev + key
        }
      }
    })
  }, [])

  const panelBg = dark ? 'bg-[#0d1117]' : 'bg-[var(--bg-base)]'
  const displayBg = dark ? 'bg-[#161b22] border-white/10' : 'bg-[var(--bg-subtle)] border-[var(--border-default)]'
  const displayText = dark ? 'text-white' : 'text-[var(--text-primary)]'

  return (
    <div className={`flex flex-col h-full ${panelBg}`}>
      <div className={`mx-3 mt-1 mb-2 px-4 py-3 rounded-xl border ${displayBg}`}>
        <p className={`text-right text-2xl font-black truncate tabular-nums leading-tight ${displayText}`}
           style={{ minHeight: '2rem', fontVariantNumeric: 'tabular-nums' }}>
          {expr}
        </p>
      </div>

      <div className="flex-1 flex flex-col gap-1.5 px-3 pb-3">
        {BUTTON_ROWS.map((row, ri) => (
          <div key={ri} className="flex-1 grid grid-cols-4 gap-1.5">
            {row.map((key) => (
              <button key={key} className={btnStyle(key, dark)} onClick={() => press(key)}>
                {key}
              </button>
            ))}
          </div>
        ))}
        <button
          className="w-full rounded-xl text-lg font-black text-white active:scale-95 transition-all duration-75 flex-shrink-0"
          style={{
            height: 44,
            background: 'linear-gradient(135deg,#6366f1,#8b5cf6)',
            boxShadow: '0 4px 15px rgba(99,102,241,0.35)',
          }}
          onClick={() => press('=')}
        >
          =
        </button>
      </div>
    </div>
  )
}

// ── Drawing Board ─────────────────────────────────────────────────────────────

type DrawMode = 'pen' | 'eraser' | 'text'

const DRAW_COLORS = ['#1e293b', '#ef4444', '#3b82f6', '#22c55e', '#f59e0b', '#8b5cf6']
const DRAW_WIDTHS = [2, 4, 7]

function DrawingBoard() {
  const containerRef = useRef<HTMLDivElement>(null)
  const canvasRef    = useRef<HTMLCanvasElement>(null)
  const textInputRef = useRef<HTMLInputElement>(null)

  const isDrawing = useRef(false)
  const lastPos   = useRef<{ x: number; y: number } | null>(null)

  const [color,     setColor]     = useState('#1e293b')
  const [mode,      setMode]      = useState<DrawMode>('pen')
  const [lineWidth, setLineWidth] = useState(3)

  // Mutable refs so native event listeners never go stale
  const colorRef     = useRef(color)
  const modeRef      = useRef(mode)
  const lineWidthRef = useRef(lineWidth)
  useEffect(() => { colorRef.current     = color     }, [color])
  useEffect(() => { modeRef.current      = mode      }, [mode])
  useEffect(() => { lineWidthRef.current = lineWidth }, [lineWidth])

  // Text-mode state
  const [textPos,   setTextPos]   = useState<{ x: number; y: number } | null>(null)
  const [textValue, setTextValue] = useState('')

  // Stable setter ref so native mousedown handler can update React state
  const openTextInput = useRef((pos: { x: number; y: number }) => {
    setTextPos(pos)
    setTextValue('')
  })

  // Auto-focus text input when it appears
  useEffect(() => {
    if (textPos) textInputRef.current?.focus()
  }, [textPos])

  // ── Canvas resize ──────────────────────────────────────────────────────────
  useEffect(() => {
    const container = containerRef.current
    const canvas    = canvasRef.current
    if (!container || !canvas) return

    const syncSize = () => {
      const { width, height } = container.getBoundingClientRect()
      if (!width || !height) return
      const tmp = document.createElement('canvas')
      tmp.width  = canvas.width
      tmp.height = canvas.height
      tmp.getContext('2d')?.drawImage(canvas, 0, 0)
      canvas.width  = width
      canvas.height = height
      canvas.getContext('2d')?.drawImage(tmp, 0, 0)
    }

    syncSize()
    const ro = new ResizeObserver(syncSize)
    ro.observe(container)
    return () => ro.disconnect()
  }, [])

  // ── Draw line ──────────────────────────────────────────────────────────────
  const drawLine = useCallback(
    (from: { x: number; y: number }, to: { x: number; y: number }) => {
      const ctx = canvasRef.current?.getContext('2d')
      if (!ctx) return
      ctx.beginPath()
      ctx.moveTo(from.x, from.y)
      ctx.lineTo(to.x, to.y)
      ctx.strokeStyle = modeRef.current === 'eraser' ? '#ffffff' : colorRef.current
      ctx.lineWidth   = modeRef.current === 'eraser' ? 22 : lineWidthRef.current
      ctx.lineCap     = 'round'
      ctx.lineJoin    = 'round'
      ctx.stroke()
    },
    []
  )

  // ── Commit typed text to canvas ────────────────────────────────────────────
  const commitText = useCallback(() => {
    setTextPos((pos) => {
      if (!pos) return null
      const val = textValue.trim()
      if (val) {
        const ctx = canvasRef.current?.getContext('2d')
        if (ctx) {
          ctx.font         = `bold 16px system-ui, -apple-system, sans-serif`
          ctx.fillStyle    = colorRef.current
          ctx.textBaseline = 'top'
          ctx.fillText(val, pos.x, pos.y)
        }
      }
      setTextValue('')
      return null
    })
  }, [textValue])

  // ── Native event listeners (passive:false for touchmove) ───────────────────
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const r = () => canvas.getBoundingClientRect()

    const touchStart = (e: TouchEvent) => {
      e.preventDefault()
      if (modeRef.current === 'text') {
        const rect = r()
        const t = e.touches[0]
        openTextInput.current({ x: t.clientX - rect.left, y: t.clientY - rect.top })
        return
      }
      const rect = r()
      const t = e.touches[0]
      isDrawing.current = true
      lastPos.current = { x: t.clientX - rect.left, y: t.clientY - rect.top }
    }
    const touchMove = (e: TouchEvent) => {
      e.preventDefault()
      if (modeRef.current === 'text') return
      if (!isDrawing.current || !lastPos.current) return
      const rect = r()
      const t = e.touches[0]
      const pos = { x: t.clientX - rect.left, y: t.clientY - rect.top }
      drawLine(lastPos.current, pos)
      lastPos.current = pos
    }
    const touchEnd = () => { isDrawing.current = false; lastPos.current = null }

    const mouseDown = (e: MouseEvent) => {
      const rect = r()
      const pos  = { x: e.clientX - rect.left, y: e.clientY - rect.top }
      if (modeRef.current === 'text') {
        openTextInput.current(pos)
        return
      }
      isDrawing.current = true
      lastPos.current   = pos
    }
    const mouseMove = (e: MouseEvent) => {
      if (modeRef.current === 'text' || !isDrawing.current || !lastPos.current) return
      const rect = r()
      const pos  = { x: e.clientX - rect.left, y: e.clientY - rect.top }
      drawLine(lastPos.current, pos)
      lastPos.current = pos
    }
    const mouseUp = () => { isDrawing.current = false; lastPos.current = null }

    canvas.addEventListener('touchstart', touchStart, { passive: false })
    canvas.addEventListener('touchmove',  touchMove,  { passive: false })
    canvas.addEventListener('touchend',   touchEnd)
    canvas.addEventListener('mousedown',  mouseDown)
    canvas.addEventListener('mousemove',  mouseMove)
    canvas.addEventListener('mouseup',    mouseUp)
    canvas.addEventListener('mouseleave', mouseUp)

    return () => {
      canvas.removeEventListener('touchstart', touchStart)
      canvas.removeEventListener('touchmove',  touchMove)
      canvas.removeEventListener('touchend',   touchEnd)
      canvas.removeEventListener('mousedown',  mouseDown)
      canvas.removeEventListener('mousemove',  mouseMove)
      canvas.removeEventListener('mouseup',    mouseUp)
      canvas.removeEventListener('mouseleave', mouseUp)
    }
  }, [drawLine])

  const clearCanvas = () => {
    const c = canvasRef.current
    if (c) c.getContext('2d')?.clearRect(0, 0, c.width, c.height)
    setTextPos(null)
    setTextValue('')
  }

  const canvasCursor =
    mode === 'eraser' ? 'cell' :
    mode === 'text'   ? 'text' :
    'crosshair'

  return (
    <div className="flex flex-col h-full">
      {/* ── Toolbar ── */}
      <div className="flex items-center gap-1.5 px-3 py-2 border-b border-[var(--border-default)] bg-[var(--bg-surface)] flex-shrink-0">
        {/* Pen */}
        <button
          onClick={() => setMode('pen')}
          title="Kalem"
          className={`p-1.5 rounded-lg transition-colors ${
            mode === 'pen'
              ? 'bg-indigo-100 text-indigo-600'
              : 'text-[var(--text-muted)] hover:bg-[var(--bg-subtle)]'
          }`}
        >
          <Pencil size={14} />
        </button>

        {/* Text */}
        <button
          onClick={() => { setMode('text'); setTextPos(null) }}
          title="Metin Yaz (T)"
          className={`p-1.5 rounded-lg transition-colors ${
            mode === 'text'
              ? 'bg-emerald-100 text-emerald-600'
              : 'text-[var(--text-muted)] hover:bg-[var(--bg-subtle)]'
          }`}
        >
          <Type size={14} />
        </button>

        {/* Eraser */}
        <button
          onClick={() => setMode('eraser')}
          title="Silgi"
          className={`p-1.5 rounded-lg transition-colors ${
            mode === 'eraser'
              ? 'bg-rose-100 text-rose-600'
              : 'text-[var(--text-muted)] hover:bg-[var(--bg-subtle)]'
          }`}
        >
          <Eraser size={14} />
        </button>

        <div className="w-px h-4 bg-[var(--border-default)] mx-0.5" />

        {/* Colors */}
        {DRAW_COLORS.map((c) => (
          <button
            key={c}
            onClick={() => { setColor(c); if (mode === 'eraser') setMode('pen') }}
            style={{
              width: 17,
              height: 17,
              borderRadius: '50%',
              background: c,
              flexShrink: 0,
              outline: color === c && mode !== 'eraser' ? `2px solid ${c}` : 'none',
              outlineOffset: 2,
              transform: color === c && mode !== 'eraser' ? 'scale(1.2)' : 'scale(1)',
              transition: 'transform 0.1s',
            }}
          />
        ))}

        <div className="w-px h-4 bg-[var(--border-default)] mx-0.5" />

        {/* Line widths (hidden in text mode) */}
        {mode !== 'text' && DRAW_WIDTHS.map((w) => (
          <button
            key={w}
            onClick={() => { setLineWidth(w); if (mode === 'eraser') setMode('pen') }}
            style={{
              width: w + 8,
              height: w + 8,
              borderRadius: '50%',
              flexShrink: 0,
              background: lineWidth === w && mode === 'pen' ? '#6366f1' : 'var(--text-primary)',
              opacity: lineWidth === w && mode === 'pen' ? 1 : 0.25,
              transition: 'opacity 0.1s, background 0.1s',
            }}
          />
        ))}

        {/* Text mode hint */}
        {mode === 'text' && (
          <span className="text-[10px] text-emerald-600 font-semibold px-1">
            Tuvale tıkla → yaz → Enter
          </span>
        )}

        <div className="flex-1" />

        <button
          onClick={clearCanvas}
          title="Temizle"
          className="p-1.5 rounded-lg text-[var(--text-muted)] hover:bg-rose-50 hover:text-rose-600 transition-colors"
        >
          <Trash2 size={14} />
        </button>
      </div>

      {/* ── Canvas area ── */}
      <div ref={containerRef} className="flex-1 relative bg-white overflow-hidden">
        <canvas
          ref={canvasRef}
          className="absolute inset-0"
          style={{ touchAction: 'none', cursor: canvasCursor }}
        />

        {/* Floating text input — appears at click position in text mode */}
        <AnimatePresence>
          {textPos && (
            <motion.div
              key="textinput"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.08 }}
              className="absolute z-10"
              style={{
                left: Math.min(textPos.x, (containerRef.current?.clientWidth ?? 300) - 160),
                top:  Math.max(textPos.y - 4, 4),
              }}
            >
              <input
                ref={textInputRef}
                type="text"
                value={textValue}
                placeholder="Yaz, Enter ile bitir"
                onChange={(e) => setTextValue(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') { e.preventDefault(); commitText() }
                  if (e.key === 'Escape') { setTextPos(null); setTextValue('') }
                }}
                className="rounded-md px-2 py-0.5 text-base font-bold outline-none min-w-[120px] max-w-[220px]"
                style={{
                  fontFamily: 'system-ui, -apple-system, sans-serif',
                  fontSize: 16,
                  color: color,
                  background: 'rgba(255,255,255,0.92)',
                  border: `1.5px solid ${color}`,
                  boxShadow: `0 0 0 3px ${color}22`,
                  backdropFilter: 'blur(4px)',
                }}
              />
              <div
                className="text-[9px] font-semibold mt-0.5 text-center opacity-60"
                style={{ color }}
              >
                Enter ✓ · Esc ✗
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Dot grid */}
        <svg
          className="absolute inset-0 pointer-events-none"
          style={{ opacity: 0.07 }}
          width="100%"
          height="100%"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <pattern id="mathgrid" width="24" height="24" patternUnits="userSpaceOnUse">
              <circle cx="0"  cy="0"  r="1" fill="#64748b" />
              <circle cx="24" cy="0"  r="1" fill="#64748b" />
              <circle cx="0"  cy="24" r="1" fill="#64748b" />
              <circle cx="24" cy="24" r="1" fill="#64748b" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#mathgrid)" />
        </svg>
      </div>
    </div>
  )
}

// ── Main Panel ────────────────────────────────────────────────────────────────

export function MathToolsPanel({ open, onClose }: MathToolsPanelProps) {
  const [tab, setTab] = useState<'draw' | 'calc'>('draw')

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 pointer-events-none"
            style={{ zIndex: 1055, background: 'rgba(0,0,0,0.25)' }}
          />

          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 32, stiffness: 420 }}
            className="fixed bottom-0 left-0 right-0 flex flex-col rounded-t-2xl overflow-hidden shadow-2xl"
            style={{
              zIndex: 1060,
              height: 'min(60vh, 540px)',
              background: 'var(--bg-base)',
              borderTop: '1px solid var(--border-default)',
            }}
          >
            {/* Handle */}
            <div className="flex justify-center pt-2.5 flex-shrink-0">
              <div className="rounded-full" style={{ width: 36, height: 4, background: 'var(--border-default)' }} />
            </div>

            {/* Tab bar */}
            <div className="flex items-center px-3 pt-2 pb-0 gap-2 flex-shrink-0">
              <div className="flex flex-1 rounded-xl p-1 gap-1" style={{ background: 'var(--bg-subtle)' }}>
                <button
                  onClick={() => setTab('draw')}
                  className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    tab === 'draw'
                      ? 'bg-white text-[var(--text-primary)] shadow-sm'
                      : 'text-[var(--text-muted)]'
                  }`}
                >
                  <Pencil size={11} />
                  Çizim Tahtası
                </button>
                <button
                  onClick={() => setTab('calc')}
                  className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    tab === 'calc'
                      ? 'bg-white text-[var(--text-primary)] shadow-sm'
                      : 'text-[var(--text-muted)]'
                  }`}
                >
                  <Calculator size={11} />
                  Hesap Makinası
                </button>
              </div>
              <button
                onClick={onClose}
                className="w-8 h-8 rounded-xl flex items-center justify-center transition-colors flex-shrink-0"
                style={{ background: 'var(--bg-subtle)', color: 'var(--text-muted)' }}
              >
                <X size={16} />
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-hidden mt-2">
              {tab === 'draw' ? <DrawingBoard /> : <ScientificCalculator />}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}
