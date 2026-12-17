import { type HTMLAttributes } from 'react'
import { cn } from '@utils/cn'

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'raised' | 'bordered' | 'glass' | 'gradient'
  padding?: 'none' | 'sm' | 'md' | 'lg'
  hoverable?: boolean
  clickable?: boolean
}

const paddingStyles = {
  none: '',
  sm: 'p-4',
  md: 'p-5',
  lg: 'p-6',
}

const variantStyles = {
  default:
    'bg-[var(--bg-surface)] border border-[var(--border-subtle)] shadow-[var(--shadow-card)]',
  raised:
    'bg-[var(--bg-surface-raised)] border border-[var(--border-default)] shadow-[var(--shadow-card)]',
  bordered:
    'bg-[var(--bg-surface)] border border-[var(--border-default)] shadow-[var(--highlight-inset)]',
  glass:
    'bg-[var(--surface-glass)] backdrop-blur-xl border border-[var(--border-glass)] shadow-[var(--shadow-lg)]',
  gradient:
    'bg-gradient-to-br from-[var(--color-primary-600)] via-[var(--color-primary-600)] to-[var(--color-secondary-600)] text-white shadow-[var(--glow-primary)] border border-white/15',
}

export function Card({
  variant = 'default',
  padding = 'md',
  hoverable = false,
  clickable = false,
  className,
  children,
  ...props
}: CardProps) {
  return (
    <div
      className={cn(
        'rounded-[var(--radius-xl)] overflow-hidden transition-all duration-250',
        variantStyles[variant],
        paddingStyles[padding],
        hoverable && 'hover:shadow-[var(--shadow-card-hover)] hover:border-[var(--color-primary-400)]/30 hover:-translate-y-0.5',
        clickable && 'cursor-pointer select-none active:scale-[0.985]',
        className
      )}
      {...props}
    >
      {children}
    </div>
  )
}

export function CardHeader({
  className,
  children,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn('flex items-center justify-between mb-4', className)} {...props}>
      {children}
    </div>
  )
}

export function CardTitle({
  className,
  children,
  ...props
}: HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h3
      className={cn('text-lg font-semibold text-[var(--text-primary)]', className)}
      {...props}
    >
      {children}
    </h3>
  )
}
