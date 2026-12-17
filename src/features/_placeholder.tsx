// Shared placeholder used by feature pages not yet implemented.
// Replace each file with its real implementation in subsequent phases.
import { Construction } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Button } from '@components/ui/Button'

interface Props {
  title: string
  description?: string
}

export function ComingSoon({ title, description }: Props) {
  const navigate = useNavigate()
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center gap-4 p-8">
      <div className="w-16 h-16 rounded-2xl bg-[var(--bg-subtle)] flex items-center justify-center">
        <Construction size={28} className="text-[var(--text-muted)]" />
      </div>
      <div>
        <h1 className="text-xl font-bold text-[var(--text-primary)]">{title}</h1>
        {description && (
          <p className="text-sm text-[var(--text-muted)] mt-1">{description}</p>
        )}
        <p className="text-xs text-[var(--text-faint)] mt-2">Bu özellik yakında eklenecek.</p>
      </div>
      <Button variant="ghost" onClick={() => navigate(-1)}>Geri Dön</Button>
    </div>
  )
}
