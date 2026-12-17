import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Lock } from 'lucide-react'
import { Card } from '@components/ui/Card'
import { useStudentStore } from '@app/stores/studentStore'
import { supabase as _supabase } from '@storage/supabase/client'
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const sb = _supabase as any
import { ALL_BADGES } from '@engines/gamification/BadgeEngine'
import type { Badge } from '@core/types'
import { FullscreenLoader } from '@components/ui/FullscreenLoader'
import { cn } from '@utils/cn'

const RARITY_COLORS: Record<string, string> = {
  common: 'border-[var(--border-default)] bg-[var(--bg-surface)]',
  rare: 'border-blue-500/30 bg-blue-500/[0.07] shadow-[0_4px_20px_rgba(59,130,246,0.10)]',
  epic: 'border-purple-500/35 bg-purple-500/[0.08] shadow-[0_4px_24px_rgba(168,85,247,0.14)]',
  legendary: 'border-amber-500/40 bg-amber-500/[0.09] shadow-[0_4px_28px_rgba(245,158,11,0.18)]',
}

const RARITY_LABELS: Record<string, string> = {
  common: 'Yaygın',
  rare: 'Nadir',
  epic: 'Destansı',
  legendary: 'Efsanevi',
}

export default function AchievementsPage() {
  const profile = useStudentStore((s) => s.profile)
  const [earnedIds, setEarnedIds] = useState<Set<string>>(new Set())
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!profile) return
    sb.from('student_achievements').select('achievement_id').eq('student_id', profile.id).then(({ data }: { data: Array<Record<string, string>> | null }) => {
      setEarnedIds(new Set((data ?? []).map((r) => r.achievement_id)))
      setLoading(false)
    })
  }, [profile])

  if (!profile || loading) return <FullscreenLoader message="Başarımlar yükleniyor..." />

  const earnedBadges = ALL_BADGES.filter((b) => earnedIds.has(b.id))
  const lockedBadges = ALL_BADGES.filter((b) => !earnedIds.has(b.id))

  return (
    <div className="p-4 md:p-6 max-w-3xl mx-auto pb-24 lg:pb-8">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <h1
          className="text-3xl font-black text-[var(--text-primary)] tracking-tight"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          Başarımlar
        </h1>
        <p className="text-[var(--text-muted)] text-sm mt-1 tabular-nums">
          {earnedIds.size}/{ALL_BADGES.length} rozet kazanıldı
        </p>
      </motion.div>

      {/* Earned */}
      {earnedBadges.length > 0 && (
        <section className="mt-6">
          <h2 className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-widest mb-3">
            Kazanılan Rozetler
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {earnedBadges.map((badge, i) => (
              <BadgeCard key={badge.id} badge={badge} earned index={i} />
            ))}
          </div>
        </section>
      )}

      {/* Locked */}
      {lockedBadges.length > 0 && (
        <section className="mt-6">
          <h2 className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-widest mb-3">
            Kilitli Rozetler
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {lockedBadges.map((badge, i) => (
              <BadgeCard key={badge.id} badge={badge} earned={false} index={i} />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}

function BadgeCard({ badge, earned, index }: { badge: Badge; earned: boolean; index: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay: index * 0.05 }}
    >
      <Card
        variant="bordered"
        hoverable={earned}
        className={cn(
          'border',
          earned ? RARITY_COLORS[badge.rarity] : 'opacity-55 grayscale'
        )}
      >
        <div className="text-center py-2">
          <div className="text-3xl mb-2">
            {earned ? badge.icon : <Lock size={24} className="mx-auto text-[var(--text-faint)]" />}
          </div>
          <p className="text-sm font-bold text-[var(--text-primary)] leading-tight">{badge.name}</p>
          <p className="text-xs text-[var(--text-muted)] mt-1 leading-tight">{badge.description}</p>
          <span className={cn(
            'inline-block mt-2.5 text-[10px] font-bold px-2.5 py-0.5 rounded-full border',
            badge.rarity === 'common' && 'bg-[var(--bg-muted)] text-[var(--text-muted)] border-[var(--border-default)]',
            badge.rarity === 'rare' && 'bg-blue-500/12 text-blue-600 dark:text-blue-300 border-blue-500/20',
            badge.rarity === 'epic' && 'bg-purple-500/12 text-purple-600 dark:text-purple-300 border-purple-500/20',
            badge.rarity === 'legendary' && 'bg-amber-500/12 text-amber-600 dark:text-amber-300 border-amber-500/20',
          )}>
            {RARITY_LABELS[badge.rarity]}
          </span>
        </div>
      </Card>
    </motion.div>
  )
}
