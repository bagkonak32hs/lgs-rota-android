import { cn } from '@utils/cn'

export function Avatar({ name, src, size = 'md' }: { name: string; src: string | null | undefined; size?: 'md' | 'lg' }) {
  const box = cn('shrink-0 rounded-2xl', size === 'lg' ? 'h-20 w-20 text-2xl' : 'h-10 w-10 text-sm')
  if (src) return <img src={src} alt="" className={cn(box, 'object-cover')} />
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toLocaleUpperCase('tr')).join('')
  return <span aria-hidden className={cn(box, 'flex items-center justify-center bg-indigo-500/15 font-black text-indigo-500')}>{initials}</span>
}
