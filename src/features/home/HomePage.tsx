import { useNavigate, Link } from 'react-router-dom'
import { useState, useEffect, useCallback, useRef } from 'react'
import { createPortal } from 'react-dom'
import { motion } from 'framer-motion'
import {
  Target, AlertCircle, Flame, Zap,
  Trophy, ArrowRight, BarChart3, Gamepad2, ChevronRight, CalendarDays,
  Dice1, Dice2, Dice3, Dice4, Dice5, Dice6, CheckCircle2, XCircle, Star, X,
} from 'lucide-react'
import { useStudentStore } from '@/app/stores/studentStore'
import { SUBJECTS, LGS_SUBJECTS } from '@core/constants/subjects'
import { SubjectIcon } from '@components/ui/SubjectIcon'
import { selectSubjectAccuracy, selectLevelSummary } from '@engines/analytics/StatsSelectors'
import { getLevelForXP, getXPToNextLevel } from '@engines/gamification/levels'
import { cn } from '@utils/cn'
import { appConfig, XP_REWARDS } from '@core/config'
import { CoachCard } from './CoachCard'
import type { TaskItem, WeeklyTask } from '@core/types'
import { supabase as _supabase } from '@storage/supabase/client'
import { getSetting, setSetting } from '@storage/supabase'
import { gamificationService } from '@engines/gamification/GamificationService'
import { awardSpecialBadge } from '@engines/gamification/BadgeEngine'
import { useNotificationStore } from '@app/stores/notificationStore'
import { MathText } from '@components/ui/MathText'
import { loadQuestionPageMap, getQuestionImageUrl, getQuestionCrop, shownOptions } from '@utils/lgsPageMap'
import { QuestionFigure } from '@components/ui/QuestionFigure'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const sb = _supabase as any

const TODAY_KEY = () => `sk_surprise_${new Date().toISOString().slice(0, 10)}`

/* ── Hero ─────────────────────────────────────────────────────────────────── */

function GreetingHero({ examDate }: { examDate?: string }) {
  const profile  = useStudentStore((s) => s.profile)
  const h        = new Date().getHours()
  const greeting = h < 12 ? 'Günaydın' : h < 18 ? 'İyi günler' : 'İyi akşamlar'
  const sub      = h < 12 ? 'Sabah seansı hazır.' : h < 18 ? 'Öğleden sonra da tempo sürsün.' : 'Gece çalışması en verimli çalışma.'
  const firstName = profile?.name?.split(' ')[0] ?? 'Öğrenci'

  const days = examDate != null
    ? Math.ceil((new Date(examDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
    : null

  const isDay = h >= 6 && h < 19
  const urgencyColor = days == null ? '#38bdf8' : days <= 30 ? '#fb7185' : days <= 90 ? '#fbbf24' : '#a5b4fc'

  return (
    <div
      className="relative rounded-3xl overflow-hidden px-5 py-5 sm:px-7 sm:py-6 shadow-xl"
      style={{
        background: isDay
          ? 'linear-gradient(135deg, #075985 0%, #0284c7 52%, #0ea5e9 100%)'
          : 'linear-gradient(135deg, #090d1f 0%, #151c3c 55%, #241748 100%)',
        border: isDay
          ? '1px solid rgba(186,230,253,0.35)'
          : '1px solid rgba(129,140,248,0.28)',
      }}
    >
      {/* Arka plan atmosferi: Gece (keskin yıldızlar + kayan yıldız) / Gündüz (güneş + keskin bulutlar + kuşlar) */}
      <HeroAtmosphereLayer isDay={isDay} />

      {/* İçerik: Sol yazı + Orta Sonsuzluk + Sağ Gün Kaldı (tek birleşik responsive düzen) */}
      <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        {/* Sol: Karşılama & İsim */}
        <div className="min-w-0 sm:max-w-[230px] lg:max-w-[260px]">
          <p
            className="text-[10px] font-extrabold mb-1 uppercase tracking-[0.14em]"
            style={{ color: isDay ? 'rgba(224,242,254,0.92)' : 'rgba(199,210,254,0.85)' }}
          >
            {greeting}
          </p>
          <h1
            className="text-3xl sm:text-4xl lg:text-[42px] leading-none font-black break-words text-white"
            style={{
              fontFamily: 'var(--font-display)',
              letterSpacing: '-0.025em',
              textShadow: '0 2px 12px rgba(0,0,0,0.22)',
            }}
          >
            {firstName}
          </h1>
          <p
            className="text-xs sm:text-sm mt-2 font-medium"
            style={{ color: isDay ? 'rgba(240,249,255,0.92)' : 'rgba(226,232,240,0.85)' }}
          >
            {sub}
          </p>
        </div>

        {/* Orta: Keskin, net, büyük ve kalın Sonsuzluk (∞) Çizgisi */}
        <div className="flex-1 flex items-center justify-center min-w-[200px] max-w-[280px] sm:max-w-[380px] lg:max-w-[460px] mx-auto sm:mx-0">
          <SharpInfinityMark isDay={isDay} />
        </div>

        {/* Sağ: Gün Kaldı */}
        {days != null && days >= 0 && (
          <motion.div
            initial={{ opacity: 0, scale: 0.88 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.45, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
            className="self-start sm:self-center shrink-0 flex sm:flex-col items-center justify-center gap-2 sm:gap-0.5 rounded-2xl px-4 py-2.5 sm:py-3.5"
            style={{
              background: isDay ? 'rgba(255,255,255,0.16)' : 'rgba(15,23,42,0.55)',
              border: `1px solid ${urgencyColor}66`,
              minWidth: '84px',
            }}
          >
            <span
              className="text-2xl sm:text-3xl font-black leading-none text-white tabular-nums"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {days}
            </span>
            <span
              className="text-[10px] font-bold uppercase tracking-wider"
              style={{ color: isDay ? '#fef08a' : urgencyColor }}
            >
              gün kaldı
            </span>
          </motion.div>
        )}
      </div>
    </div>
  )
}

function NightSkyCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let rafId = 0
    let w = 0
    let h = 0

    const resize = () => {
      const parent = canvas.parentElement
      if (!parent) return
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      w = parent.clientWidth
      h = parent.clientHeight
      canvas.width = Math.max(1, Math.floor(w * dpr))
      canvas.height = Math.max(1, Math.floor(h * dpr))
      canvas.style.width = `${w}px`
      canvas.style.height = `${h}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    window.addEventListener('resize', resize)

    const stars = Array.from({ length: 28 }, (_, i) => ({
      x: ((i * 73 + 19) % 100) / 100,
      y: ((i * 41 + 11) % 100) / 100,
      r: i % 5 === 0 ? 1.4 : i % 2 === 0 ? 1.0 : 0.7,
      speed: 0.0012 + (i % 4) * 0.0005,
      phase: i * 0.8,
    }))

    interface Meteor {
      x: number
      y: number
      vx: number
      vy: number
      len: number
      life: number
      maxLife: number
    }
    const meteors: Meteor[] = []
    let nextSpawnAt = performance.now() + 1200

    const spawnMeteor = () => {
      const angle = (20 + Math.random() * 14) * (Math.PI / 180)
      const speed = 7.5 + Math.random() * 3.5
      meteors.push({
        x: w * (0.05 + Math.random() * 0.55),
        y: h * (0.04 + Math.random() * 0.25),
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        len: 55 + Math.random() * 45,
        life: 0,
        maxLife: 34 + Math.floor(Math.random() * 14),
      })
    }

    const render = (now: number) => {
      ctx.clearRect(0, 0, w, h)

      // Crisp twinkling stars
      for (const s of stars) {
        const alpha = 0.28 + 0.72 * (0.5 + 0.5 * Math.sin(now * s.speed + s.phase))
        ctx.fillStyle = `rgba(226, 232, 255, ${alpha.toFixed(3)})`
        ctx.beginPath()
        ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2)
        ctx.fill()
      }

      if (now >= nextSpawnAt && w > 0) {
        spawnMeteor()
        nextSpawnAt = now + 2600 + Math.random() * 3400
      }

      // Realistic tapered meteors burning out in the atmosphere
      for (let i = meteors.length - 1; i >= 0; i--) {
        const m = meteors[i]
        m.x += m.vx
        m.y += m.vy
        m.life += 1

        const progress = m.life / m.maxLife
        const fade = progress < 0.2 ? progress / 0.2 : Math.max(0, 1 - (progress - 0.2) / 0.8)
        const tailScale = 0.5 + 0.5 * Math.sin(progress * Math.PI)
        const mag = Math.hypot(m.vx, m.vy) || 1
        const tx = m.x - (m.vx / mag) * m.len * tailScale
        const ty = m.y - (m.vy / mag) * m.len * tailScale

        const grad = ctx.createLinearGradient(tx, ty, m.x, m.y)
        grad.addColorStop(0, 'rgba(147, 197, 253, 0)')
        grad.addColorStop(0.65, `rgba(147, 197, 253, ${(0.42 * fade).toFixed(3)})`)
        grad.addColorStop(0.92, `rgba(224, 242, 254, ${(0.88 * fade).toFixed(3)})`)
        grad.addColorStop(1, `rgba(255, 255, 255, ${fade.toFixed(3)})`)

        ctx.strokeStyle = grad
        ctx.lineWidth = 1.8
        ctx.lineCap = 'round'
        ctx.beginPath()
        ctx.moveTo(tx, ty)
        ctx.lineTo(m.x, m.y)
        ctx.stroke()

        // Bright pinpoint meteor head
        ctx.fillStyle = `rgba(255, 255, 255, ${fade.toFixed(3)})`
        ctx.beginPath()
        ctx.arc(m.x, m.y, 1.5, 0, Math.PI * 2)
        ctx.fill()

        if (m.life >= m.maxLife) {
          meteors.splice(i, 1)
        }
      }

      rafId = requestAnimationFrame(render)
    }

    rafId = requestAnimationFrame(render)
    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('resize', resize)
    }
  }, [])

  return <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-none" />
}

function HeroAtmosphereLayer({ isDay }: { isDay: boolean }) {
  return (
    <div className="absolute inset-0 pointer-events-none select-none overflow-hidden" aria-hidden="true">
      {!isDay ? (
        <NightSkyCanvas />
      ) : (
        <>
          {/* Keskin vektörel güneş */}
          <motion.div
            animate={{ scale: [1, 1.06, 1] }}
            transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute -top-4 right-10 w-16 h-16 rounded-full"
            style={{
              background: 'radial-gradient(circle, #fef08a 0%, #fbbf24 55%, rgba(251,191,36,0) 75%)',
              opacity: 0.85,
            }}
          />
          {/* Keskin vektörel bulutlar (bulanıklık yok) */}
          <motion.svg
            viewBox="0 0 120 40"
            className="absolute top-2 w-24 h-8 text-white/25"
            animate={{ x: ['-15%', '115%'] }}
            transition={{ duration: 32, repeat: Infinity, ease: 'linear' }}
          >
            <path
              d="M25 32 H95 A12 12 0 0 0 95 10 A16 16 0 0 0 65 6 A18 18 0 0 0 32 14 A10 10 0 0 0 25 32 Z"
              fill="currentColor"
            />
          </motion.svg>
          <motion.svg
            viewBox="0 0 120 40"
            className="absolute bottom-2 w-28 h-9 text-white/20"
            animate={{ x: ['115%', '-20%'] }}
            transition={{ duration: 40, repeat: Infinity, ease: 'linear' }}
          >
            <path
              d="M25 32 H95 A12 12 0 0 0 95 10 A16 16 0 0 0 65 6 A18 18 0 0 0 32 14 A10 10 0 0 0 25 32 Z"
              fill="currentColor"
            />
          </motion.svg>
          {/* Uçan kuşlar */}
          {[0, 1, 2].map((birdIdx) => (
            <motion.svg
              key={birdIdx}
              viewBox="0 0 24 12"
              className="absolute w-5 h-3 text-white/85"
              style={{ top: `${20 + birdIdx * 20}%` }}
              initial={{ left: `${-10 - birdIdx * 10}%` }}
              animate={{
                left: ['-10%', '110%'],
                y: [0, -4, 2, -3, 0],
              }}
              transition={{
                duration: 12 + birdIdx * 2.5,
                delay: birdIdx * 1.6,
                repeat: Infinity,
                ease: 'linear',
              }}
            >
              <path
                d="M2 8 Q7 2 12 7 Q17 2 22 8"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
              />
            </motion.svg>
          ))}
        </>
      )}
    </div>
  )
}

function SharpInfinityMark({ isDay }: { isDay: boolean }) {
  const infinityPath =
    'M 160 52 C 122 6, 30 6, 30 52 C 30 98, 122 98, 160 52 C 198 6, 290 6, 290 52 C 290 98, 198 98, 160 52 Z'

  return (
    <svg
      viewBox="0 0 320 104"
      className="w-full h-20 sm:h-24 lg:h-28 overflow-visible select-none pointer-events-none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={isDay ? 'sharp-inf-day' : 'sharp-inf-night'} x1="0%" y1="0%" x2="100%" y2="0%">
          {isDay ? (
            <>
              <stop offset="0%" stopColor="#e0f2fe" />
              <stop offset="50%" stopColor="#ffffff" />
              <stop offset="100%" stopColor="#fde047" />
            </>
          ) : (
            <>
              <stop offset="0%" stopColor="#38bdf8" />
              <stop offset="50%" stopColor="#a5b4fc" />
              <stop offset="100%" stopColor="#e879f9" />
            </>
          )}
        </linearGradient>
      </defs>

      {/* Keskin ve kalın ana sonsuzluk çizgisi */}
      <path
        d={infinityPath}
        fill="none"
        stroke={`url(#${isDay ? 'sharp-inf-day' : 'sharp-inf-night'})`}
        strokeWidth="5.5"
        strokeOpacity="0.52"
        strokeLinecap="round"
      />

      {/* Sonsuzluk üzerinde keskin akan ışık izi */}
      <motion.path
        d={infinityPath}
        fill="none"
        stroke={isDay ? '#fef08a' : '#ffffff'}
        strokeWidth="6.2"
        strokeLinecap="round"
        strokeDasharray="64 620"
        animate={{ strokeDashoffset: [0, -684] }}
        transition={{ duration: 3.6, repeat: Infinity, ease: 'linear' }}
      />
    </svg>
  )
}

/* ── Level Card ─────────────────────────────────────────────────────────────── */

function StatPill({
  icon, value, label, color,
}: { icon: React.ReactNode; value: string | number; label: string; color: string }) {
  return (
    <div
      className="flex-1 rounded-xl px-3 py-2.5 flex flex-col gap-1"
      style={{
        background: `${color}10`,
        border: `1px solid ${color}22`,
      }}
    >
      <div className="flex items-center gap-1.5">
        <span style={{ color }}>{icon}</span>
        <span
          className="text-sm font-black leading-none"
          style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-display)' }}
        >
          {value}
        </span>
      </div>
      <span className="text-[10px] font-medium" style={{ color: 'var(--text-faint)' }}>{label}</span>
    </div>
  )
}

function LevelCard() {
  const stats   = useStudentStore((s) => s.stats)
  const streak  = useStudentStore((s) => s.streak)
  const profile = useStudentStore((s) => s.profile)
  const totalXP = stats?.totalXP ?? 0
  const level   = getLevelForXP(totalXP)
  const { current, required } = getXPToNextLevel(totalXP)
  const pct = required > 0 ? Math.min(100, Math.round((current / required) * 100)) : 100

  return (
    <div
      className="rounded-2xl p-5 overflow-hidden relative"
      style={{
        background: 'var(--bg-surface)',
        border: '1px solid var(--border-default)',
        boxShadow:
          '0 1px 0 rgba(255,255,255,0.05) inset, 0 4px 6px -1px rgba(0,0,0,0.25), 0 16px 40px rgba(0,0,0,0.18)',
      }}
    >
      {/* Top accent */}
      <div
        className="absolute inset-x-0 top-0 h-px pointer-events-none"
        style={{
          background:
            'linear-gradient(90deg, transparent 0%, rgba(99,102,241,0.7) 25%, rgba(139,92,246,0.9) 55%, rgba(168,85,247,0.5) 80%, transparent 100%)',
        }}
      />
      {/* Ambient glow */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse 100% 60% at 50% 0%, rgba(99,102,241,0.07) 0%, transparent 65%), radial-gradient(ellipse 50% 60% at 100% 100%, rgba(139,92,246,0.04) 0%, transparent 50%)',
        }}
      />

      <div className="relative flex items-center gap-5">
        {/* Level ring */}
        <div className="relative shrink-0 w-[88px] h-[88px]">
          {/* Halo glow */}
          <div
            className="absolute inset-0 rounded-full pointer-events-none"
            style={{
              background: 'radial-gradient(circle, rgba(99,102,241,0.22) 0%, transparent 70%)',
              filter: 'blur(10px)',
              transform: 'scale(1.35)',
            }}
          />
          <svg className="w-full h-full -rotate-90" viewBox="0 0 88 88">
            <defs>
              <linearGradient id="lvlGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="var(--color-primary-400)" />
                <stop offset="100%" stopColor="var(--color-secondary-500)" />
              </linearGradient>
            </defs>
            <circle cx="44" cy="44" r="37" fill="none" stroke="var(--bg-muted)" strokeWidth="5.5" />
            <circle
              cx="44" cy="44" r="37" fill="none"
              stroke="url(#lvlGrad)" strokeWidth="5.5"
              strokeDasharray={`${2 * Math.PI * 37}`}
              strokeDashoffset={`${2 * Math.PI * 37 * (1 - pct / 100)}`}
              strokeLinecap="round"
              style={{
                filter: 'drop-shadow(0 0 6px rgba(99,102,241,0.75)) drop-shadow(0 0 14px rgba(99,102,241,0.35))',
                transition: 'stroke-dashoffset 1.3s cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span
              className="text-2xl font-black leading-none"
              style={{
                color: 'var(--color-primary-400)',
                fontFamily: 'var(--font-display)',
                textShadow: '0 0 14px rgba(99,102,241,0.6)',
              }}
            >
              {level.number}
            </span>
            <span
              className="text-[9px] font-bold mt-0.5 uppercase"
              style={{ color: 'var(--text-faint)', letterSpacing: '0.12em' }}
            >
              Lv
            </span>
          </div>
        </div>

        <div className="flex-1 min-w-0">
          <p
            className="font-black text-xl leading-tight mb-0.5"
            style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-display)', letterSpacing: '-0.015em' }}
          >
            {level.name}
          </p>
          <p className="text-xs" style={{ color: 'var(--text-faint)' }}>
            {current.toLocaleString('tr-TR')} / {required.toLocaleString('tr-TR')} XP
          </p>
          <div className="mt-3 h-2 rounded-full overflow-hidden" style={{ background: 'var(--bg-muted)' }}>
            <motion.div
              className="h-full rounded-full"
              style={{
                background: 'linear-gradient(90deg, var(--color-primary-400), var(--color-secondary-500))',
              }}
              initial={{ width: 0 }}
              animate={{ width: `${pct}%` }}
              transition={{ duration: 1.3, delay: 0.4, ease: [0.22, 1, 0.36, 1] }}
            />
          </div>
          <p className="text-[11px] mt-1.5 font-medium" style={{ color: 'var(--text-faint)' }}>%{pct} tamamlandı</p>
        </div>
      </div>

      {/* Stat row */}
      <div
        className="flex gap-2 mt-5 pt-4"
        style={{ borderTop: '1px solid var(--border-subtle)' }}
      >
        <StatPill
          icon={<Flame size={13} className="fill-orange-500 text-orange-500" />}
          value={streak?.currentStreak ?? 0}
          label="Gün serisi"
          color="#f97316"
        />
        <StatPill
          icon={<Zap size={13} style={{ color: 'var(--color-primary-400)' }} />}
          value={(stats?.totalXP ?? 0).toLocaleString('tr-TR')}
          label="Toplam XP"
          color="var(--color-primary-400)"
        />
        {profile && (
          <Link
            to={`/profile/${profile.id}`}
            className="flex-1 rounded-xl flex items-center justify-center gap-1.5 transition-all duration-200 hover:opacity-75 active:scale-95"
            style={{
              background: 'rgba(99,102,241,0.1)',
              border: '1px solid rgba(99,102,241,0.2)',
            }}
          >
            <Trophy size={13} style={{ color: 'var(--color-primary-400)' }} />
            <span className="text-[11px] font-bold" style={{ color: 'var(--color-primary-400)' }}>Profil</span>
          </Link>
        )}
      </div>
    </div>
  )
}

/* ── Quick Actions ────────────────────────────────────────────────────────── */

const SECONDARY_ACTIONS = [
  {
    icon: AlertCircle,
    label: 'Yanlışlar',
    sub: 'Hataları tekrar et',
    to: '/mistakes',
    gradFrom: '#f97316',
    gradTo: '#ef4444',
    glow: 'rgba(249,115,22,0.35)',
  },
  {
    icon: Gamepad2,
    label: 'Macera',
    sub: 'Haritayı keşfet',
    to: '/game-map',
    gradFrom: '#10b981',
    gradTo: '#0d9488',
    glow: 'rgba(16,185,129,0.35)',
  },
  {
    icon: BarChart3,
    label: 'Analiz',
    sub: 'İstatistikler',
    to: '/analytics',
    gradFrom: '#0ea5e9',
    gradTo: '#6366f1',
    glow: 'rgba(14,165,233,0.35)',
  },
]

function QuickActions() {
  const navigate = useNavigate()

  return (
    <div>
      <p
        className="text-[10px] font-bold mb-3 uppercase"
        style={{ color: 'var(--text-faint)', letterSpacing: '0.1em' }}
      >
        Hızlı Başla
      </p>

      {/* LGS Arena — featured action */}
      <button
        onClick={() => navigate('/lgs-arena')}
        className="group w-full rounded-2xl p-5 text-left relative overflow-hidden mb-3 transition-all duration-300 hover:brightness-110 hover:-translate-y-0.5 active:scale-[0.99]"
        style={{
          background: 'linear-gradient(135deg, #4338ca 0%, #6d28d9 45%, #7c3aed 75%, #9333ea 100%)',
          boxShadow:
            '0 1px 0 rgba(255,255,255,0.12) inset, 0 8px 32px rgba(99,102,241,0.45), 0 2px 8px rgba(0,0,0,0.3)',
        }}
      >
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            backgroundImage:
              'radial-gradient(circle at 85% 15%, rgba(255,255,255,0.22) 0%, transparent 35%), radial-gradient(circle at 15% 90%, rgba(255,255,255,0.06) 0%, transparent 30%)',
          }}
        />
        <div className="relative flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <div
                className="w-6 h-6 rounded-lg flex items-center justify-center"
                style={{ background: 'rgba(255,255,255,0.15)' }}
              >
                <Target size={13} className="text-white" />
              </div>
              <span
                className="text-[11px] font-semibold text-white/60 uppercase"
                style={{ letterSpacing: '0.08em' }}
              >
                LGS Sınavı
              </span>
            </div>
            <p
              className="text-xl font-black text-white leading-tight"
              style={{ fontFamily: 'var(--font-display)', letterSpacing: '-0.015em' }}
            >
              Arena'ya Gir
            </p>
            <p className="text-white/50 text-xs mt-1">Gerçek sınav koşullarında test ol</p>
          </div>
          <div
            className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 transition-all duration-200 group-hover:scale-105"
            style={{
              background: 'rgba(255,255,255,0.15)',
              border: '1px solid rgba(255,255,255,0.2)',
              boxShadow: '0 4px 12px rgba(0,0,0,0.2)',
            }}
          >
            <ArrowRight size={20} className="text-white group-hover:translate-x-0.5 transition-transform" />
          </div>
        </div>
      </button>

      {/* Secondary 3-col */}
      <div className="grid grid-cols-3 gap-2.5">
        {SECONDARY_ACTIONS.map((a) => (
          <button
            key={a.to}
            onClick={() => navigate(a.to)}
            className="group rounded-2xl p-3.5 flex flex-col items-start gap-2.5 text-left transition-all duration-200 hover:-translate-y-0.5 active:scale-95 relative min-w-0 overflow-hidden"
            style={{
              background: 'var(--bg-surface)',
              border: `1px solid ${a.gradFrom}28`,
              boxShadow: '0 4px 16px rgba(0,0,0,0.1), 0 1px 0 rgba(255,255,255,0.04) inset',
            }}
          >
            <div
              className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"
              style={{ background: `radial-gradient(circle at 30% 30%, ${a.gradFrom}18 0%, transparent 60%)` }}
            />
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 relative"
              style={{
                background: `linear-gradient(135deg, ${a.gradFrom}, ${a.gradTo})`,
                boxShadow: `0 4px 12px ${a.glow}, 0 1px 0 rgba(255,255,255,0.2) inset`,
              }}
            >
              <a.icon size={15} className="text-white" />
            </div>
            <div className="w-full min-w-0 relative">
              <p className="text-xs font-black leading-snug break-words" style={{ color: 'var(--text-primary)' }}>
                {a.label}
              </p>
              <p className="text-[10px] leading-snug mt-0.5 break-words" style={{ color: 'var(--text-faint)' }}>
                {a.sub}
              </p>
            </div>
          </button>
        ))}
      </div>
    </div>
  )
}

/* ── Sürpriz Soru ───────────────────────────────────────────────────────── */

type SurprizePhase = 'idle' | 'loading' | 'question' | 'answered'
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type SurprizeQuestion = { id: string; text: string; options: any[]; correctAnswer: string; difficulty: string; explanation?: string }

const DICE_ICONS = [Dice1, Dice2, Dice3, Dice4, Dice5, Dice6]

function SurprizeCard() {
  const profile = useStudentStore((s) => s.profile)
  const { addNotification } = useNotificationStore()
  const [phase, setPhase] = useState<SurprizePhase>('idle')
  const [question, setQuestion] = useState<SurprizeQuestion | null>(null)
  const [selected, setSelected] = useState<string | null>(null)
  const [isCorrect, setIsCorrect] = useState(false)
  const [usedToday, setUsedToday] = useState(false)
  const [modalOpen, setModalOpen] = useState(false)
  const [diceFace, setDiceFace] = useState(5)
  const [pageMap, setPageMap] = useState<Record<string, string>>({})

  useEffect(() => {
    try {
      if (localStorage.getItem(TODAY_KEY())) setUsedToday(true)
    } catch { /* ignore */ }
    if (profile?.id) {
      const todayIso = new Date().toISOString().slice(0, 10)
      getSetting<string>(`lucky_question_date_${profile.id}`, '')
        .then((val) => {
          if (val === todayIso) {
            setUsedToday(true)
            try { localStorage.setItem(TODAY_KEY(), '1') } catch { /* ignore */ }
          }
        })
        .catch(() => {})
    }
    loadQuestionPageMap().then(setPageMap)
  }, [profile?.id])

  async function handleReveal() {
    if (usedToday || phase !== 'idle' || !profile) return
    setModalOpen(true)
    setPhase('loading')
    const rollInterval = setInterval(() => {
      setDiceFace((f) => (f + 1) % 6)
    }, 110)

    try {
      const [{ data }] = await Promise.all([
        sb
          .from('questions')
          .select('id, content_text, options, correct_answer, difficulty, explanation')
          .eq('grade', profile.grade)
          .order('id')
          .limit(100),
        new Promise((r) => setTimeout(r, 1100)),
      ])
      clearInterval(rollInterval)
      if (!data || data.length === 0) {
        setPhase('idle')
        setModalOpen(false)
        return
      }
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const raw = data[Math.floor(Math.random() * data.length)] as any
      setQuestion({
        id: raw.id,
        text: raw.content_text ?? '',
        options: raw.options ?? [],
        correctAnswer: raw.correct_answer ?? '',
        difficulty: raw.difficulty ?? 'medium',
        explanation: raw.explanation,
      })
      setPhase('question')
    } catch {
      clearInterval(rollInterval)
      setPhase('idle')
      setModalOpen(false)
    }
  }

  const handleAnswer = useCallback(async (optId: string) => {
    if (!question || selected || phase !== 'question' || !profile) return
    setSelected(optId)
    const correct = optId === question.correctAnswer
    setIsCorrect(correct)
    setPhase('answered')
    try { localStorage.setItem(TODAY_KEY(), '1') } catch { /* ignore */ }
    setUsedToday(true)
    if (profile?.id) {
      void setSetting(`lucky_question_date_${profile.id}`, new Date().toISOString().slice(0, 10)).catch(() => {})
    }

    if (correct) {
      try {
        await gamificationService.awardXP(profile.id, XP_REWARDS.surprise_correct, 'bonus', 'Sürpriz Soru bonusu')
        const badge = await awardSpecialBadge(profile.id, 'sans-sorusu')
        addNotification({ type: 'xp_gain', title: `+${XP_REWARDS.surprise_correct} XP Bonus`, body: 'Sürpriz soruyu doğru yanıtladın!', icon: '🎲' })
        if (badge) addNotification({ type: 'badge', title: 'Yeni Rozet!', body: badge.name, icon: badge.icon })
      } catch { /* ignore */ }
    }
  }, [question, selected, phase, profile])

  const diffLabel: Record<string, string> = { easy: 'Kolay', medium: 'Orta', hard: 'Zor', very_hard: 'Çok Zor' }
  const diffColor: Record<string, string> = { easy: '#22c55e', medium: '#f59e0b', hard: '#ef4444', very_hard: '#8b5cf6' }

  if (usedToday && !modalOpen) {
    return (
      <div
        className="rounded-2xl px-5 py-4 flex items-center gap-4"
        style={{
          background: 'var(--bg-surface)',
          border: '1px solid var(--border-default)',
          opacity: 0.5,
        }}
      >
        <div
          className="w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 text-xl"
          style={{ background: 'var(--bg-muted)' }}
        >
          🎲
        </div>
        <div>
          <p className="font-bold text-sm" style={{ color: 'var(--text-primary)' }}>Sürpriz Soru</p>
          <p className="text-xs mt-0.5" style={{ color: 'var(--text-faint)' }}>Yarın tekrar kullanılabilir</p>
        </div>
      </div>
    )
  }

  const ActiveDice = DICE_ICONS[diceFace] ?? Dice6
  const crop = question ? getQuestionCrop(question.id) : null
  const imageOnly = crop !== null && !crop.textOk
  const surpriseImg = question && !crop ? getQuestionImageUrl(question.id, pageMap) : null

  return (
    <>
      <div
        className="rounded-2xl overflow-hidden relative"
        style={{
          background: 'var(--bg-surface)',
          border: '1px solid rgba(139,92,246,0.25)',
          boxShadow:
            '0 1px 0 rgba(255,255,255,0.04) inset, 0 4px 16px rgba(0,0,0,0.14), 0 8px 32px rgba(139,92,246,0.1)',
        }}
      >
        {/* Top accent */}
        <div
          className="absolute inset-x-0 top-0 h-px pointer-events-none"
          style={{
            background:
              'linear-gradient(90deg, transparent, rgba(139,92,246,0.7), rgba(99,102,241,0.6), transparent)',
          }}
        />
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(ellipse 70% 50% at 50% 0%, rgba(139,92,246,0.07) 0%, transparent 60%)',
          }}
        />

        {/* Card header */}
        <div className="px-5 py-4 flex items-center gap-4 relative">
          <motion.div
            className="relative shrink-0"
            animate={phase === 'idle' ? { rotate: [0, 15, -15, 0] } : {}}
            transition={{ duration: 2.5, repeat: Infinity, repeatDelay: 1.5 }}
          >
            <div
              className="absolute inset-0 rounded-2xl pointer-events-none"
              style={{
                background: 'rgba(139,92,246,0.2)',
                filter: 'blur(8px)',
                transform: 'scale(1.4)',
              }}
            />
            <div
              className="relative w-12 h-12 rounded-2xl flex items-center justify-center"
              style={{
                background: 'linear-gradient(135deg, rgba(139,92,246,0.25), rgba(99,102,241,0.2))',
                border: '1px solid rgba(139,92,246,0.3)',
                boxShadow: '0 4px 12px rgba(139,92,246,0.2)',
              }}
            >
              <Dice6 size={22} style={{ color: '#a78bfa' }} />
            </div>
          </motion.div>

          <div className="flex-1 min-w-0">
            <p className="font-black text-sm" style={{ color: 'var(--text-primary)', letterSpacing: '-0.01em' }}>
              Bugünün Şans Sorusu
            </p>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-faint)' }}>
              Doğru yanıtla +{XP_REWARDS.surprise_correct} XP bonus kazan
            </p>
          </div>
          {phase === 'idle' && (
            <button
              onClick={handleReveal}
              disabled={phase !== 'idle'}
              className="px-4 py-2 rounded-xl font-bold text-xs text-white transition-all hover:brightness-110 active:scale-95 shrink-0"
              style={{
                background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                boxShadow: '0 2px 8px rgba(99,102,241,0.45), 0 1px 0 rgba(255,255,255,0.15) inset',
              }}
            >
              Keşfet
            </button>
          )}
        </div>
      </div>

      {/* Zar Animasyonlu Spotlight Modal (Ana sayfa arkaplanda bulanıklaşır) */}
      {modalOpen &&
        createPortal(
          <div className="fixed inset-0 z-[1055] bg-black/65 backdrop-blur-md flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.92, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-3xl bg-[var(--bg-surface)] border border-purple-500/30 shadow-2xl p-5 relative"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-purple-500/15 text-purple-400 flex items-center justify-center">
                    <Dice6 size={18} />
                  </div>
                  <div>
                    <p className="text-sm font-black text-[var(--text-primary)]">Bugünün Şans Sorusu</p>
                    <p className="text-[11px] text-[var(--text-faint)]">
                      Doğru yanıtla +{XP_REWARDS.surprise_correct} XP bonus
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setModalOpen(false)
                    if (phase === 'loading') setPhase('idle')
                  }}
                  aria-label="Kapat"
                  className="w-8 h-8 rounded-xl flex items-center justify-center text-[var(--text-faint)] hover:bg-[var(--bg-subtle)]"
                >
                  <X size={16} />
                </button>
              </div>

              {phase === 'loading' && (
                <div className="py-12 flex flex-col items-center justify-center text-center gap-4">
                  <motion.div
                    animate={{ rotate: [0, 180, 360], scale: [1, 1.2, 0.95, 1.1, 1] }}
                    transition={{ duration: 0.65, repeat: Infinity, ease: 'easeInOut' }}
                    className="w-20 h-20 rounded-3xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-xl shadow-purple-500/35"
                  >
                    <ActiveDice size={40} className="text-white" />
                  </motion.div>
                  <div>
                    <p className="text-base font-black text-[var(--text-primary)]">Zar Atılıyor...</p>
                    <p className="text-xs text-[var(--text-muted)] mt-1">
                      Bugünün şans sorusu senin için seçiliyor
                    </p>
                  </div>
                </div>
              )}

              {(phase === 'question' || phase === 'answered') && question && (
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <span
                      className="text-[10px] font-bold px-2.5 py-1 rounded-full"
                      style={{
                        background: `${diffColor[question.difficulty] ?? '#6366f1'}20`,
                        color: diffColor[question.difficulty] ?? '#6366f1',
                        border: `1px solid ${diffColor[question.difficulty] ?? '#6366f1'}30`,
                      }}
                    >
                      {diffLabel[question.difficulty] ?? question.difficulty}
                    </span>
                  </div>

                  {crop && <QuestionFigure crop={crop} alt="Şans sorusu görseli" className="mb-3" />}
                  {surpriseImg && (
                    <div className="mb-3 rounded-2xl overflow-hidden border border-[var(--border-default)] bg-white">
                      <img src={surpriseImg} alt="Şans sorusu görseli" className="w-full max-h-56 object-contain" />
                    </div>
                  )}

                  {!imageOnly && (
                    <p className="text-sm leading-relaxed mb-4 font-medium whitespace-pre-line" style={{ color: 'var(--text-primary)' }}>
                      <MathText text={question.text} />
                    </p>
                  )}

                  <div className={imageOnly ? 'grid grid-cols-2 gap-2' : 'space-y-2'}>
                    {shownOptions(question.options as Array<{ id: string; label: string; text: string }>, crop).map((opt) => {
                      const isSel = selected === opt.id
                      const isRight = opt.id === question.correctAnswer
                      const showResult = phase === 'answered'
                      let bg = 'var(--bg-subtle)'
                      let border = '1px solid var(--border-default)'
                      let labelBg = 'var(--bg-muted)'
                      let labelColor = 'var(--text-faint)'
                      if (showResult && isRight) {
                        bg = 'rgba(34,197,94,0.1)'
                        border = '1px solid rgba(34,197,94,0.35)'
                        labelBg = 'rgba(34,197,94,0.18)'
                        labelColor = '#22c55e'
                      } else if (showResult && isSel && !isRight) {
                        bg = 'rgba(239,68,68,0.1)'
                        border = '1px solid rgba(239,68,68,0.35)'
                        labelBg = 'rgba(239,68,68,0.18)'
                        labelColor = '#ef4444'
                      }
                      return (
                        <button
                          key={opt.id}
                          onClick={() => handleAnswer(opt.id)}
                          disabled={!!selected}
                          className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-left transition-all hover:brightness-105 active:scale-[0.99]"
                          style={{ background: bg, border }}
                        >
                          <div
                            className="w-6 h-6 rounded-lg flex items-center justify-center shrink-0 text-xs font-black"
                            style={{ background: labelBg, color: labelColor }}
                          >
                            {opt.label}
                          </div>
                          <span className="text-sm flex-1" style={{ color: 'var(--text-primary)' }}>{opt.text}</span>
                          {showResult && isRight && <CheckCircle2 size={15} className="text-green-500 shrink-0" />}
                          {showResult && isSel && !isRight && <XCircle size={15} className="text-red-500 shrink-0" />}
                        </button>
                      )
                    })}
                  </div>

                  {phase === 'answered' && (
                    <motion.div
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="mt-4 space-y-3"
                    >
                      <div
                        className="px-4 py-3.5 rounded-xl flex items-start gap-3"
                        style={{
                          background: isCorrect ? 'rgba(34,197,94,0.08)' : 'rgba(239,68,68,0.08)',
                          border: `1px solid ${isCorrect ? 'rgba(34,197,94,0.25)' : 'rgba(239,68,68,0.25)'}`,
                        }}
                      >
                        {isCorrect
                          ? <Star size={15} className="text-amber-500 shrink-0 mt-0.5" fill="currentColor" />
                          : <XCircle size={15} className="text-red-500 shrink-0 mt-0.5" />
                        }
                        <div>
                          <p className="text-sm font-bold" style={{ color: isCorrect ? '#16a34a' : '#dc2626' }}>
                            {isCorrect ? `Tebrikler! +${XP_REWARDS.surprise_correct} XP Kazandın` : 'Bu sefer olmadı'}
                          </p>
                          {question.explanation && (
                            <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>{question.explanation}</p>
                          )}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setModalOpen(false)}
                        className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-bold transition-colors"
                      >
                        Ana Sayfaya Dön
                      </button>
                    </motion.div>
                  )}
                </div>
              )}
            </motion.div>
          </div>,
          document.body
        )}
    </>
  )
}

/* ── Daily Mission ────────────────────────────────────────────────────────── */

function taskColor(task: TaskItem): string {
  if (task.subjectCode && SUBJECTS[task.subjectCode]) {
    return SUBJECTS[task.subjectCode].color
  }
  const TYPE_COLORS: Record<string, string> = {
    solve_questions: '#6366f1',
    study_minutes:   '#ec4899',
    topic_review:    '#10b981',
    correct_streak:  '#f59e0b',
    speed_round:     '#ef4444',
    wrong_review:    '#8b5cf6',
    exam:            '#0ea5e9',
  }
  return TYPE_COLORS[task.type] ?? '#6366f1'
}

function DailyMissionCard() {
  const navigate  = useNavigate()
  const todayTask = useStudentStore((s) => s.todayTask)

  const items = todayTask?.tasks ?? []
  const tasks = items.map((t) => ({
    label: t.title,
    done:  t.completed,
    xp:    t.xpReward,
    color: taskColor(t),
    progress: t.progress,
    target: t.target,
  }))

  if (tasks.length === 0) {
    return (
      <div
        className="rounded-2xl p-5 animate-pulse"
        style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-default)' }}
      >
        <div className="h-4 rounded bg-(--bg-muted) w-1/3 mb-3" />
        <div className="h-2 rounded bg-(--bg-muted) w-full mb-4" />
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-4 rounded bg-(--bg-muted) w-3/4 mb-3" />
        ))}
      </div>
    )
  }

  const doneCount = tasks.filter((t) => t.done).length
  const pct       = Math.round((doneCount / tasks.length) * 100)
  const totalXP   = todayTask?.xpReward ?? tasks.reduce((a, t) => a + t.xp, 0)

  return (
    <div
      className="rounded-2xl p-5 relative overflow-hidden"
      style={{
        background: 'var(--bg-surface)',
        border: '1px solid var(--border-default)',
        boxShadow: '0 1px 0 rgba(255,255,255,0.04) inset, 0 4px 16px rgba(0,0,0,0.14)',
      }}
    >
      {/* Top accent */}
      <div
        className="absolute inset-x-0 top-0 h-px pointer-events-none"
        style={{
          background:
            'linear-gradient(90deg, transparent, rgba(99,102,241,0.55), rgba(139,92,246,0.55), transparent)',
        }}
      />

      <div className="flex items-start justify-between mb-4">
        <div>
          <p
            className="text-[10px] font-bold mb-1 uppercase"
            style={{ color: 'var(--text-faint)', letterSpacing: '0.1em' }}
          >
            Bugünkü Görev
          </p>
          <p
            className="font-black text-lg"
            style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-display)', letterSpacing: '-0.015em' }}
          >
            {doneCount}/{tasks.length} tamamlandı
          </p>
        </div>
        <div
          className="flex items-center gap-1.5 rounded-xl px-3 py-2"
          style={{
            background: 'rgba(99,102,241,0.1)',
            border: '1px solid rgba(99,102,241,0.2)',
          }}
        >
          <Zap size={12} className="fill-current" style={{ color: 'var(--color-primary-400)' }} />
          <span className="text-xs font-black" style={{ color: 'var(--color-primary-400)' }}>
            +{totalXP} XP
          </span>
        </div>
      </div>

      <div className="h-2 rounded-full mb-5 overflow-hidden" style={{ background: 'var(--bg-muted)' }}>
        <motion.div
          className="h-full rounded-full"
          style={{ background: 'linear-gradient(90deg, var(--color-primary-400), var(--color-secondary-500))' }}
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.8, delay: 0.3, ease: 'easeOut' }}
        />
      </div>

      <div className="space-y-3.5 mb-5">
        {tasks.map((task, i) => (
          <div key={i} className="flex items-center gap-3">
            <div
              className="w-2 h-2 rounded-full shrink-0"
              style={{
                background: task.done ? task.color : 'var(--border-default)',
                boxShadow: task.done ? `0 0 6px ${task.color}80` : 'none',
              }}
            />
            <span
              className={cn('text-sm flex-1 font-medium', task.done && 'line-through')}
              style={{ color: task.done ? 'var(--text-faint)' : 'var(--text-primary)' }}
            >
              {task.label}
            </span>
            <span
              className="text-[11px] font-black shrink-0 px-2 py-0.5 rounded-full"
              style={{
                background: task.done ? 'var(--bg-muted)' : `${task.color}18`,
                color: task.done ? 'var(--text-faint)' : task.color,
              }}
            >
              +{task.xp}
            </span>
          </div>
        ))}
      </div>

      <button
        onClick={() => navigate('/missions')}
        className="w-full h-11 rounded-xl font-bold text-sm text-white flex items-center justify-center gap-2 transition-all duration-200 hover:brightness-110 active:scale-[0.98]"
        style={{
          background: 'linear-gradient(135deg, var(--color-primary-500), var(--color-secondary-500))',
          boxShadow: '0 4px 16px rgba(99,102,241,0.35), 0 1px 0 rgba(255,255,255,0.15) inset',
        }}
      >
        Göreve Başla
        <ArrowRight size={14} />
      </button>
    </div>
  )
}

/* ── Weekly Goals ─────────────────────────────────────────────────────────── */

function WeeklyGoalsCard() {
  const weeklyTask = useStudentStore((s) => s.weeklyTask) as WeeklyTask | null

  const items = weeklyTask?.tasks ?? []

  if (items.length === 0) {
    return (
      <div
        className="rounded-2xl p-5 animate-pulse"
        style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-default)' }}
      >
        <div className="h-4 rounded bg-(--bg-muted) w-1/3 mb-3" />
        <div className="h-2 rounded bg-(--bg-muted) w-full mb-4" />
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-4 rounded bg-(--bg-muted) w-3/4 mb-3" />
        ))}
      </div>
    )
  }

  const doneCount = items.filter((t) => t.completed).length
  const pct       = Math.round((doneCount / items.length) * 100)

  return (
    <div
      className="rounded-2xl p-5 relative overflow-hidden"
      style={{
        background: 'var(--bg-surface)',
        border: '1px solid var(--border-default)',
        boxShadow: '0 1px 0 rgba(255,255,255,0.04) inset, 0 4px 16px rgba(0,0,0,0.14)',
      }}
    >
      {/* Top accent — teal/emerald */}
      <div
        className="absolute inset-x-0 top-0 h-px pointer-events-none"
        style={{
          background:
            'linear-gradient(90deg, transparent, rgba(16,185,129,0.6), rgba(6,182,212,0.5), transparent)',
        }}
      />

      <div className="flex items-start justify-between mb-4">
        <div>
          <p
            className="text-[10px] font-bold mb-1 uppercase"
            style={{ color: 'var(--text-faint)', letterSpacing: '0.1em' }}
          >
            Haftalık Hedefler
          </p>
          <p
            className="font-black text-lg"
            style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-display)', letterSpacing: '-0.015em' }}
          >
            {doneCount}/{items.length} tamamlandı
          </p>
        </div>
        <div
          className="flex items-center gap-1.5 rounded-xl px-3 py-2"
          style={{
            background: 'rgba(16,185,129,0.1)',
            border: '1px solid rgba(16,185,129,0.22)',
          }}
        >
          <CalendarDays size={12} style={{ color: '#10b981' }} />
          <span className="text-xs font-black" style={{ color: '#10b981' }}>
            +{weeklyTask?.xpReward ?? 100} XP
          </span>
        </div>
      </div>

      <div className="h-2 rounded-full mb-5 overflow-hidden" style={{ background: 'var(--bg-muted)' }}>
        <motion.div
          className="h-full rounded-full"
          style={{ background: 'linear-gradient(90deg, #10b981, #06b6d4)' }}
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.8, delay: 0.4, ease: 'easeOut' }}
        />
      </div>

      <div className="space-y-3.5">
        {items.map((task, i) => {
          const color = taskColor(task)
          const taskPct = task.target > 0 ? Math.round((task.progress / task.target) * 100) : 0
          return (
            <div key={i} className="flex items-start gap-3">
              <div
                className="w-2 h-2 rounded-full shrink-0 mt-1.5"
                style={{
                  background: task.completed ? color : 'var(--border-default)',
                  boxShadow: task.completed ? `0 0 6px ${color}80` : 'none',
                }}
              />
              <div className="flex-1 min-w-0">
                <span
                  className={cn('text-sm block font-medium', task.completed && 'line-through')}
                  style={{ color: task.completed ? 'var(--text-faint)' : 'var(--text-primary)' }}
                >
                  {task.title}
                </span>
                {!task.completed && task.target > 1 && (
                  <div className="flex items-center gap-2 mt-1">
                    <div className="flex-1 h-1 rounded-full overflow-hidden" style={{ background: 'var(--bg-muted)' }}>
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{ width: `${taskPct}%`, background: color }}
                      />
                    </div>
                    <span className="text-[10px] shrink-0 font-medium" style={{ color: 'var(--text-faint)' }}>
                      {task.progress}/{task.target}
                    </span>
                  </div>
                )}
              </div>
              <span
                className="text-[11px] font-black shrink-0 px-2 py-0.5 rounded-full"
                style={{
                  background: task.completed ? 'var(--bg-muted)' : `${color}18`,
                  color: task.completed ? 'var(--text-faint)' : color,
                }}
              >
                +{task.xpReward}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

/* ── Subject Grid ─────────────────────────────────────────────────────────── */

function SubjectGrid() {
  const navigate = useNavigate()
  const profile  = useStudentStore((s) => s.profile)
  const stats    = useStudentStore((s) => s.stats)

  const subjects = LGS_SUBJECTS.filter((code) => {
    if (profile?.grade === 7 && code === 'tarih') return false
    return true
  })

  return (
    <div>
      <div className="flex items-center justify-between mb-3.5">
        <p
          className="text-[10px] font-bold uppercase"
          style={{ color: 'var(--text-faint)', letterSpacing: '0.1em' }}
        >
          Dersler
        </p>
        <button
          onClick={() => navigate('/subjects')}
          className="flex items-center gap-0.5 text-xs font-bold transition-opacity hover:opacity-70"
          style={{ color: 'var(--color-primary-400)' }}
        >
          Tümü
          <ChevronRight size={12} />
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3 gap-3">
        {subjects.map((code) => {
          const subject = SUBJECTS[code]
          const { accuracyPct: pct, totalQuestions } = selectSubjectAccuracy(stats, code)

          return (
            <button
              key={code}
              onClick={() => navigate(`/curriculum/${code}`)}
              className="group rounded-2xl p-4 text-left transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98] relative overflow-hidden"
              style={{
                background: 'var(--bg-surface)',
                border: `1px solid ${subject.color}28`,
                boxShadow: 'var(--shadow-card)',
              }}
            >
              {/* Subject-colored top accent */}
              <div
                className="absolute inset-x-0 top-0 h-px pointer-events-none"
                style={{
                  background: `linear-gradient(90deg, transparent, ${subject.color}70, transparent)`,
                }}
              />
              {/* Hover glow */}
              <div
                className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"
                style={{ background: `radial-gradient(circle at 30% 30%, ${subject.color}20 0%, transparent 60%)` }}
              />

              <div className="relative">
                {/* Icon container */}
                <div
                  className="w-11 h-11 rounded-2xl flex items-center justify-center mb-3"
                  style={{
                    background: `${subject.color}14`,
                    border: `1px solid ${subject.color}26`,
                  }}
                >
                  <SubjectIcon code={code} size={22} />
                </div>
                <p
                  className="font-black text-[13px] leading-tight mb-0.5"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {subject.shortName}
                </p>
                <p className="text-[10px] mb-2.5" style={{ color: 'var(--text-faint)' }}>
                  {totalQuestions > 0 ? `Doğruluk · ${totalQuestions} soru` : 'Henüz soru yok'}
                </p>
                <div className="flex items-center gap-2">
                  <div className="flex-1 h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--bg-muted)' }}>
                    <motion.div
                      className="h-full rounded-full"
                      style={{ backgroundColor: subject.color }}
                      initial={{ width: 0 }}
                      animate={{ width: `${pct}%` }}
                      transition={{ duration: 0.8, delay: 0.1, ease: 'easeOut' }}
                    />
                  </div>
                  <span className="text-[10px] font-black shrink-0 tabular-nums" style={{ color: subject.color }}>
                    %{pct}
                  </span>
                </div>
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}

/* ── Today Focus ("Bugün ne yapmalıyım?") ──────────────────────────────────── */

function TodayFocusCard() {
  const navigate = useNavigate()
  const todayTask = useStudentStore((s) => s.todayTask)
  const stats = useStudentStore((s) => s.stats)
  const nextTask = todayTask?.tasks.find((t) => !t.completed)
  const { title: levelTitle } = selectLevelSummary(stats)

  const ctaTitle = nextTask ? nextTask.title : 'Günün tüm görevleri tamam!'
  const ctaSub = nextTask
    ? `Hedef: ${nextTask.progress}/${nextTask.target} · +${nextTask.xpReward} XP`
    : `${levelTitle} · Şimdi tam bir LGS denemesi veya konu tekrarı zamanı.`
  const ctaRoute = nextTask
    ? nextTask.topicId
      ? `/quiz/topic?topicId=${nextTask.topicId}`
      : nextTask.type === 'topic_review'
      ? '/subjects'
      : '/quiz/adaptive'
    : '/lgs-arena'

  return (
    <div
      className="rounded-2xl p-5 relative overflow-hidden border border-[var(--color-primary-500)]/30"
      style={{
        background: 'linear-gradient(135deg, rgba(99,102,241,0.14) 0%, rgba(139,92,246,0.08) 100%)',
        boxShadow: 'var(--shadow-card)',
      }}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="min-w-0">
          <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-[var(--color-primary-400)] mb-1.5">
            <Zap size={12} /> Bugün ne yapmalıyım?
          </span>
          <h2
            className="text-lg sm:text-xl font-black text-[var(--text-primary)] leading-snug"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {ctaTitle}
          </h2>
          <p className="text-xs text-[var(--text-muted)] mt-1 tabular-nums">{ctaSub}</p>
        </div>
        <button
          onClick={() => navigate(ctaRoute)}
          className="shrink-0 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-b from-[var(--color-primary-500)] to-[var(--color-primary-600)] text-white text-sm font-bold shadow-[0_4px_14px_rgba(99,102,241,0.35)] hover:brightness-105 active:scale-[0.98] transition-all"
        >
          {nextTask ? 'Hemen Başla' : 'LGS Arena’ya Git'}
          <ArrowRight size={15} />
        </button>
      </div>
    </div>
  )
}

/* ── Main Page ───────────────────────────────────────────────────────────── */

export default function HomePage() {
  const profile = useStudentStore((s) => s.profile)
  const is8th   = profile?.grade === 8

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.2 }}
      className="space-y-6 pb-24 lg:pb-8 max-w-[1200px] mx-auto w-full"
    >
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      >
        <GreetingHero examDate={is8th ? appConfig.defaultLgsExamDate : undefined} />
      </motion.div>

      <CoachCard fallback={<TodayFocusCard />} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-6">
          <DailyMissionCard />
          <SubjectGrid />
        </div>
        <div className="lg:col-span-5 space-y-6">
          <LevelCard />
          <QuickActions />
          <SurprizeCard />
          <WeeklyGoalsCard />
        </div>
      </div>
    </motion.div>
  )
}
