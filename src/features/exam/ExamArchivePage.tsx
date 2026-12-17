import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { FileText, PlayCircle, Lock } from 'lucide-react'
import { Card } from '@components/ui/Card'
import { LicenseGate } from '@components/ui/LicenseGate'
import { supabase as _supabase } from '@storage/supabase/client'
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const sb = _supabase as any
import { FullscreenLoader } from '@components/ui/FullscreenLoader'
import type { ExamDefinition } from '@core/types'
import { cn } from '@utils/cn'

const LGS_YEARS = [2023, 2024, 2025, 2026]

export default function ExamArchivePage() {
  const navigate = useNavigate()
  const [exams, setExams] = useState<ExamDefinition[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    sb.from('exam_definitions')
      .select('*')
      .in('type', ['lgs_archive', 'lgs_full'])
      .then(({ data }: { data: ExamDefinition[] | null }) => {
        setExams((data ?? []).map((d: ExamDefinition) => ({
          ...d,
          questionCount: (d as unknown as Record<string, unknown>).question_count as number ?? 0,
          timeLimitSeconds: (d as unknown as Record<string, unknown>).time_limit_seconds as number ?? 0,
          isActive: (d as unknown as Record<string, unknown>).is_active as boolean ?? true,
          createdAt: Date.now(),
        } as unknown as ExamDefinition)))
        setLoading(false)
      })
  }, [])

  if (loading) return <FullscreenLoader message="Arşiv yükleniyor..." />

  return (
    <LicenseGate feature="lgsArchive" featureName="LGS Arşivi">
    <div className="p-4 md:p-6 max-w-xl mx-auto">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-black text-(--text-primary)">LGS Arşivi</h1>
        <p className="text-(--text-muted) text-sm mt-1">Gerçek LGS sınavları ile hazırlan</p>
      </motion.div>

      <div className="mt-6 space-y-4">
        {LGS_YEARS.map((year, i) => {
          const exam = exams.find(
            (e) => e.metadata?.lgsYear === year || e.title?.includes(String(year))
          )
          return (
            <YearCard
              key={year}
              year={year}
              exam={exam}
              index={i}
              onStart={() => exam && navigate(`/lgs-arena?examId=${exam.id}`)}
            />
          )
        })}
      </div>

      {/* Info note */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.4 }}
        className="mt-6 p-4 rounded-2xl bg-(--bg-subtle) border border-(--border-subtle)"
      >
        <p className="text-xs text-(--text-muted) leading-relaxed">
          <span className="font-bold">Not:</span> LGS arşiv soruları ülke genelinde sınav bankasından
          import edilen gerçek sorulardır. İçerik yüklemek için Ayarlar → İçerik Yönetimi bölümünü
          kullanın.
        </p>
      </motion.div>
    </div>
    </LicenseGate>
  )
}

function YearCard({
  year,
  exam,
  index,
  onStart,
}: {
  year: number
  exam: ExamDefinition | undefined
  index: number
  onStart: () => void
}) {
  const hasContent = !!exam
  const sessionLabels = exam?.sessions?.map((s) => s.name).join(' + ')

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.07 }}
    >
      <Card variant={hasContent ? 'raised' : 'bordered'}>
        <div className="flex items-center gap-4">
          <div
            className={cn(
              'w-14 h-14 rounded-2xl flex flex-col items-center justify-center shrink-0',
              hasContent ? 'bg-indigo-100' : 'bg-(--bg-subtle)'
            )}
          >
            {hasContent ? (
              <>
                <FileText size={20} className="text-indigo-600" />
                <span className="text-[10px] font-black text-indigo-700 mt-0.5">LGS</span>
              </>
            ) : (
              <Lock size={20} className="text-(--text-faint)" />
            )}
          </div>

          <div className="flex-1 min-w-0">
            <p className="font-black text-(--text-primary)">{year} LGS</p>
            {hasContent ? (
              <>
                <p className="text-xs text-(--text-muted) mt-0.5">{sessionLabels}</p>
                <p className="text-xs text-indigo-600 font-semibold mt-0.5">
                  {exam!.questionCount} soru · {Math.round(exam!.timeLimitSeconds / 60)} dakika
                </p>
              </>
            ) : (
              <p className="text-xs text-(--text-muted) mt-0.5">İçerik yüklenmedi</p>
            )}
          </div>

          <button
            onClick={onStart}
            disabled={!hasContent}
            className={cn(
              'shrink-0 flex items-center gap-1.5 px-3 py-2 rounded-xl font-bold text-sm transition-all',
              hasContent
                ? 'bg-indigo-600 text-white hover:bg-indigo-700'
                : 'bg-(--bg-subtle) text-(--text-faint) cursor-not-allowed'
            )}
          >
            <PlayCircle size={15} />
            {hasContent ? 'Başla' : 'Yok'}
          </button>
        </div>
      </Card>
    </motion.div>
  )
}
