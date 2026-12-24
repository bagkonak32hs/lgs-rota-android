import { Outlet, useNavigate, useLocation } from 'react-router-dom'
import { lazy, Suspense, useRef, useEffect, useState, useCallback } from 'react'
import { useAppStore } from '@/app/stores/appStore'
import { useStudentStore } from '@/app/stores/studentStore'
import { Sidebar } from './Sidebar'
import { Header } from './Header'
import { BottomNav } from './BottomNav'
import { MobileNav } from './MobileNav'
import { ToastContainer } from '@components/ui/Toast'
import { UpdateBanner } from '@components/pwa/UpdateBanner'
import { InstallPrompt } from '@components/pwa/InstallPrompt'
import { FullscreenLoader } from '@components/ui/FullscreenLoader'
import { usePWA } from '@hooks/usePWA'
import { cn } from '@utils/cn'
import { supabase } from '@storage/supabase/client'
import { getSetting, studentRepository } from '@storage/supabase'
import { useNotificationStore } from '@/app/stores/notificationStore'
import { loadQuarantineOverrides } from '@engines/question/QuestionQuality'
import { Megaphone, Wrench, X } from 'lucide-react'
import { SCHOOL_ENABLED } from '@engines/license/schoolLicense'

const SchoolNotifier = lazy(() => import('@features/school/SchoolNotifier'))

export function AppLayout() {
  const currentStudentId = useAppStore((s) => s.currentStudentId)
  const isTVMode = useAppStore((s) => s.isTVMode)
  const profile = useStudentStore((s) => s.profile)
  const navigate = useNavigate()
  useLocation() // aktif route'u izler — useEffect bağımlılığı değil, re-render tetikler
  const { canInstall, install, needRefresh, dismissUpdate, applyUpdate } = usePWA()
  const [installDismissed, setInstallDismissed] = useState(false)
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [announcementBanner, setAnnouncementBanner] = useState('')
  const [bannerDismissed, setBannerDismissed] = useState(false)
  const [maintenanceMode, setMaintenanceMode] = useState(false)
  const openMobileNav = useCallback(() => setMobileNavOpen(true), [])
  const closeMobileNav = useCallback(() => setMobileNavOpen(false), [])

  useEffect(() => {
    let cancelled = false
    Promise.all([
      getSetting<string>('announcementBanner', ''),
      getSetting<boolean>('maintenanceMode', false),
      loadQuarantineOverrides(),
    ])
      .then(([banner, maint]) => {
        if (cancelled) return
        setAnnouncementBanner((banner || '').trim())
        setMaintenanceMode(Boolean(maint))
      })
      .catch(() => {})
    return () => { cancelled = true }
  }, [])

  // Admin tarafından gönderilen hedefli bildirimleri bildirim ziline aktar
  useEffect(() => {
    if (!profile) return
    let cancelled = false
    getSetting<Array<{ id: string; title: string; body: string; icon: string; target: string }>>('admin_broadcasts', [])
      .then((list) => {
        if (cancelled || !Array.isArray(list)) return
        let seen: string[] = []
        try {
          const raw = localStorage.getItem('sk_seen_broadcasts')
          seen = raw ? (JSON.parse(raw) as string[]) : []
        } catch { /* ignore */ }
        const addNotification = useNotificationStore.getState().addNotification
        const newlySeen: string[] = []
        for (const b of list) {
          if (seen.includes(b.id)) continue
          if (b.target === 'grade8' && profile.grade !== 8) continue
          if (b.target === 'grade7' && profile.grade !== 7) continue
          addNotification({
            type: 'system',
            title: b.title,
            body: b.body,
            icon: b.icon || '📢',
          })
          newlySeen.push(b.id)
        }
        if (newlySeen.length > 0) {
          try {
            localStorage.setItem('sk_seen_broadcasts', JSON.stringify([...seen, ...newlySeen].slice(-50)))
          } catch { /* ignore */ }
        }
      })
      .catch(() => {})
    return () => { cancelled = true }
  }, [profile])

  // True when we have a studentId but profile isn't in store yet
  const [hydrating, setHydrating] = useState(!!currentStudentId && !profile)
  const didHydrate = useRef(false)

  // Auth kontrolü: session var ama currentStudentId yok → öğrenciyi otomatik yükle
  useEffect(() => {
    if (currentStudentId) return
    let cancelled = false
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (cancelled) return
      if (!session?.user) {
        navigate('/login', { replace: true })
        return
      }
      // Auth session var — user_id'ye göre öğrenci bul ve otomatik giriş yap
      const student = await studentRepository.getByUserId(session.user.id)
      if (cancelled) return
      if (student) {
        const { studentService } = await import('@engines/student/StudentService')
        await studentService.loginStudent(student.id)
      } else {
        // Auth var ama profil yok — kayıt tamamlanmamış, login'e gönder
        navigate('/login', { replace: true })
      }
    })
    return () => { cancelled = true }
  }, [currentStudentId, navigate])

  // One-time hydration: load profile from DB when persisted ID exists but profile missing
  useEffect(() => {
    if (!currentStudentId || profile || didHydrate.current) return
    didHydrate.current = true
    setHydrating(true)

    import('@engines/student/StudentService')
      .then(({ studentService }) =>
        studentService.initializeApp().then(() => studentService.loginStudent(currentStudentId))
      )
      .catch(() => {
        useAppStore.getState().setCurrentStudentId(null)
        navigate('/login', { replace: true })
      })
      .finally(() => setHydrating(false))
  }, [currentStudentId, profile, navigate])

  // Seed curriculum/questions on first mount (idempotent)
  useEffect(() => {
    import('@engines/student/StudentService').then(({ studentService }) => {
      studentService.initializeApp().catch(() => {})
    })
  }, [])

  // Load daily/weekly tasks whenever profile is ready but tasks are missing (e.g. after page refresh)
  useEffect(() => {
    if (!profile) return
    const { todayTask, weeklyTask } = useStudentStore.getState()
    if (todayTask && weeklyTask) return
    import('@engines/gamification/GamificationService').then(({ gamificationService }) => {
      const { setStudentData } = useStudentStore.getState()
      const current = useStudentStore.getState()
      Promise.all([
        current.todayTask
          ? Promise.resolve(current.todayTask)
          : gamificationService.getOrCreateDailyTask(profile.id, profile.grade),
        current.weeklyTask
          ? Promise.resolve(current.weeklyTask)
          : gamificationService.getOrCreateWeeklyTask(profile.id, profile.grade),
      ]).then(([daily, weekly]) => {
        setStudentData({ todayTask: daily, weeklyTask: weekly })
      }).catch(() => {})
    })
  }, [profile])

  if (!currentStudentId && !profile) return null
  if (hydrating) return <FullscreenLoader message="Profil yükleniyor..." />

  const isAdminSession = (() => {
    try { return sessionStorage.getItem('sk_admin_session') === '1' } catch { return false }
  })()

  if (maintenanceMode && !isAdminSession) {
    return (
      <div className="min-h-dvh flex items-center justify-center p-6 bg-[var(--bg-base)] text-[var(--text-primary)]">
        <div className="max-w-md w-full rounded-3xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-7 text-center shadow-xl space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/15 text-amber-500 flex items-center justify-center mx-auto">
            <Wrench size={22} />
          </div>
          <h1 className="text-lg font-black">LGS Rota Kısa Bir Bakımda</h1>
          <p className="text-xs text-[var(--text-muted)] leading-relaxed">
            Sistem yöneticisi şu anda platform üzerinde güncelleme yapıyor. Lütfen birkaç dakika sonra tekrar deneyin.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className={cn('h-dvh flex overflow-hidden bg-[var(--bg-base)]', isTVMode && 'tv-layout')}>
      <UpdateBanner show={needRefresh} onUpdate={applyUpdate} onDismiss={dismissUpdate} />
      <InstallPrompt
        show={canInstall && !installDismissed}
        onInstall={install}
        onDismiss={() => setInstallDismissed(true)}
      />

      <div className="hidden lg:flex">
        <Sidebar />
      </div>

      <div className="flex-1 flex flex-col min-w-0 min-h-0">
        <Header onMenuClick={openMobileNav} />
        {announcementBanner && !bannerDismissed && (
          <div className="bg-gradient-to-r from-indigo-600 via-violet-600 to-fuchsia-600 text-white px-4 py-2 text-xs font-semibold flex items-center justify-center gap-2 relative shrink-0">
            <Megaphone size={14} className="shrink-0" />
            <span className="text-center leading-snug">{announcementBanner}</span>
            <button
              type="button"
              onClick={() => setBannerDismissed(true)}
              aria-label="Duyuruyu kapat"
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-lg hover:bg-white/15 transition-colors"
            >
              <X size={13} />
            </button>
          </div>
        )}
        <main className="flex-1 overflow-y-auto overflow-x-hidden min-h-0 pb-20 lg:pb-0" id="main-content" tabIndex={-1}>
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 w-full">
            <Outlet />
          </div>
        </main>
      </div>

      <div className="lg:hidden fixed bottom-0 inset-x-0 z-[var(--z-sticky)]">
        <BottomNav />
      </div>

      <MobileNav open={mobileNavOpen} onClose={closeMobileNav} />

      <ToastContainer />
      {SCHOOL_ENABLED && <Suspense fallback={null}><SchoolNotifier /></Suspense>}
    </div>
  )
}
