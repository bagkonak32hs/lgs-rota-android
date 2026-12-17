import {
  Calculator,
  BookOpen,
  Atom,
  Landmark,
  MoonStar,
  Globe,
  Compass,
  Library,
} from 'lucide-react'
import type { SubjectCode } from '@core/types'
import { SUBJECTS } from '@core/constants/subjects'

const ICON_MAP: Record<SubjectCode, React.ElementType> = {
  matematik: Calculator,
  turkce: BookOpen,
  fen: Atom,
  tarih: Landmark,
  din: MoonStar,
  ingilizce: Globe,
  sosyal: Compass,
  diger: Library,
}

interface SubjectIconProps {
  code: SubjectCode
  size?: number
  className?: string
}

export function SubjectIcon({ code, size = 20, className }: SubjectIconProps) {
  const Icon = ICON_MAP[code] ?? Library
  const color = SUBJECTS[code]?.color ?? '#6366f1'
  return <Icon size={size} className={className} style={{ color }} aria-hidden="true" />
}
