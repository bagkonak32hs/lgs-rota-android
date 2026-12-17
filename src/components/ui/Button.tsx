import { forwardRef, type ButtonHTMLAttributes } from 'react'
import { cn } from '@utils/cn'
import { Loader2 } from 'lucide-react'

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'success' | 'outline'
type ButtonSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ButtonSize
  loading?: boolean
  leftIcon?: React.ReactNode
  rightIcon?: React.ReactNode
  fullWidth?: boolean
}

const variantStyles: Record<ButtonVariant, string> = {
  primary:
    'bg-gradient-to-b from-[var(--color-primary-500)] to-[var(--color-primary-600)] text-white hover:from-[var(--color-primary-500)] hover:to-[var(--color-primary-700)] shadow-[0_1px_0_rgba(255,255,255,0.2)_inset,0_4px_14px_rgba(99,102,241,0.35)] hover:shadow-[0_1px_0_rgba(255,255,255,0.25)_inset,0_6px_20px_rgba(99,102,241,0.45)] border border-[var(--color-primary-400)]/30',
  secondary:
    'bg-[var(--bg-subtle)] text-[var(--text-primary)] hover:bg-[var(--bg-muted)] border border-[var(--border-default)] shadow-[var(--highlight-inset)]',
  ghost:
    'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]',
  danger:
    'bg-gradient-to-b from-[var(--color-danger-500)] to-[var(--color-danger-600)] text-white hover:brightness-105 shadow-[0_1px_0_rgba(255,255,255,0.2)_inset,0_4px_12px_rgba(239,68,68,0.3)] border border-red-400/25',
  success:
    'bg-gradient-to-b from-[var(--color-success-500)] to-[var(--color-success-600)] text-white hover:brightness-105 shadow-[0_1px_0_rgba(255,255,255,0.2)_inset,0_4px_12px_rgba(34,197,94,0.3)] border border-emerald-400/25',
  outline:
    'border border-[var(--color-primary-500)]/60 text-[var(--color-primary-500)] hover:bg-[var(--color-primary-500)]/10 hover:border-[var(--color-primary-500)]',
}

const sizeStyles: Record<ButtonSize, string> = {
  xs: 'min-h-7 px-3 py-1 text-xs rounded-lg gap-1.5',
  sm: 'min-h-9 px-3.5 sm:px-4 py-1.5 text-sm rounded-xl gap-2',
  md: 'min-h-11 px-4 sm:px-6 py-2 text-sm rounded-xl gap-2',
  lg: 'min-h-13 px-5 sm:px-7 py-2.5 text-base rounded-2xl gap-2',
  xl: 'min-h-16 px-6 sm:px-10 py-3 text-lg rounded-2xl gap-3',
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = 'primary',
      size = 'md',
      loading = false,
      leftIcon,
      rightIcon,
      fullWidth = false,
      className,
      children,
      disabled,
      ...props
    },
    ref
  ) => {
    return (
      <button
        ref={ref}
        disabled={disabled || loading}
        className={cn(
          'inline-flex items-center justify-center font-semibold tracking-[-0.01em] transition-all duration-150',
          'select-none cursor-pointer active:scale-[0.98]',
          'focus-visible:outline-2 focus-visible:outline-[var(--color-primary-500)] focus-visible:outline-offset-2',
          'disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none',
          variantStyles[variant],
          sizeStyles[size],
          fullWidth && 'w-full',
          className
        )}
        {...props}
      >
        {loading && <Loader2 size={size === 'xs' ? 12 : size === 'sm' ? 14 : 16} className="animate-spin shrink-0" />}
        {!loading && leftIcon && <span className="shrink-0">{leftIcon}</span>}
        {children && <span className="text-center leading-snug">{children}</span>}
        {rightIcon && <span className="shrink-0">{rightIcon}</span>}
      </button>
    )
  }
)

Button.displayName = 'Button'
