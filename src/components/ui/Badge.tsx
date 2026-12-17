import { type HTMLAttributes } from 'react'
import { cn } from '@utils/cn'

type BadgeVariant = 'default' | 'primary' | 'success' | 'warning' | 'danger' | 'purple' | 'pink'
type BadgeSize = 'sm' | 'md' | 'lg'

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant
  size?: BadgeSize
  dot?: boolean
}

const variantStyles: Record<BadgeVariant, string> = {
  default: 'bg-[var(--bg-muted)] text-[var(--text-muted)] border border-[var(--border-default)]',
  primary: 'bg-indigo-500/12 text-indigo-500 dark:text-indigo-300 border border-indigo-500/20',
  success: 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-300 border border-emerald-500/20',
  warning: 'bg-amber-500/12 text-amber-600 dark:text-amber-300 border border-amber-500/20',
  danger: 'bg-rose-500/12 text-rose-600 dark:text-rose-300 border border-rose-500/20',
  purple: 'bg-purple-500/12 text-purple-600 dark:text-purple-300 border border-purple-500/20',
  pink: 'bg-pink-500/12 text-pink-600 dark:text-pink-300 border border-pink-500/20',
}

const sizeStyles: Record<BadgeSize, string> = {
  sm: 'text-xs px-2 py-0.5 rounded-md',
  md: 'text-xs px-2.5 py-1 rounded-lg',
  lg: 'text-sm px-3 py-1 rounded-lg',
}

export function Badge({
  variant = 'default',
  size = 'md',
  dot = false,
  className,
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 font-medium',
        variantStyles[variant],
        sizeStyles[size],
        className
      )}
      {...props}
    >
      {dot && (
        <span className="w-1.5 h-1.5 rounded-full bg-current opacity-70 shrink-0" />
      )}
      {children}
    </span>
  )
}
