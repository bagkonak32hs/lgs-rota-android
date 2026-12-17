import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { PlayCircle, Archive, Trophy } from 'lucide-react'
import { Card } from '@components/ui/Card'
import { useStudentStore } from '@app/stores/studentStore'
import { LGS_RULES } from '@core/config/examRules'

const EXAM_TYPES = [
  {
    id: 'lgs-arena',
    title: 'LGS Simülasyonu',
    description: 'Gerçek LGS formatında tam deneme sınavı — Sözel + Sayısal oturumlar',
    icon: '🏆',
    color: '#6366F1',
    bgColor: '#EEF2FF',
    route: '/lgs-arena',
    buttonLabel: 'Sınava Gir',
    ButtonIcon: Trophy,
  },
  {
    id: 'archive',
    title: 'LGS Arşivi',
    description: '2023–2026 yılı gerçek LGS sınavlarını çöz ve analizini gör',
    icon: '📚',
    color: '#F59E0B',
    bgColor: '#FFFBEB',
    route: '/exam-archive',
    buttonLabel: 'Arşivi Gör',
    ButtonIcon: Archive,
  },
]

export default function ExamPage() {
  const navigate = useNavigate()
  const profile = useStudentStore((s) => s.profile)

  return (
    <div className="p-4 md:p-6 max-w-xl mx-auto">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-black text-(--text-primary)">Sınavlar</h1>
        <p className="text-(--text-muted) text-sm mt-1">
          {profile?.grade}. Sınıf deneme ve arşiv sınavları
        </p>
      </motion.div>

      <div className="mt-6 space-y-4">
        {EXAM_TYPES.map(({ id, title, description, icon, color, bgColor, route, buttonLabel, ButtonIcon }, i) => (
          <motion.div
            key={id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
          >
            <Card variant="raised">
              <div className="flex gap-4">
                <div
                  className="w-16 h-16 rounded-2xl flex items-center justify-center text-3xl shrink-0"
                  style={{ backgroundColor: bgColor }}
                >
                  {icon}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-black text-(--text-primary)">{title}</p>
                  <p className="text-sm text-(--text-muted) mt-1 leading-snug">{description}</p>
                  <button
                    onClick={() => navigate(route)}
                    className="mt-3 flex items-center gap-1.5 px-4 py-2 rounded-xl font-bold text-sm text-white transition-all hover:opacity-90 active:scale-95"
                    style={{ backgroundColor: color }}
                  >
                    <ButtonIcon size={14} />
                    {buttonLabel}
                  </button>
                </div>
              </div>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Quick stats */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="mt-6 p-4 rounded-2xl bg-(--bg-subtle) border border-(--border-subtle)"
      >
        <p className="text-xs font-bold text-(--text-muted) mb-2">LGS Hakkında</p>
        <div className="grid grid-cols-2 gap-2 text-xs text-(--text-muted)">
          <div><span className="font-bold text-(--text-primary)">Sözel:</span> {LGS_RULES.SESSIONS.sozel.totalQuestions} soru / {LGS_RULES.SESSIONS.sozel.timeLimitMinutes} dk</div>
          <div><span className="font-bold text-(--text-primary)">Sayısal:</span> {LGS_RULES.SESSIONS.sayisal.totalQuestions} soru / {LGS_RULES.SESSIONS.sayisal.timeLimitMinutes} dk</div>
          <div><span className="font-bold text-(--text-primary)">Puanlama:</span> {LGS_RULES.NET_FORMULA_LABEL}</div>
          <div><span className="font-bold text-(--text-primary)">Format:</span> {LGS_RULES.OPTIONS_COUNT} seçenekli</div>
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.4 }}
        className="mt-4"
      >
        <button
          onClick={() => navigate('/lgs-arena')}
          className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl bg-(--color-primary-600) text-white font-black hover:bg-(--color-primary-700) transition-colors"
        >
          <PlayCircle size={20} />
          Hemen Deneme Sınavına Başla
        </button>
      </motion.div>
    </div>
  )
}
