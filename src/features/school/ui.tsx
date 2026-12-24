import { useEffect, useState } from 'react'
import { AlertCircle, Check, CheckCircle2, Copy, type LucideIcon } from 'lucide-react'
import { Button } from '@components/ui/Button'
import { cn } from '@utils/cn'
import { copyToClipboard } from '@platform/index'

export const inputClass =
  'w-full min-h-11 px-3.5 py-2 rounded-xl bg-(--bg-subtle) border border-(--border-default) text-sm text-(--text-primary) placeholder:text-(--text-muted) outline-none focus:border-indigo-400'

export function Field({ label, className, children }: { label: string; className?: string; children: React.ReactNode }) {
  return (
    <label className={cn('block space-y-1.5', className)}>
      <span className="block text-xs font-semibold text-(--text-secondary)">{label}</span>
      {children}
    </label>
  )
}

export function Notice({ kind, children }: { kind: 'error' | 'success' | 'info'; children: React.ReactNode }) {
  const Icon = kind === 'success' ? CheckCircle2 : AlertCircle
  return (
    <div
      role={kind === 'error' ? 'alert' : 'status'}
      className={cn(
        'flex items-start gap-2 rounded-xl border px-3.5 py-2.5 text-sm text-(--text-primary)',
        kind === 'error' && 'bg-red-500/10 border-red-500/30',
        kind === 'success' && 'bg-emerald-500/10 border-emerald-500/30',
        kind === 'info' && 'bg-indigo-500/10 border-indigo-500/30',
      )}
    >
      <Icon
        size={16}
        className={cn('mt-0.5 shrink-0', kind === 'error' ? 'text-red-500' : kind === 'success' ? 'text-emerald-500' : 'text-indigo-500')}
      />
      <div className="min-w-0">{children}</div>
    </div>
  )
}

export function CopyCode({ code }: { code: string }) {
  const [copied, setCopied] = useState(false)
  async function copy() {
    if (!(await copyToClipboard(code))) return // pano izni yoksa kod ekranda seçilebilir
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }
  return (
    <span className="inline-flex items-center gap-1">
      <code className="text-xs font-bold tabular-nums text-(--text-primary) select-all">{code}</code>
      <button
        type="button"
        onClick={copy}
        aria-label={copied ? 'Kopyalandı' : `${code} kodunu kopyala`}
        className="p-1.5 rounded-lg text-(--text-muted) hover:bg-(--bg-subtle) hover:text-(--text-primary)"
      >
        {copied ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}
      </button>
    </span>
  )
}

/** İlk tıklamada onay ister, ikinci tıklamada çalışır; 4 saniye sonra eski haline döner. */
export function ConfirmButton({ label, confirmLabel, onConfirm, disabled }: {
  label: string
  confirmLabel: string
  onConfirm: () => void
  disabled?: boolean
}) {
  const [armed, setArmed] = useState(false)
  useEffect(() => {
    if (!armed) return
    const t = setTimeout(() => setArmed(false), 4000)
    return () => clearTimeout(t)
  }, [armed])
  return (
    <Button
      type="button"
      size="xs"
      variant={armed ? 'danger' : 'ghost'}
      disabled={disabled}
      onClick={() => {
        if (armed) onConfirm()
        setArmed(!armed)
      }}
    >
      {armed ? confirmLabel : label}
    </Button>
  )
}

/** Telefonda her satır etiketli bir karta dönüşür. Hücreye data-label verin. */
export const responsiveTable = {
  head: 'max-sm:sr-only',
  body: 'max-sm:block max-sm:space-y-2.5 sm:divide-y sm:divide-(--border-subtle) text-(--text-secondary) tabular-nums',
  row: 'max-sm:block max-sm:rounded-xl max-sm:border max-sm:border-(--border-default) max-sm:bg-(--bg-subtle) max-sm:p-3.5',
  title: 'max-sm:block max-sm:p-0 max-sm:pb-1.5 max-sm:text-left font-semibold text-(--text-primary) sm:min-w-36',
  cell: 'max-sm:flex max-sm:items-center max-sm:justify-between max-sm:gap-4 max-sm:px-0 max-sm:py-1 max-sm:text-right max-sm:empty:hidden max-sm:before:content-[attr(data-label)] max-sm:before:shrink-0 max-sm:before:text-left max-sm:before:text-xs max-sm:before:text-(--text-muted)',
}

/** Basit tablo. Sayı sütunları sağa hizalanır. */
export function DataTable({ head, rows, numeric = [], empty }: {
  head: string[]
  rows: Array<{ key: string; cells: React.ReactNode[] }>
  numeric?: number[]
  empty: string
}) {
  if (rows.length === 0) return <p className="text-sm text-(--text-muted)">{empty}</p>
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm max-sm:block">
        <thead className={responsiveTable.head}>
          <tr className="text-xs text-(--text-muted) border-b border-(--border-subtle)">
            {head.map((h, i) => (
              <th key={h} className={cn('py-2 pr-4 font-semibold whitespace-nowrap', numeric.includes(i) ? 'text-right' : 'text-left')}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody className={responsiveTable.body}>
          {rows.map((r) => (
            <tr key={r.key} className={responsiveTable.row}>
              {r.cells.map((c, i) => (
                <td key={head[i]} data-label={head[i]} className={cn('py-2.5 pr-4', numeric.includes(i) && 'text-right', i === 0 ? responsiveTable.title : responsiveTable.cell)}>{c}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function Tabs<T extends string>({ value, items, onChange }: {
  value: T
  items: ReadonlyArray<readonly [T, string]>
  onChange: (v: T) => void
}) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {items.map(([id, label]) => (
        <button key={id} type="button" aria-pressed={value === id} onClick={() => onChange(id)}
          className={cn('min-h-9 px-4 rounded-xl text-sm font-bold', value === id ? 'bg-indigo-600 text-white' : 'text-(--text-secondary) hover:bg-(--bg-subtle)')}>
          {label}
        </button>
      ))}
    </div>
  )
}

export function Heading({ children }: { children: React.ReactNode }) {
  return <h3 className="mb-3 text-sm font-bold text-(--text-primary)">{children}</h3>
}

export function Hero({ icon: Icon, eyebrow, title, details, children }: {
  icon: LucideIcon
  eyebrow: string
  title: string
  details: string[]
  children?: React.ReactNode
}) {
  return (
    <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-600 via-indigo-600 to-violet-600 p-5 text-white shadow-lg sm:p-7">
      <Icon aria-hidden size={170} strokeWidth={1} className="pointer-events-none absolute -bottom-10 -right-6 text-white/10" />
      <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className="flex min-w-0 flex-1 items-center gap-4">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/15 sm:h-14 sm:w-14"><Icon size={26} /></span>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-white/80">{eyebrow}</p>
            <h2 className="text-xl font-black leading-tight break-words sm:text-2xl">{title}</h2>
          </div>
        </div>
        {children}
      </div>
      <ul className="relative mt-4 flex flex-wrap gap-2">
        {details.map((d) => <li key={d} className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">{d}</li>)}
      </ul>
    </section>
  )
}

const TONES = {
  indigo: 'bg-indigo-500/15 text-indigo-500',
  emerald: 'bg-emerald-500/15 text-emerald-500',
  amber: 'bg-amber-500/15 text-amber-500',
  rose: 'bg-rose-500/15 text-rose-500',
}

export function StatTile({ icon: Icon, tone, label, value, hint, progress }: {
  icon: LucideIcon
  tone: keyof typeof TONES
  label: string
  value: string
  hint?: string
  /** 0-100 arası doluluk çubuğu */
  progress?: number
}) {
  return (
    <div className="flex min-w-0 flex-col rounded-2xl border border-(--border-default) bg-(--bg-surface) p-3 sm:p-4">
      <span className={cn('mb-2.5 flex h-9 w-9 items-center justify-center rounded-xl', TONES[tone])}><Icon size={18} /></span>
      <p className="text-lg font-black leading-tight tabular-nums text-(--text-primary) sm:text-2xl">{value}</p>
      <p className="mt-0.5 text-xs text-(--text-muted)">{label}</p>
      {progress !== undefined && <ProgressBar value={progress} className="mt-2.5" />}
      {hint && <p className="mt-1.5 text-xs text-(--text-muted)">{hint}</p>}
    </div>
  )
}

export function ProgressBar({ value, className }: { value: number; className?: string }) {
  return (
    <div className={cn('h-1.5 overflow-hidden rounded-full bg-(--bg-muted)', className)}>
      <div className="h-full rounded-full bg-indigo-500" style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
    </div>
  )
}

export function CountPill({ count, label }: { count: number; label: string }) {
  if (count === 0) return null
  return (
    <span aria-label={label} className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1.5 text-[11px] font-black tabular-nums text-white">{count}</span>
  )
}

export function EmptyState({ icon: Icon, children }: { icon: LucideIcon; children: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2.5 py-7 text-center text-sm text-(--text-muted)">
      <Icon size={26} strokeWidth={1.5} />
      <p className="max-w-sm">{children}</p>
    </div>
  )
}
