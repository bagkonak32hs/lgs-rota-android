import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useAppStore } from '@app/stores/appStore'
import { getSetting } from '@storage/supabase'
import { appConfig } from '@core/config'
import { studentService } from '@engines/student/StudentService'
import { licenseEngine } from '@engines/license/LicenseEngine'

export default function SplashPage() {
  const navigate = useNavigate()
  const setIsReady = useAppStore((s) => s.setIsReady)

  useEffect(() => {
    async function init() {
      // Apply saved theme
      const savedTheme = await getSetting<string>('theme', 'system')
      const resolved =
        savedTheme === 'system'
          ? window.matchMedia('(prefers-color-scheme: dark)').matches
            ? 'dark'
            : 'light'
          : savedTheme
      document.documentElement.setAttribute('data-theme', resolved)

      // Initialize DB: curriculum seed + sample questions
      await studentService.initializeApp()

      // Check license
      const licenseStatus = await licenseEngine.getStatus()

      // Check onboarding status
      const onboardingDone = await getSetting<boolean>('onboardingCompleted', false)
      const currentStudentId = useAppStore.getState().currentStudentId

      await new Promise((r) => setTimeout(r, 1800))
      setIsReady(true)

      // Lisans yoksa lisans ekranına yönlendir
      if (!licenseStatus.valid) {
        navigate('/license', { replace: true })
        return
      }

      if (!onboardingDone) {
        navigate('/onboarding', { replace: true })
      } else if (currentStudentId) {
        try {
          await studentService.loginStudent(currentStudentId)
          navigate('/home', { replace: true })
        } catch {
          navigate('/profile', { replace: true })
        }
      } else {
        navigate('/profile', { replace: true })
      }
    }

    init().catch(() => {
      navigate('/onboarding', { replace: true })
    })
  }, [navigate, setIsReady])

  return (
    <div className="fixed inset-0 bg-gradient-to-br from-[var(--color-primary-900)] via-[var(--color-primary-700)] to-[var(--color-secondary-600)] flex flex-col items-center justify-center overflow-hidden">
      {/* Background decoration */}
      <div className="absolute inset-0 overflow-hidden">
        {[...Array(6)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute rounded-full opacity-10 bg-white"
            style={{
              width: Math.random() * 200 + 100,
              height: Math.random() * 200 + 100,
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
            }}
            animate={{
              scale: [1, 1.2, 1],
              opacity: [0.05, 0.15, 0.05],
            }}
            transition={{
              duration: 3 + i,
              repeat: Infinity,
              delay: i * 0.5,
            }}
          />
        ))}
      </div>

      {/* Logo */}
      <motion.div
        initial={{ opacity: 0, scale: 0.5 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.6, ease: [0.34, 1.56, 0.64, 1] }}
        className="relative z-10 flex flex-col items-center gap-6"
      >
        <div className="w-24 h-24 rounded-3xl bg-white/20 backdrop-blur-sm flex items-center justify-center shadow-2xl border border-white/30">
          <span className="text-white text-3xl font-black">LGS</span>
        </div>

        <div className="text-center">
          <motion.h1
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3, duration: 0.4 }}
            className="text-white text-2xl font-black tracking-tight"
          >
            {appConfig.appName}
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5, duration: 0.4 }}
            className="text-white/70 text-sm mt-1"
          >
            Hayalindeki okula giden yol başlıyor
          </motion.p>
        </div>

        {/* Loading bar */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.7 }}
          className="w-48 h-1 bg-white/20 rounded-full overflow-hidden mt-4"
        >
          <motion.div
            className="h-full rounded-full bg-white"
            initial={{ width: '0%' }}
            animate={{ width: '100%' }}
            transition={{ duration: 1.4, delay: 0.4, ease: 'easeInOut' }}
          />
        </motion.div>
      </motion.div>
    </div>
  )
}
