import { cn } from '@utils/cn'

interface ProgressRingProps {
  value: number
  max?: number
  size?: number
  strokeWidth?: number
  color?: string
  trackColor?: string
  label?: string
  sublabel?: string
  className?: string
  animated?: boolean
}

export function ProgressRing({
  value,
  max = 100,
  size = 80,
  strokeWidth = 8,
  color = 'var(--color-primary-500)',
  trackColor = 'var(--bg-muted)',
  label,
  sublabel,
  className,
  animated = true,
}: ProgressRingProps) {
  const radius = (size - strokeWidth) / 2
  const circumference = 2 * Math.PI * radius
  const clampedValue = Math.min(Math.max(value, 0), max)
  const progress = clampedValue / max
  const offset = circumference * (1 - progress)

  return (
    <div
      className={cn('relative inline-flex items-center justify-center', className)}
      style={{ width: size, height: size }}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        fill="none"
        className="-rotate-90"
        aria-hidden="true"
      >
        {/* Track */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={trackColor}
          strokeWidth={strokeWidth}
          fill="none"
        />
        {/* Progress */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={color}
          strokeWidth={strokeWidth}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{
            transition: animated ? 'stroke-dashoffset 0.6s cubic-bezier(0.4, 0, 0.2, 1)' : 'none',
          }}
        />
      </svg>
      {(label || sublabel) && (
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          {label && (
            <span
              className="font-bold text-[var(--text-primary)] leading-none tabular-nums"
              style={{ fontSize: size * 0.2, fontFamily: 'var(--font-display)' }}
            >
              {label}
            </span>
          )}
          {sublabel && (
            <span
              className="text-[var(--text-muted)] mt-0.5"
              style={{ fontSize: size * 0.13 }}
            >
              {sublabel}
            </span>
          )}
        </div>
      )}
    </div>
  )
}
