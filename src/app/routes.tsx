import { lazy, Suspense } from 'react'
import { createBrowserRouter, Navigate } from 'react-router-dom'
import { AppLayout } from '@components/layout/AppLayout'
import { FullscreenLoader } from '@components/ui/FullscreenLoader'
import { PageSkeleton } from '@components/ui/PageSkeleton'
import { ErrorBoundary } from '@components/ui/ErrorBoundary'
import { SCHOOL_ENABLED } from '@engines/license/schoolLicense'

// Lazy load all feature pages
const SplashPage = lazy(() => import('@features/onboarding/SplashPage'))
const OnboardingPage = lazy(() => import('@features/onboarding/OnboardingPage'))
const LicensePage = lazy(() => import('@features/license/LicensePage'))
const SubscribePage = lazy(() => import('@features/billing/SubscribePage'))
const ProfileSelectPage = lazy(() => import('@features/profile/ProfileSelectPage'))
const AuthPage = lazy(() => import('@features/auth/AuthPage'))
const ResetPasswordPage = lazy(() => import('@features/auth/ResetPasswordPage'))
const AuthCallback = lazy(() => import('@features/auth/AuthCallback'))

const HomePage = lazy(() => import('@features/home/HomePage'))
const SubjectsPage = lazy(() => import('@features/subjects/SubjectsPage'))
const CurriculumMapPage = lazy(() => import('@features/subjects/CurriculumMapPage'))
const CurriculumOverviewPage = lazy(() => import('@features/subjects/CurriculumOverviewPage'))
const TopicDetailPage = lazy(() => import('@features/subjects/TopicDetailPage'))
const BossBattlePage = lazy(() => import('@features/boss/BossBattlePage'))

const QuizPage = lazy(() => import('@features/quiz/QuizPage'))
const QuizResultPage = lazy(() => import('@features/quiz/QuizResultPage'))

const ExamPage = lazy(() => import('@features/exam/ExamPage'))
const ExamResultPage = lazy(() => import('@features/exam/ExamResultPage'))
const LGSArenaPage = lazy(() => import('@features/exam/LGSArenaPage'))
const ExamArchivePage = lazy(() => import('@features/exam/ExamArchivePage'))

const MistakesPage = lazy(() => import('@features/mistakes/MistakesPage'))
const FavoritesPage = lazy(() => import('@features/mistakes/FavoritesPage'))
const MissionsPage = lazy(() => import('@features/missions/MissionsPage'))
const GameMapPage = lazy(() => import('@features/gamification/GameMapPage'))
const AchievementsPage = lazy(() => import('@features/gamification/AchievementsPage'))
const AvatarPage = lazy(() => import('@features/gamification/AvatarPage'))

const WeeklyReportPage = lazy(() => import('@features/home/WeeklyReportPage'))
const AnalyticsPage = lazy(() => import('@features/analytics/AnalyticsPage'))
const ProfilePage = lazy(() => import('@features/profile/ProfilePage'))
const ParentDashboardPage = lazy(() => import('@features/parent/ParentDashboardPage'))

const SettingsPage = lazy(() => import('@features/settings/SettingsPage'))
const OfflineCenterPage = lazy(() => import('@features/settings/OfflineCenterPage'))
const AboutPage = lazy(() => import('@features/settings/AboutPage'))
const SupportPage = lazy(() => import('@features/settings/SupportPage'))
const PrivacyPolicyPage = lazy(() => import('@features/settings/PrivacyPolicyPage'))

const AdminPage = lazy(() => import('@features/admin/AdminPage'))
const BilimYolundaPage = lazy(() => import('@features/landing/BilimYolundaPage'))
const SchoolPage = lazy(() => import('@features/school/SchoolPage'))
const MySchoolPage = lazy(() => import('@features/school/MySchoolPage'))
const SchoolTestPage = lazy(() => import('@features/school/SchoolTestPage'))
const LiveExamPage = lazy(() => import('@features/school/LiveExamPage'))

function S({ children, inline = false }: { children: React.ReactNode; inline?: boolean }) {
  return (
    <ErrorBoundary>
      <Suspense fallback={inline ? <PageSkeleton /> : <FullscreenLoader />}>{children}</Suspense>
    </ErrorBoundary>
  )
}

export const router = createBrowserRouter([
  {
    path: '/login',
    element: <S><AuthPage /></S>,
  },
  {
    path: '/auth/callback',
    element: <S><AuthCallback /></S>,
  },
  {
    path: '/sifre-yenile',
    element: <S><ResetPasswordPage /></S>,
  },
  {
    path: '/splash',
    element: <S><SplashPage /></S>,
  },
  {
    path: '/onboarding',
    element: <S><OnboardingPage /></S>,
  },
  {
    path: '/license',
    element: <S><LicensePage /></S>,
  },
  {
    path: '/subscribe',
    element: <S><SubscribePage /></S>,
  },
  {
    path: '/profile',
    element: <S><ProfileSelectPage /></S>,
  },
  {
    path: '/bilim-yolunda',
    element: <S><BilimYolundaPage /></S>,
  },
  {
    path: '/',
    element: <AppLayout />,
    children: [
      {
        index: true,
        element: <Navigate to="/home" replace />,
      },
      {
        path: 'home',
        element: <S inline><HomePage /></S>,
      },
      {
        path: 'subjects',
        element: <S inline><SubjectsPage /></S>,
      },
      {
        path: 'curriculum',
        element: <S inline><CurriculumOverviewPage /></S>,
      },
      {
        path: 'curriculum/:subjectCode',
        element: <S inline><CurriculumMapPage /></S>,
      },
      {
        path: 'boss/:topicId',
        element: <S inline><BossBattlePage /></S>,
      },
      {
        path: 'topic/:topicId',
        element: <S inline><TopicDetailPage /></S>,
      },
      {
        path: 'quiz/:mode',
        element: <S><QuizPage /></S>,
      },
      {
        path: 'quiz/result/:sessionId',
        element: <S><QuizResultPage /></S>,
      },
      {
        path: 'exam',
        element: <S><ExamPage /></S>,
      },
      {
        path: 'exam/result/:attemptId',
        element: <S><ExamResultPage /></S>,
      },
      {
        path: 'lgs-arena',
        element: <S><LGSArenaPage /></S>,
      },
      {
        path: 'exam-archive',
        element: <S><ExamArchivePage /></S>,
      },
      {
        path: 'mistakes',
        element: <S inline><MistakesPage /></S>,
      },
      {
        path: 'favorites',
        element: <S inline><FavoritesPage /></S>,
      },
      {
        path: 'missions',
        element: <S inline><MissionsPage /></S>,
      },
      {
        path: 'game-map',
        element: <S><GameMapPage /></S>,
      },
      {
        path: 'achievements',
        element: <S><AchievementsPage /></S>,
      },
      {
        path: 'avatar',
        element: <S><AvatarPage /></S>,
      },
      {
        path: 'analytics',
        element: <S><AnalyticsPage /></S>,
      },
      {
        path: 'karne',
        element: <S><WeeklyReportPage /></S>,
      },
      {
        path: 'profile/:studentId',
        element: <S><ProfilePage /></S>,
      },
      {
        path: 'parent',
        element: <S><ParentDashboardPage /></S>,
      },
      {
        path: 'settings',
        element: <S><SettingsPage /></S>,
      },
      {
        path: 'offline',
        element: <S><OfflineCenterPage /></S>,
      },
      {
        path: 'about',
        element: <S><AboutPage /></S>,
      },
      {
        path: 'support',
        element: <S><SupportPage /></S>,
      },
      {
        path: 'privacy',
        element: <S><PrivacyPolicyPage /></S>,
      },
      ...(SCHOOL_ENABLED ? [
        { path: 'okulum', element: <S inline><MySchoolPage /></S> },
        { path: 'okulum/test/:testId', element: <S inline><SchoolTestPage /></S> },
        { path: 'okulum/sinav/:examId', element: <S inline><LiveExamPage /></S> },
      ] : []),
    ],
  },
  {
    path: '/admin',
    element: <S><AdminPage /></S>,
  },
  ...(SCHOOL_ENABLED ? [{ path: '/okul', element: <S><SchoolPage /></S> }] : []),
  {
    path: '*',
    element: <Navigate to="/home" replace />,
  },
])
