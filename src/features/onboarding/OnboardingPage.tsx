import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { ChevronRight, ChevronLeft, Check } from 'lucide-react'
import { Button } from '@components/ui/Button'
import { setSetting } from '@storage/supabase'
import { cn } from '@utils/cn'
import type { Grade } from '@core/types'

interface OnboardingData {
  grade: Grade | null
  dailyMinutes: number | null
  goal: 'lgs' | 'school' | 'both' | null
}

const steps = [
  { id: 'grade', title: 'Kaçıncı sınıftasın?', subtitle: 'Sana özel bir program hazırlayalım.' },
  { id: 'time', title: 'Günde kaç dakika çalışmak istiyorsun?', subtitle: 'Küçük adımlar büyük başarılar getirir.' },
  { id: 'goal', title: 'Hedefin nedir?', subtitle: 'Seni doğru yönlendirelim.' },
  { id: 'welcome', title: 'Harika! Hazırsın!', subtitle: 'Kişiselleştirilmiş eğitim yolculuğun başlıyor.' },
]

const gradeOptions: { value: Grade; label: string; emoji: string; desc: string }[] = [
  { value: 7, label: '7. Sınıf', emoji: '📚', desc: 'Temel becerileri güçlendir' },
  { value: 8, label: '8. Sınıf', emoji: '🎯', desc: 'LGS\'ye tam hazırlan' },
]

const timeOptions = [
  { value: 15, label: '15 dk', emoji: '⚡', desc: 'Kısa & etkili' },
  { value: 30, label: '30 dk', emoji: '🔥', desc: 'Önerilen' },
  { value: 45, label: '45 dk', emoji: '💪', desc: 'Yoğun çalışma' },
  { value: 60, label: '60+ dk', emoji: '🚀', desc: 'Sınırsız hedef' },
]

const goalOptions: { value: 'lgs' | 'school' | 'both'; label: string; emoji: string; desc: string }[] = [
  { value: 'lgs', label: 'LGS Başarısı', emoji: '🏆', desc: 'Hayalindeki liseye gitmek' },
  { value: 'school', label: 'Okul Başarısı', emoji: '⭐', desc: 'Notlarını yükseltmek' },
  { value: 'both', label: 'İkisi de', emoji: '🎯', desc: 'En kapsamlı hazırlık' },
]

export default function OnboardingPage() {
  const navigate = useNavigate()
  const [step, setStep] = useState(0)
  const [data, setData] = useState<OnboardingData>({
    grade: null,
    dailyMinutes: null,
    goal: null,
  })

  async function handleComplete() {
    await setSetting('onboardingCompleted', true)
    await setSetting('defaultGrade', data.grade)
    await setSetting('dailyGoalMinutes', data.dailyMinutes ?? 30)
    await setSetting('goal', data.goal)
    navigate('/profile', { replace: true })
  }

  const canProceed =
    (step === 0 && data.grade !== null) ||
    (step === 1 && data.dailyMinutes !== null) ||
    (step === 2 && data.goal !== null) ||
    step === 3

  return (
    <div className="fixed inset-0 bg-[var(--bg-base)] flex flex-col">
      {/* Progress bar */}
      <div className="h-1 bg-[var(--bg-muted)] shrink-0">
        <motion.div
          className="h-full bg-gradient-to-r from-[var(--color-primary-500)] to-[var(--color-secondary-500)]"
          animate={{ width: `${((step + 1) / steps.length) * 100}%` }}
          transition={{ duration: 0.4 }}
        />
      </div>

      {/* Content */}
      <div className="flex-1 flex flex-col items-center justify-center p-6 max-w-lg mx-auto w-full">
        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -30 }}
            transition={{ duration: 0.25 }}
            className="w-full"
          >
            {/* Header */}
            <div className="mb-8 text-center">
              <h1 className="text-2xl font-black text-[var(--text-primary)]">
                {steps[step].title}
              </h1>
              <p className="text-[var(--text-muted)] mt-2">
                {steps[step].subtitle}
              </p>
            </div>

            {/* Step content */}
            {step === 0 && (
              <div className="grid grid-cols-2 gap-4">
                {gradeOptions.map((opt) => (
                  <button
                    key={opt.value}
                    onClick={() => setData((d) => ({ ...d, grade: opt.value }))}
                    className={cn(
                      'p-6 rounded-2xl border-2 text-left transition-all duration-150',
                      'hover:shadow-[var(--shadow-md)]',
                      data.grade === opt.value
                        ? 'border-[var(--color-primary-500)] bg-[var(--color-primary-50)] shadow-[var(--shadow-md)]'
                        : 'border-[var(--border-default)] bg-[var(--bg-surface)]'
                    )}
                  >
                    <span className="text-4xl block mb-3">{opt.emoji}</span>
                    <p className="font-bold text-lg text-[var(--text-primary)]">{opt.label}</p>
                    <p className="text-sm text-[var(--text-muted)] mt-1">{opt.desc}</p>
                    {data.grade === opt.value && (
                      <div className="mt-3 w-6 h-6 rounded-full bg-[var(--color-primary-500)] flex items-center justify-center">
                        <Check size={14} className="text-white" />
                      </div>
                    )}
                  </button>
                ))}
              </div>
            )}

            {step === 1 && (
              <div className="grid grid-cols-2 gap-3">
                {timeOptions.map((opt) => (
                  <button
                    key={opt.value}
                    onClick={() => setData((d) => ({ ...d, dailyMinutes: opt.value }))}
                    className={cn(
                      'p-5 rounded-2xl border-2 text-left transition-all duration-150',
                      data.dailyMinutes === opt.value
                        ? 'border-[var(--color-primary-500)] bg-[var(--color-primary-50)]'
                        : 'border-[var(--border-default)] bg-[var(--bg-surface)]'
                    )}
                  >
                    <span className="text-3xl block mb-2">{opt.emoji}</span>
                    <p className="font-bold text-[var(--text-primary)]">{opt.label}</p>
                    <p className="text-xs text-[var(--text-muted)] mt-0.5">{opt.desc}</p>
                  </button>
                ))}
              </div>
            )}

            {step === 2 && (
              <div className="space-y-3">
                {goalOptions.map((opt) => (
                  <button
                    key={opt.value}
                    onClick={() => setData((d) => ({ ...d, goal: opt.value }))}
                    className={cn(
                      'w-full p-5 rounded-2xl border-2 text-left flex items-center gap-4 transition-all duration-150',
                      data.goal === opt.value
                        ? 'border-[var(--color-primary-500)] bg-[var(--color-primary-50)]'
                        : 'border-[var(--border-default)] bg-[var(--bg-surface)]'
                    )}
                  >
                    <span className="text-3xl shrink-0">{opt.emoji}</span>
                    <div className="flex-1">
                      <p className="font-bold text-[var(--text-primary)]">{opt.label}</p>
                      <p className="text-sm text-[var(--text-muted)] mt-0.5">{opt.desc}</p>
                    </div>
                    {data.goal === opt.value && (
                      <div className="w-6 h-6 rounded-full bg-[var(--color-primary-500)] flex items-center justify-center shrink-0">
                        <Check size={14} className="text-white" />
                      </div>
                    )}
                  </button>
                ))}
              </div>
            )}

            {step === 3 && (
              <div className="text-center space-y-6">
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
                  className="w-24 h-24 mx-auto rounded-3xl bg-gradient-to-br from-[var(--color-primary-500)] to-[var(--color-secondary-500)] flex items-center justify-center shadow-xl"
                >
                  <span className="text-4xl">🎉</span>
                </motion.div>

                <div className="bg-[var(--bg-surface)] rounded-2xl p-5 text-left space-y-3 shadow-[var(--shadow-md)]">
                  <p className="font-semibold text-[var(--text-primary)]">Planın hazır:</p>
                  <div className="flex items-center gap-3 text-sm">
                    <span className="text-lg">{data.grade === 7 ? '📚' : '🎯'}</span>
                    <span className="text-[var(--text-secondary)]">{data.grade}. Sınıf programı</span>
                  </div>
                  <div className="flex items-center gap-3 text-sm">
                    <span className="text-lg">⏱️</span>
                    <span className="text-[var(--text-secondary)]">Günde {data.dailyMinutes} dakika hedef</span>
                  </div>
                  <div className="flex items-center gap-3 text-sm">
                    <span className="text-lg">🎯</span>
                    <span className="text-[var(--text-secondary)]">
                      {data.goal === 'lgs' ? 'LGS odaklı' : data.goal === 'school' ? 'Okul başarısı' : 'Kapsamlı hazırlık'}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Navigation */}
      <div className="p-6 max-w-lg mx-auto w-full flex items-center gap-3">
        {step > 0 && step < 3 && (
          <Button
            variant="ghost"
            onClick={() => setStep((s) => s - 1)}
            leftIcon={<ChevronLeft size={18} />}
          >
            Geri
          </Button>
        )}

        <div className="flex-1" />

        {/* Step dots */}
        <div className="flex gap-1.5">
          {steps.map((_, i) => (
            <div
              key={i}
              className={cn(
                'h-1.5 rounded-full transition-all duration-300',
                i === step
                  ? 'w-6 bg-[var(--color-primary-500)]'
                  : i < step
                  ? 'w-1.5 bg-[var(--color-primary-300)]'
                  : 'w-1.5 bg-[var(--bg-muted)]'
              )}
            />
          ))}
        </div>

        <div className="flex-1" />

        {step < 2 && (
          <Button
            onClick={() => setStep((s) => s + 1)}
            disabled={!canProceed}
            rightIcon={<ChevronRight size={18} />}
          >
            İleri
          </Button>
        )}

        {step === 2 && (
          <Button
            onClick={() => setStep(3)}
            disabled={!canProceed}
            rightIcon={<ChevronRight size={18} />}
          >
            Devam
          </Button>
        )}

        {step === 3 && (
          <Button onClick={handleComplete} size="lg" fullWidth>
            Hadi Başlayalım! 🚀
          </Button>
        )}
      </div>
    </div>
  )
}
