import { useEffect, useState, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Upload, Database, RefreshCw, CheckCircle2, XCircle,
  FileText, Users, BarChart3, Settings2, Trash2,
  BookOpen, Brain, Target, Trophy, AlertTriangle,
  ChevronDown, ChevronUp, Download, Plus, Image, X,
  ShieldCheck, ShieldX, Key,
  Lock, LogOut, Eye, EyeOff, TrendingUp, Zap, Heart,
  ChevronRight,
  Mail,
  Send,
  Archive,
  UserPlus,
  UserCog,
} from 'lucide-react'
import { licenseEngine } from '@engines/license/LicenseEngine'
import type { LicenseStatus } from '@engines/license/LicenseEngine'
import type { StudentProfile } from '@core/types'
import { Card } from '@components/ui/Card'
import { supabase as _supabase } from '@storage/supabase/client'
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const sb = _supabase as any
import { questionRepository } from '@storage/supabase/SupabaseQuestionRepository'
import { getSetting, setSetting } from '@storage/supabase'
import type { Question, Subject, Unit, Topic } from '@core/types'
import { cn } from '@utils/cn'
import { QUARANTINE_SUMMARY } from '@engines/question/QuestionQuality'
import {
  getQuestionReports,
  fetchQuestionReports,
  updateQuestionReportStatus,
  deleteQuestionReport,
  REPORT_REASON_LABELS,
  type QuestionReport,
} from '@engines/question/QuestionReportService'
import { getRehearsalWindowState } from '@engines/exam/WeeklyRehearsalService'
import {
  fetchSupportInbox,
  sendAdminEmailReply,
  updateSupportMessageStatus,
  deleteSupportMessage,
  type SupportMessage,
} from '@engines/support/SupportMailService'
import { QuarantineRescuePanel } from './components/QuarantineRescuePanel'
import { AdminAnalyticsPanel } from './components/AdminAnalyticsPanel'
import { BulkLicensePanel } from './components/BulkLicensePanel'
import { SingleLicensePanel } from './components/SingleLicensePanel'
import { PaymentReceiptsPanel } from './components/PaymentReceiptsPanel'
import {
  fetchBankAccountInfo,
  saveBankAccountInfo,
} from '@engines/license/PaymentReceiptService'
import { BroadcastNotificationPanel } from './components/BroadcastNotificationPanel'
import {
  fetchAdminAuditLog,
  logAdminAction,
  type AdminAuditEntry,
} from './AdminAuditService'

type Tab = 'overview' | 'students' | 'content' | 'rehearsal' | 'reports' | 'inbox' | 'license' | 'system' | 'settings'

interface AdminAccount {
  id: string
  name: string
  email: string
  passwordHash: string
  role: 'full_admin'
  createdAt: string
}

// ── Auth yardımcıları ──────────────────────────────────────────────────────────

const SESSION_KEY = 'sk_admin_session'
const DEFAULT_PASSWORD = 'admin1234'

async function hashStr(s: string): Promise<string> {
  const data = new TextEncoder().encode(s)
  const buf = await crypto.subtle.digest('SHA-256', data)
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('')
}

async function checkPassword(input: string): Promise<boolean> {
  const storedHash = await getSetting<string | null>('adminPasswordHash', null)
  const inputHash = await hashStr(input)
  if (storedHash ? inputHash === storedHash : inputHash === (await hashStr(DEFAULT_PASSWORD))) {
    return true
  }
  const admins = await getSetting<AdminAccount[]>('adminUsers', [])
  return Array.isArray(admins) && admins.some((a) => a.passwordHash === inputHash)
}

// ── Tip tanımları ──────────────────────────────────────────────────────────────

interface PlatformStats {
  questions: number; subjects: number; units: number; topics: number
  students: number; quizSessions: number; examResults: number
  mistakeRecords: number; favoriteQuestions: number; xpLogEntries: number
}

interface StudentRow {
  id: string; name: string; grade: number; xp: number
  level: number; streak: number; createdAt: string; quizCount: number
  email?: string; lastActiveAt?: string; totalCorrect?: number; totalWrong?: number
}

interface StudentDetail {
  recentSessions: Array<{ id: string; subject_code?: string; correct?: number; total?: number; created_at: string; score?: number; mode?: string }>
  achievementCount: number
  mistakeCount: number
  favoriteCount: number
  subjectStats: Record<string, { sessions: number; correct: number; total: number }>
  xpHistory: Array<{ amount: number; source?: string; description?: string; created_at: string }>
  totalQuestionsAnswered: number
  totalCorrect: number
  overallAccuracy: number
}

interface ImportResult { success: boolean; message: string }

// ── Navigasyon tanımı ──────────────────────────────────────────────────────────

const NAV_TABS: { id: Tab; label: string; icon: typeof BarChart3; desc: string; color: string; bg: string }[] = [
  { id: 'overview',  label: 'Genel Bakış',  icon: BarChart3,     desc: 'Platform özeti',       color: '#818cf8', bg: 'rgba(129,140,248,0.14)' },
  { id: 'students',  label: 'Öğrenciler',   icon: Users,         desc: 'Kullanıcı yönetimi',   color: '#38bdf8', bg: 'rgba(56,189,248,0.14)'  },
  { id: 'content',   label: 'İçerik',       icon: BookOpen,      desc: 'Soru ve müfredat',     color: '#34d399', bg: 'rgba(52,211,153,0.14)'  },
  { id: 'rehearsal', label: 'Canlı Prova',  icon: Trophy,        desc: 'Pazar 09:30 sıralama', color: '#f43f5e', bg: 'rgba(244,63,94,0.14)'   },
  { id: 'reports',   label: 'Soru Bildir',  icon: AlertTriangle, desc: 'Bildirim & karantina', color: '#fb923c', bg: 'rgba(251,146,60,0.14)'  },
  { id: 'inbox',     label: 'Gelen Kutusu', icon: Mail,          desc: 'Destek & e-posta',     color: '#22d3ee', bg: 'rgba(34,211,238,0.14)'  },
  { id: 'license',   label: 'Lisans',       icon: ShieldCheck,   desc: 'Lisans yönetimi',      color: '#c084fc', bg: 'rgba(192,132,252,0.14)' },
  { id: 'system',    label: 'Sistem',       icon: Settings2,     desc: 'Altyapı ayarları',     color: '#94a3b8', bg: 'rgba(148,163,184,0.14)' },
  { id: 'settings',  label: 'Ayarlar',      icon: UserCog,       desc: 'Admin & panel ayarları', color: '#a78bfa', bg: 'rgba(167,139,250,0.14)' },
]

// ══════════════════════════════════════════════════════════════════════════════
// AUTH GATE
// ══════════════════════════════════════════════════════════════════════════════

function AdminLoginScreen({ onAuth }: { onAuth: () => void }) {
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => { setTimeout(() => inputRef.current?.focus(), 200) }, [])

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault()
    if (!password || loading) return
    setLoading(true); setError('')
    const ok = await checkPassword(password)
    if (ok) {
      try { sessionStorage.setItem(SESSION_KEY, '1') } catch { /* private mode */ }
      onAuth()
    } else {
      setError('Şifre hatalı')
      setPassword('')
      setLoading(false)
      inputRef.current?.focus()
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-6"
      style={{ background: 'linear-gradient(135deg,#0f172a 0%,#1e293b 60%,#0f2040 100%)' }}>
      <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: 'spring', damping: 20 }}
        className="w-full max-w-sm">

        {/* Logo */}
        <div className="text-center mb-8">
          <div className="w-16 h-16 rounded-2xl mx-auto mb-4 flex items-center justify-center"
            style={{ background: 'linear-gradient(135deg,#6366f1,#818cf8)', boxShadow: '0 0 40px rgba(99,102,241,.4)' }}>
            <Lock size={28} className="text-white" />
          </div>
          <h1 className="text-2xl font-black text-white">Admin Paneli</h1>
          <p className="text-slate-400 text-sm mt-1">LGS Rota Yönetim Merkezi</p>
        </div>

        {/* Login card */}
        <div className="rounded-2xl border border-slate-700/60 bg-slate-800/80 backdrop-blur-xl p-6 shadow-2xl">
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-400 mb-2 uppercase tracking-widest">
                Admin Şifresi
              </label>
              <div className="relative">
                <Lock size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                <input
                  ref={inputRef}
                  type={show ? 'text' : 'password'}
                  value={password}
                  onChange={e => { setPassword(e.target.value); setError('') }}
                  placeholder="••••••••"
                  className={cn(
                    'w-full pl-10 pr-10 py-3 rounded-xl text-sm font-mono transition-all outline-none',
                    'bg-slate-900/60 border text-white placeholder-slate-600',
                    error
                      ? 'border-red-500/60 focus:border-red-500'
                      : 'border-slate-700 focus:border-indigo-500'
                  )}
                />
                <button type="button" onClick={() => setShow(s => !s)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition-colors">
                  {show ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
              <AnimatePresence>
                {error && (
                  <motion.p initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="text-xs text-red-400 font-semibold mt-1.5 flex items-center gap-1">
                    <XCircle size={11} /> {error}
                  </motion.p>
                )}
              </AnimatePresence>
            </div>

            <button type="submit" disabled={!password || loading}
              className="w-full py-3 rounded-xl font-bold text-sm text-white transition-all disabled:opacity-40 flex items-center justify-center gap-2"
              style={{ background: 'linear-gradient(135deg,#6366f1,#818cf8)' }}>
              {loading ? <RefreshCw size={15} className="animate-spin" /> : <ChevronRight size={15} />}
              {loading ? 'Doğrulanıyor…' : 'Giriş Yap'}
            </button>
          </form>

          <p className="text-center text-[11px] text-slate-600 mt-4">
            Varsayılan şifre: <code className="text-slate-500 font-mono">admin1234</code>
          </p>
        </div>
      </motion.div>
    </div>
  )
}

// ══════════════════════════════════════════════════════════════════════════════
// ANA ADMIN PANELİ
// ══════════════════════════════════════════════════════════════════════════════

/* ── Premium Admin Sidebar bileşeni ─────────────────────────────────────── */
function AdminSidebar({
  tab, onTabChange, onLogout, onClose,
}: {
  tab: Tab
  onTabChange: (t: Tab) => void
  onLogout: () => void
  onClose?: () => void
}) {
  return (
    <aside
      className="w-64 xl:w-72 2xl:w-80 flex flex-col h-full shrink-0"
      style={{
        background: 'linear-gradient(180deg,#080e1f 0%,#0d1630 50%,#0a1220 100%)',
        borderRight: '1px solid rgba(99,102,241,0.12)',
      }}
    >
      {/* Top aurora */}
      <div className="absolute top-0 left-0 w-64 xl:w-72 h-40 pointer-events-none"
        style={{ background: 'radial-gradient(ellipse 160% 60% at 50% 0%, rgba(99,102,241,0.10) 0%, transparent 70%)' }} />

      {/* ── Brand ─────────────────────────────────── */}
      <div className="relative flex items-center gap-3 px-5 xl:px-6 pt-5 xl:pt-6 pb-4"
        style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
        <div className="relative shrink-0">
          <div className="absolute inset-0 rounded-xl blur-md opacity-50"
            style={{ background: 'linear-gradient(135deg,#1e3a8a,#f59e0b)' }} />
          <img src="/app-icon.png" alt="LGS Rota"
            className="relative w-10 h-10 xl:w-11 xl:h-11 rounded-xl object-cover" draggable={false} />
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-black text-[15px] xl:text-[16px] leading-none"
            style={{ background: 'linear-gradient(90deg,#a5b4fc,#e879f9)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
            LGS Rota
          </p>
          <p className="text-[10px] text-slate-500 mt-0.5 font-semibold tracking-wider uppercase">Admin Paneli</p>
        </div>
        {/* Close button — mobile only */}
        {onClose && (
          <button onClick={onClose}
            className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-700/50 hover:text-white transition-all shrink-0">
            <X size={14} />
          </button>
        )}
      </div>

      {/* ── Live badge ─────────────────────────────── */}
      <div className="px-5 xl:px-6 py-3" style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-[10px] font-black text-emerald-400 uppercase tracking-widest">Canlı Bağlantı</span>
          </div>
          <span className="text-[9px] font-mono text-slate-600 truncate max-w-[80px]">
            {import.meta.env.VITE_SUPABASE_URL?.slice(8, 22)}…
          </span>
        </div>
      </div>

      {/* ── Nav ────────────────────────────────────── */}
      <nav className="relative flex-1 px-3 xl:px-4 py-3 space-y-0.5 overflow-y-auto">
        {/* Section label */}
        <div className="flex items-center gap-2 px-2 pb-2 pt-1">
          <div className="h-px flex-1" style={{ background: 'rgba(255,255,255,0.06)' }} />
          <span className="text-[9px] font-black uppercase tracking-[0.2em] text-slate-600">Modüller</span>
          <div className="h-px flex-1" style={{ background: 'rgba(255,255,255,0.06)' }} />
        </div>

        {NAV_TABS.map(({ id, label, icon: Icon, desc, color, bg }) => {
          const active = tab === id
          return (
            <button key={id} onClick={() => onTabChange(id)}
              className="relative w-full flex items-center gap-3 px-2 py-2 xl:py-2.5 rounded-xl text-left group transition-all duration-200 outline-none">

              {/* Animated active bg */}
              {active && (
                <motion.div layoutId="admin-sidebar-active"
                  className="absolute inset-0 rounded-xl"
                  style={{ background: bg }}
                  transition={{ type: 'spring', bounce: 0.12, duration: 0.3 }} />
              )}
              {/* Active left bar */}
              {active && (
                <div className="absolute left-0 top-[18%] bottom-[18%] w-[3px] rounded-r-full" style={{ background: color }} />
              )}

              {/* Icon box */}
              <div className="relative z-10 w-8 h-8 xl:w-9 xl:h-9 rounded-lg flex items-center justify-center shrink-0 transition-all duration-200"
                style={{ background: active ? color : `color-mix(in srgb, ${color} 12%, transparent)` }}>
                <Icon size={15} strokeWidth={active ? 2.5 : 2}
                  style={{ color: active ? '#fff' : color, opacity: active ? 1 : 0.75 }} />
              </div>

              {/* Labels */}
              <div className="relative z-10 flex-1 min-w-0">
                <p className={cn('text-sm xl:text-[15px] font-semibold leading-none',
                  active ? 'font-bold' : 'text-slate-400 group-hover:text-slate-200')}
                  style={active ? { color } : {}}>
                  {label}
                </p>
                <p className={cn('text-[10px] leading-snug mt-1',
                  active ? 'text-slate-400' : 'text-slate-600 group-hover:text-slate-500')}>
                  {desc}
                </p>
              </div>

              {/* Active dot */}
              {active && (
                <div className="relative z-10 w-1.5 h-1.5 rounded-full shrink-0"
                  style={{ background: color, boxShadow: `0 0 6px ${color}` }} />
              )}
            </button>
          )
        })}
      </nav>

      {/* ── Logout ─────────────────────────────────── */}
      <div className="px-3 xl:px-4 py-3 xl:py-4" style={{ borderTop: '1px solid rgba(255,255,255,0.05)' }}>
        <button onClick={onLogout}
          className="w-full flex items-center gap-3 px-3 py-2.5 xl:py-3 rounded-xl text-slate-500 hover:text-red-400 transition-all duration-200 text-sm xl:text-[15px] font-semibold group"
          onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.background = 'rgba(239,68,68,0.08)' }}
          onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.background = '' }}>
          <div className="w-7 h-7 xl:w-8 xl:h-8 rounded-lg flex items-center justify-center shrink-0 transition-all"
            style={{ background: 'rgba(148,163,184,0.10)' }}>
            <LogOut size={13} />
          </div>
          <span>Çıkış Yap</span>
        </button>
      </div>
    </aside>
  )
}

/* ── Ana Admin Paneli ────────────────────────────────────────────────────── */
export default function AdminPage() {
  const [authed, setAuthed] = useState<boolean>(() => {
    try { return sessionStorage.getItem(SESSION_KEY) === '1' } catch { return false }
  })
  const [tab, setTab] = useState<Tab>('overview')

  // Admin paneli dark tema zorla — CSS değişkenleri karanlık değerlere geçsin
  useEffect(() => {
    const root = document.documentElement
    const prev = root.getAttribute('data-theme')
    root.setAttribute('data-theme', 'dark')
    return () => {
      if (prev) root.setAttribute('data-theme', prev)
      else root.removeAttribute('data-theme')
    }
  }, [])

  function handleLogout() {
    try { sessionStorage.removeItem(SESSION_KEY) } catch { /* */ }
    setAuthed(false)
  }

  if (!authed) return <AdminLoginScreen onAuth={() => setAuthed(true)} />

  const ActiveTab = NAV_TABS.find(t => t.id === tab)!

  return (
    <div className="flex h-screen overflow-hidden" style={{ background: '#02060f' }}>

      {/* ── Desktop sidebar ─────────────────────────── */}
      <div className="hidden lg:flex relative">
        <AdminSidebar tab={tab} onTabChange={setTab} onLogout={handleLogout} />
      </div>

      {/* ── İçerik Alanı ────────────────────────────── */}
      <main className="flex-1 flex flex-col overflow-hidden min-w-0 relative">

        {/* Ambient aurora — content area */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden z-0">
          <div className="absolute -top-32 -right-32 w-[600px] h-[600px] rounded-full opacity-[0.04]"
            style={{ background: `radial-gradient(circle, ${ActiveTab.color} 0%, transparent 70%)` }} />
        </div>

        {/* Mobile top bar */}
        <header className="lg:hidden relative z-10 shrink-0 h-14 flex items-center gap-3 px-4"
          style={{ borderBottom: '1px solid rgba(255,255,255,0.06)', background: 'rgba(2,6,15,0.85)', backdropFilter: 'blur(16px)' }}>
          <div className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
            style={{ background: ActiveTab.bg }}>
            <ActiveTab.icon size={15} style={{ color: ActiveTab.color }} />
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-black text-sm leading-none" style={{ color: 'rgba(255,255,255,0.90)' }}>{ActiveTab.label}</p>
            <p className="text-[10px] mt-0.5" style={{ color: 'rgba(255,255,255,0.38)' }}>{ActiveTab.desc}</p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-[10px] font-bold text-emerald-400">Canlı</span>
          </div>
        </header>

        {/* Desktop content header */}
        <header className="hidden lg:flex relative z-10 shrink-0 h-16 items-center justify-between px-6 xl:px-8"
          style={{ borderBottom: '1px solid rgba(255,255,255,0.07)', background: 'linear-gradient(90deg, rgba(15,23,42,0.85), rgba(2,6,15,0.80))', backdropFilter: 'blur(20px)' }}>
          <div className="flex items-center gap-3.5">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center shadow-lg"
              style={{ background: ActiveTab.bg, border: `1px solid ${ActiveTab.color}33` }}>
              <ActiveTab.icon size={16} style={{ color: ActiveTab.color }} />
            </div>
            <div>
              <h1 className="font-black text-base leading-none tracking-tight" style={{ color: 'rgba(255,255,255,0.95)' }}>{ActiveTab.label}</h1>
              <p className="text-[11px] mt-1" style={{ color: 'rgba(255,255,255,0.45)' }}>{ActiveTab.desc}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden xl:inline-flex items-center gap-1.5 text-[11px] font-semibold px-3 py-1 rounded-full"
              style={{ background: 'rgba(99,102,241,0.12)', color: '#a5b4fc', border: '1px solid rgba(99,102,241,0.22)' }}>
              TR Saati: {new Date().toLocaleTimeString('tr-TR', { timeZone: 'Europe/Istanbul', hour: '2-digit', minute: '2-digit' })}
            </span>
            <span className="hidden md:block text-[11px] font-mono px-2.5 py-1 rounded-lg"
              style={{ background: 'rgba(255,255,255,0.05)', color: 'rgba(255,255,255,0.35)', border: '1px solid rgba(255,255,255,0.07)' }}>
              {import.meta.env.VITE_SUPABASE_URL?.slice(8, 28)}…
            </span>
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full" style={{ background: 'rgba(16,185,129,0.10)', border: '1px solid rgba(16,185,129,0.20)' }}>
              <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-[11px] font-bold text-emerald-400">Bağlı</span>
            </div>
          </div>
        </header>

        {/* Tab content */}
        <div className="relative z-10 flex-1 overflow-y-auto p-4 md:p-6 xl:p-8 pb-24 lg:pb-8">
          <AnimatePresence mode="wait">
            {tab === 'overview'  && <OverviewTab  key="overview"  />}
            {tab === 'students'  && <StudentsTab  key="students"  />}
            {tab === 'content'   && <ContentTab   key="content"   />}
            {tab === 'rehearsal' && <RehearsalTab key="rehearsal" />}
            {tab === 'reports'   && <ReportsTab   key="reports"   />}
            {tab === 'inbox'     && <InboxTab     key="inbox"     />}
            {tab === 'license'   && <LicenseTab   key="license"   />}
            {tab === 'system'    && <SystemTab    key="system"    />}
            {tab === 'settings'  && <SettingsTab  key="settings"  />}
          </AnimatePresence>
        </div>

        {/* Mobile bottom nav */}
        <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-30 h-[62px] flex items-stretch overflow-x-auto"
          style={{ background: 'rgba(2,6,15,0.96)', backdropFilter: 'blur(24px)', borderTop: '1px solid rgba(255,255,255,0.07)' }}>
          {NAV_TABS.map(({ id, label, icon: Icon, color: tabColor }) => {
            const active = tab === id
            return (
              <button key={id} onClick={() => setTab(id)}
                className="min-w-[64px] flex-1 flex flex-col items-center justify-center gap-0.5 relative transition-all px-1">
                {active && (
                  <div className="absolute top-0 inset-x-[25%] h-[2px] rounded-b-full"
                    style={{ background: tabColor }} />
                )}
                <Icon size={17} strokeWidth={active ? 2.5 : 1.8}
                  style={{ color: active ? tabColor : 'rgba(255,255,255,0.30)' }} />
                <span className="text-[9px] font-bold tracking-wide"
                  style={{ color: active ? tabColor : 'rgba(255,255,255,0.30)' }}>
                  {label}
                </span>
              </button>
            )
          })}
        </nav>
      </main>
    </div>
  )
}

// ══════════════════════════════════════════════════════════════════════════════
// GENEL BAKIŞ
// ══════════════════════════════════════════════════════════════════════════════

function OverviewTab() {
  const [stats, setStats] = useState<PlatformStats | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => { loadStats() }, [])

  async function loadStats() {
    setLoading(true)
    const results = await Promise.all([
      sb.from('questions').select('*',         { count: 'exact', head: true }),
      sb.from('subjects').select('*',          { count: 'exact', head: true }),
      sb.from('units').select('*',             { count: 'exact', head: true }),
      sb.from('topics').select('*',            { count: 'exact', head: true }),
      sb.from('students').select('*',          { count: 'exact', head: true }),
      sb.from('quiz_sessions').select('*',     { count: 'exact', head: true }),
      sb.from('exam_results').select('*',      { count: 'exact', head: true }),
      sb.from('mistake_records').select('*',   { count: 'exact', head: true }),
      sb.from('favorite_questions').select('*',{ count: 'exact', head: true }),
      sb.from('xp_log').select('*',            { count: 'exact', head: true }),
    ])
    setStats({
      questions:         results[0].count ?? 0,
      subjects:          results[1].count ?? 0,
      units:             results[2].count ?? 0,
      topics:            results[3].count ?? 0,
      students:          results[4].count ?? 0,
      quizSessions:      results[5].count ?? 0,
      examResults:       results[6].count ?? 0,
      mistakeRecords:    results[7].count ?? 0,
      favoriteQuestions: results[8].count ?? 0,
      xpLogEntries:      results[9].count ?? 0,
    })
    setLoading(false)
  }

  const sections = [
    {
      title: 'Müfredat', accent: '#6366f1', bg: 'rgba(99,102,241,.08)',
      items: [
        { label: 'Soru',  value: stats?.questions ?? 0, icon: Brain,    sub: 'Soru bankası' },
        { label: 'Ders',  value: stats?.subjects  ?? 0, icon: BookOpen, sub: 'Branş' },
        { label: 'Ünite', value: stats?.units     ?? 0, icon: Target,   sub: 'Ünite' },
        { label: 'Konu',  value: stats?.topics    ?? 0, icon: FileText, sub: 'Konu başlığı' },
      ],
    },
    {
      title: 'Kullanıcı Aktivitesi', accent: '#10b981', bg: 'rgba(16,185,129,.08)',
      items: [
        { label: 'Öğrenci',   value: stats?.students     ?? 0, icon: Users,     sub: 'Aktif profil' },
        { label: 'Quiz',      value: stats?.quizSessions ?? 0, icon: Zap,       sub: 'Oturum' },
        { label: 'Sınav',     value: stats?.examResults  ?? 0, icon: Trophy,    sub: 'Tamamlanan' },
        { label: 'XP Kaydı', value: stats?.xpLogEntries ?? 0, icon: TrendingUp, sub: 'Etkinlik' },
      ],
    },
    {
      title: 'Öğrenci Takibi', accent: '#f59e0b', bg: 'rgba(245,158,11,.08)',
      items: [
        { label: 'Yanlış', value: stats?.mistakeRecords    ?? 0, icon: XCircle, sub: 'Kaydedilen' },
        { label: 'Favori', value: stats?.favoriteQuestions ?? 0, icon: Heart,   sub: 'Beğenilen' },
      ],
    },
  ]

  const adm = {
    text: 'rgba(255,255,255,0.88)',
    muted: 'rgba(255,255,255,0.44)',
    faint: 'rgba(255,255,255,0.22)',
    surface: 'rgba(255,255,255,0.04)',
    border: 'rgba(255,255,255,0.08)',
  }

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-lg font-black" style={{ color: adm.text }}>Platform İstatistikleri</h2>
          <p className="text-sm mt-0.5" style={{ color: adm.muted }}>Anlık veritabanı sayıları</p>
        </div>
        <button onClick={loadStats} disabled={loading}
          className="flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all disabled:opacity-40"
          style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.09)', color: adm.muted }}>
          <RefreshCw size={12} className={loading ? 'animate-spin' : ''} /> Yenile
        </button>
      </div>

      {loading ? (
        <div className="space-y-6">
          {[4, 4, 2].map((cols, gi) => (
            <div key={gi} className={`grid grid-cols-2 gap-3 ${cols === 4 ? 'md:grid-cols-4' : ''}`}>
              {Array.from({ length: cols }).map((_, i) => (
                <div key={i} className="h-28 rounded-2xl animate-pulse" style={{ background: 'rgba(255,255,255,0.04)' }} />
              ))}
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-7">
          {sections.map((sec) => (
            <div key={sec.title}>
              <div className="flex items-center gap-3 mb-3">
                <div className="h-px flex-1 rounded" style={{ background: sec.accent, opacity: 0.15 }} />
                <span className="text-[10px] font-semibold uppercase tracking-[0.18em] px-1" style={{ color: sec.accent }}>
                  {sec.title}
                </span>
                <div className="h-px flex-1 rounded" style={{ background: sec.accent, opacity: 0.15 }} />
              </div>

              <div className={`grid gap-3 ${sec.items.length === 4 ? 'grid-cols-2 md:grid-cols-4' : 'grid-cols-2'}`}>
                {sec.items.map(({ label, value, icon: Icon, sub }) => (
                  <div key={label}
                    className="group rounded-2xl p-4 transition-all duration-200 cursor-default"
                    style={{ background: adm.surface, border: `1px solid ${adm.border}` }}
                    onMouseEnter={e => { (e.currentTarget as HTMLDivElement).style.background = 'rgba(255,255,255,0.07)'; (e.currentTarget as HTMLDivElement).style.borderColor = `${sec.accent}44` }}
                    onMouseLeave={e => { (e.currentTarget as HTMLDivElement).style.background = adm.surface; (e.currentTarget as HTMLDivElement).style.borderColor = adm.border }}>
                    <div className="flex items-start justify-between mb-3">
                      <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                        style={{ background: sec.bg }}>
                        <Icon size={16} style={{ color: sec.accent }} />
                      </div>
                      <span className="text-[10px] font-semibold uppercase tracking-widest mt-0.5" style={{ color: adm.faint }}>{label}</span>
                    </div>
                    <p className="text-3xl font-black tabular-nums leading-none" style={{ color: adm.text }}>
                      {value.toLocaleString('tr-TR')}
                    </p>
                    <p className="text-[10px] mt-1.5" style={{ color: adm.faint }}>{sub}</p>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      <AdminAnalyticsPanel />
    </motion.div>
  )
}

// ══════════════════════════════════════════════════════════════════════════════
// ÖĞRENCİLER
// ══════════════════════════════════════════════════════════════════════════════

/* ── Öğrenci Detay Paneli ────────────────────────────────────────────────── */
const AVATAR_COLORS_ADMIN = ['#6366f1','#10b981','#f59e0b','#ef4444','#8b5cf6','#0ea5e9','#ec4899','#14b8a6']

function StudentDetailSheet({
  student, colorIdx, onClose, onDeleted, onReset,
}: {
  student: StudentRow
  colorIdx: number
  onClose: () => void
  onDeleted: () => void
  onReset: () => void
}) {
  const [detail, setDetail]         = useState<StudentDetail | null>(null)
  const [detailLoading, setDL]      = useState(true)
  const [deleteConfirm, setDC]      = useState(false)
  const [deleting, setDeleting]     = useState(false)
  const [resetting, setResetting]   = useState(false)
  const [resetConfirm, setRC]       = useState(false)
  const [actionMsg, setActionMsg]   = useState<{ ok: boolean; text: string } | null>(null)

  const color = AVATAR_COLORS_ADMIN[colorIdx % AVATAR_COLORS_ADMIN.length]

  useEffect(() => {
    loadDetail()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [student.id])

  async function loadDetail() {
    setDL(true)
    const [allSessions, achievements, mistakes, favorites, xpLog, statsRows] = await Promise.all([
      sb.from('quiz_sessions').select('id,subject_code,score,created_at,mode,answers')
        .eq('student_id', student.id).order('created_at', { ascending: false }),
      sb.from('student_achievements').select('*', { count: 'exact', head: true }).eq('student_id', student.id),
      sb.from('mistake_records').select('*', { count: 'exact', head: true }).eq('student_id', student.id),
      sb.from('favorite_questions').select('*', { count: 'exact', head: true }).eq('student_id', student.id),
      sb.from('xp_log').select('amount,source,description,created_at')
        .eq('student_id', student.id).order('created_at', { ascending: false }).limit(12),
      sb.from('student_stats').select('questions_answered,correct,wrong')
        .eq('student_id', student.id),
    ])

    const sessions: Record<string, unknown>[] = allSessions.data ?? []

    // Ders bazlı performans hesapla
    const subjectStats: Record<string, { sessions: number; correct: number; total: number }> = {}
    for (const s of sessions) {
      const code = (s.subject_code as string) || 'karma'
      if (!subjectStats[code]) subjectStats[code] = { sessions: 0, correct: 0, total: 0 }
      subjectStats[code].sessions++
      // answers dizisinden doğru/yanlış say
      const answers = s.answers as Array<Record<string, unknown>> | null
      if (Array.isArray(answers)) {
        for (const a of answers) {
          subjectStats[code].total++
          if (a.isCorrect === true || a.correct === true) subjectStats[code].correct++
        }
      }
    }

    // Genel istatistikler
    const statData: Record<string, number>[] = statsRows.data ?? []
    const totalQuestionsAnswered = statData.reduce((s: number, r) => s + ((r.questions_answered as number) ?? 0), 0)
    const totalCorrect = statData.reduce((s: number, r) => s + ((r.correct as number) ?? 0), 0)
    const overallAccuracy = totalQuestionsAnswered > 0 ? Math.round((totalCorrect / totalQuestionsAnswered) * 100) : 0

    setDetail({
      recentSessions: sessions.slice(0, 6) as StudentDetail['recentSessions'],
      achievementCount: achievements.count ?? 0,
      mistakeCount: mistakes.count ?? 0,
      favoriteCount: favorites.count ?? 0,
      subjectStats,
      xpHistory: xpLog.data ?? [],
      totalQuestionsAnswered,
      totalCorrect,
      overallAccuracy,
    })
    setDL(false)
  }

  async function handleDelete() {
    if (!deleteConfirm) { setDC(true); return }
    setDeleting(true)
    try {
      const tables = ['quiz_sessions','exam_results','mistake_records',
                      'favorite_questions','xp_log','student_achievements',
                      'topic_mastery','licenses']
      for (const t of tables) {
        try { await sb.from(t).delete().eq('student_id', student.id) } catch { /* devam et */ }
      }
      const { error } = await sb.from('students').delete().eq('id', student.id)
      if (error) throw new Error(error.message)
      onDeleted()
      onClose()
    } catch (err) {
      setActionMsg({ ok: false, text: `Hata: ${err instanceof Error ? err.message : 'Bilinmeyen'}` })
      setDeleting(false)
      setDC(false)
    }
  }

  async function handleResetXP() {
    if (!resetConfirm) { setRC(true); return }
    setResetting(true)
    try {
      const { error } = await sb.from('students').update({ xp: 0, level: 1, streak: 0 }).eq('id', student.id)
      if (error) throw new Error(error.message)
      try { await sb.from('xp_log').delete().eq('student_id', student.id) } catch { /* */ }
      setActionMsg({ ok: true, text: 'XP, seviye ve seri sıfırlandı ✓' })
      onReset()
    } catch (err) {
      setActionMsg({ ok: false, text: `Hata: ${err instanceof Error ? err.message : 'Bilinmeyen'}` })
    }
    setResetting(false)
    setRC(false)
  }

  const statBoxes = [
    { label: 'Toplam XP',  value: student.xp.toLocaleString('tr-TR'),                         color: '#818cf8' },
    { label: 'Seviye',     value: `Lv. ${student.level}`,                                      color: '#a78bfa' },
    { label: 'Günlük Seri',value: `${student.streak} gün`,                                     color: '#fb923c' },
    { label: 'Quiz',       value: student.quizCount,                                           color: '#34d399' },
    { label: 'Başarım',    value: detail ? detail.achievementCount : '…',                      color: '#fbbf24' },
    { label: 'Yanlış',     value: detail ? detail.mistakeCount : '…',                          color: '#f87171' },
    { label: 'Favori',     value: detail ? detail.favoriteCount : '…',                         color: '#fb7185' },
    { label: 'Doğruluk',   value: detail ? `%${detail.overallAccuracy}` : '…',                 color: '#2dd4bf' },
  ]

  const SUBJECT_LABELS: Record<string, string> = {
    mat: 'Matematik', tur: 'Türkçe', fen: 'Fen Bilimleri', ing: 'İngilizce',
    tra: 'T.C. İnkılap', din: 'Din Kültürü', karma: 'Karma',
    math: 'Matematik', turkish: 'Türkçe', science: 'Fen Bilimleri', english: 'İngilizce',
  }

  const adm = {
    text: 'rgba(255,255,255,0.88)',
    muted: 'rgba(255,255,255,0.44)',
    faint: 'rgba(255,255,255,0.22)',
    surface: 'rgba(255,255,255,0.05)',
    border: 'rgba(255,255,255,0.09)',
    rowBg: 'rgba(255,255,255,0.04)',
  }

  return (
    <motion.div
      className="fixed inset-0 z-40 flex justify-end"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18 }}
    >
      {/* Backdrop */}
      <div className="absolute inset-0 backdrop-blur-[3px]"
        style={{ background: 'rgba(2,6,15,0.65)' }}
        onClick={onClose} />

      {/* Sheet */}
      <motion.div
        className="relative flex flex-col w-full max-w-md h-full overflow-hidden"
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={{ type: 'spring', bounce: 0.06, duration: 0.36 }}
        style={{ background: 'linear-gradient(160deg,#0d1630 0%,#080e1f 100%)', borderLeft: '1px solid rgba(99,102,241,0.15)' }}
      >
        {/* Color glow behind avatar */}
        <div className="absolute top-0 left-0 w-48 h-48 pointer-events-none rounded-full opacity-20 -translate-x-8 -translate-y-8"
          style={{ background: `radial-gradient(circle, ${color}, transparent 70%)` }} />

        {/* Header */}
        <div className="relative shrink-0 px-6 pt-6 pb-5"
          style={{ borderBottom: '1px solid rgba(255,255,255,0.07)' }}>
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-center gap-4">
              <div className="relative w-14 h-14 rounded-2xl flex items-center justify-center text-white text-2xl font-black shrink-0"
                style={{ background: color, boxShadow: `0 8px 32px ${color}55` }}>
                {(student.name ?? '?').charAt(0).toUpperCase()}
              </div>
              <div>
                <h2 className="font-black text-lg leading-none" style={{ color: adm.text }}>{student.name}</h2>
                <p className="text-xs mt-1 font-semibold" style={{ color: adm.muted }}>{student.grade}. Sınıf</p>
                {student.email && (
                  <p className="text-xs font-mono mt-0.5" style={{ color: '#818cf8' }}>{student.email}</p>
                )}
              </div>
            </div>
            <button onClick={onClose}
              className="w-8 h-8 rounded-xl flex items-center justify-center transition-all shrink-0"
              style={{ background: 'rgba(255,255,255,0.07)', color: adm.muted }}
              onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.12)')}
              onMouseLeave={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.07)')}>
              <X size={15} />
            </button>
          </div>

          {/* UUID */}
          <div className="flex items-center gap-2 rounded-xl px-3 py-2"
            style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)' }}>
            <span className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: adm.faint }}>ID</span>
            <span className="text-[11px] font-mono flex-1 truncate" style={{ color: adm.muted }}>{student.id}</span>
          </div>
        </div>

        {/* Scrollable content */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">

          {/* Stat grid */}
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] mb-3" style={{ color: adm.faint }}>İstatistikler</p>
            <div className="grid grid-cols-4 gap-2">
              {statBoxes.map(({ label, value, color: c }) => (
                <div key={label} className="rounded-xl p-2.5 text-center"
                  style={{ background: adm.rowBg, border: `1px solid ${adm.border}` }}>
                  <p className="text-base font-black leading-none" style={{ color: c }}>{value}</p>
                  <p className="text-[9px] font-semibold mt-1 leading-none" style={{ color: adm.faint }}>{label}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Tarihler */}
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] mb-3" style={{ color: adm.faint }}>Zaman</p>
            <div className="space-y-2">
              <div className="flex items-center justify-between rounded-xl px-3 py-2.5"
                style={{ background: adm.rowBg, border: `1px solid ${adm.border}` }}>
                <span className="text-xs font-semibold" style={{ color: adm.muted }}>Kayıt tarihi</span>
                <span className="text-xs font-bold tabular-nums" style={{ color: adm.text }}>
                  {new Date(student.createdAt).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })}
                </span>
              </div>
              {student.lastActiveAt && (
                <div className="flex items-center justify-between rounded-xl px-3 py-2.5"
                  style={{ background: adm.rowBg, border: `1px solid ${adm.border}` }}>
                  <span className="text-xs font-semibold" style={{ color: adm.muted }}>Son aktif</span>
                  <span className="text-xs font-bold tabular-nums" style={{ color: adm.text }}>
                    {new Date(student.lastActiveAt).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Ders Performansı */}
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] mb-3" style={{ color: adm.faint }}>Ders Bazlı Performans</p>
            {detailLoading ? (
              <div className="space-y-2">
                {[1,2,3].map(i => <div key={i} className="h-12 rounded-xl animate-pulse" style={{ background: adm.rowBg }} />)}
              </div>
            ) : detail && Object.keys(detail.subjectStats).length > 0 ? (
              <div className="space-y-2.5">
                {Object.entries(detail.subjectStats)
                  .sort((a, b) => b[1].sessions - a[1].sessions)
                  .map(([code, stat]) => {
                    const pct = stat.total > 0 ? Math.round((stat.correct / stat.total) * 100) : null
                    const barColor = pct === null ? '#64748b' : pct >= 70 ? '#10b981' : pct >= 50 ? '#f59e0b' : '#ef4444'
                    const label = SUBJECT_LABELS[code] ?? code
                    return (
                      <div key={code} className="rounded-xl px-3 py-2.5"
                        style={{ background: adm.rowBg, border: `1px solid ${adm.border}` }}>
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="text-xs font-semibold" style={{ color: adm.text }}>{label}</span>
                          <div className="flex items-center gap-2">
                            <span className="text-[10px]" style={{ color: adm.faint }}>{stat.sessions} oturum</span>
                            {pct !== null && (
                              <span className="text-xs font-bold tabular-nums" style={{ color: barColor }}>%{pct}</span>
                            )}
                          </div>
                        </div>
                        {pct !== null && (
                          <div className="h-1 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.08)' }}>
                            <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, background: barColor }} />
                          </div>
                        )}
                      </div>
                    )
                  })}
              </div>
            ) : (
              <p className="text-xs text-center py-4" style={{ color: adm.faint }}>Henüz ders verisi yok</p>
            )}
          </div>

          {/* Son quiz oturumları */}
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] mb-3" style={{ color: adm.faint }}>Son Quiz Oturumları</p>
            {detailLoading ? (
              <div className="space-y-2">
                {[1,2,3].map(i => <div key={i} className="h-12 rounded-xl animate-pulse" style={{ background: adm.rowBg }} />)}
              </div>
            ) : detail && detail.recentSessions.length > 0 ? (
              <div className="space-y-1.5">
                {detail.recentSessions.map((s, i) => {
                  const score = (s.score as number | undefined)
                  const pct = typeof score === 'number' ? Math.round(score) : null
                  return (
                    <div key={i} className="flex items-center gap-3 rounded-xl px-3 py-2.5"
                      style={{ background: adm.rowBg, border: `1px solid ${adm.border}` }}>
                      <div className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
                        style={{ background: 'rgba(99,102,241,0.15)' }}>
                        <BookOpen size={12} style={{ color: '#818cf8' }} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold truncate" style={{ color: adm.text }}>
                          {SUBJECT_LABELS[(s.subject_code as string | undefined) ?? ''] ?? (s.subject_code as string | undefined) ?? 'Karma'}
                        </p>
                        <p className="text-[10px]" style={{ color: adm.faint }}>
                          {new Date(s.created_at).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' })}
                          {s.mode && <span className="ml-1 opacity-60">· {s.mode}</span>}
                        </p>
                      </div>
                      {pct !== null && (
                        <span className="text-xs font-bold shrink-0"
                          style={{ color: pct >= 70 ? '#10b981' : pct >= 50 ? '#f59e0b' : '#ef4444' }}>
                          %{pct}
                        </span>
                      )}
                    </div>
                  )
                })}
              </div>
            ) : (
              <p className="text-xs text-center py-4" style={{ color: adm.faint }}>Henüz quiz oturumu yok</p>
            )}
          </div>

          {/* XP Geçmişi */}
          {detail && detail.xpHistory.length > 0 && (
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] mb-3" style={{ color: adm.faint }}>Son XP Aktivitesi</p>
              <div className="space-y-1.5">
                {detail.xpHistory.map((entry, i) => (
                  <div key={i} className="flex items-center gap-3 rounded-xl px-3 py-2.5"
                    style={{ background: adm.rowBg, border: `1px solid ${adm.border}` }}>
                    <div className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
                      style={{ background: 'rgba(245,158,11,0.15)' }}>
                      <Zap size={12} style={{ color: '#fbbf24' }} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold truncate" style={{ color: adm.text }}>
                        {entry.description ?? entry.source ?? 'XP Kazanıldı'}
                      </p>
                      <p className="text-[10px]" style={{ color: adm.faint }}>
                        {new Date(entry.created_at).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                    <span className="text-xs font-black shrink-0" style={{ color: '#fbbf24' }}>+{entry.amount}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Aksiyon mesajı */}
          <AnimatePresence>
            {actionMsg && (
              <motion.div initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                className="p-3 rounded-xl text-sm font-semibold flex items-center gap-2"
                style={actionMsg.ok
                  ? { background: 'rgba(16,185,129,0.12)', border: '1px solid rgba(16,185,129,0.25)', color: '#34d399' }
                  : { background: 'rgba(239,68,68,0.10)', border: '1px solid rgba(239,68,68,0.22)', color: '#f87171' }}>
                {actionMsg.ok ? <CheckCircle2 size={14} /> : <XCircle size={14} />}
                {actionMsg.text}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Footer actions */}
        <div className="shrink-0 px-6 py-4 space-y-2"
          style={{ borderTop: '1px solid rgba(255,255,255,0.07)', background: 'rgba(0,0,0,0.20)' }}>
          {/* Reset XP */}
          <button onClick={handleResetXP} disabled={resetting}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-bold transition-all"
            style={resetConfirm
              ? { background: '#f97316', color: '#fff' }
              : { background: 'rgba(249,115,22,0.10)', border: '1px solid rgba(249,115,22,0.22)', color: '#fb923c' }}>
            {resetting ? <RefreshCw size={13} className="animate-spin" /> : <TrendingUp size={13} />}
            {resetting ? 'Sıfırlanıyor…' : resetConfirm ? '⚠ Onayla — XP/Seri Sıfırlansın' : 'XP & Seriyi Sıfırla'}
          </button>
          {resetConfirm && !resetting && (
            <button onClick={() => setRC(false)} className="w-full text-xs py-1 transition-colors"
              style={{ color: adm.faint }}>İptal</button>
          )}

          {/* Delete */}
          <button onClick={handleDelete} disabled={deleting}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-bold transition-all"
            style={deleteConfirm
              ? { background: '#dc2626', color: '#fff' }
              : { background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.20)', color: '#f87171' }}>
            {deleting ? <RefreshCw size={13} className="animate-spin" /> : <Trash2 size={13} />}
            {deleting ? 'Siliniyor…' : deleteConfirm ? '⚠ Onayla — Tüm Veriyi Sil' : 'Öğrenciyi Sil'}
          </button>
          {deleteConfirm && !deleting && (
            <button onClick={() => setDC(false)} className="w-full text-xs py-1 transition-colors"
              style={{ color: adm.faint }}>İptal</button>
          )}

          <p className="text-[10px] text-center leading-relaxed" style={{ color: adm.faint }}>
            Silme işlemi veritabanından tüm kayıtları kaldırır.<br />
            Supabase Auth girişi manuel olarak kaldırılmalıdır.
          </p>
        </div>
      </motion.div>
    </motion.div>
  )
}

/* ── Öğrenciler Sekmesi ──────────────────────────────────────────────────── */
function StudentsTab() {
  const [students, setStudents]         = useState<StudentRow[]>([])
  const [loading, setLoading]           = useState(true)
  const [sortKey, setSortKey]           = useState<keyof StudentRow>('createdAt')
  const [sortDir, setSortDir]           = useState<'asc' | 'desc'>('desc')
  const [search, setSearch]             = useState('')
  const [gradeFilter, setGradeFilter]   = useState<'all' | 7 | 8>('all')
  const [selectedIdx, setSelectedIdx]   = useState<number | null>(null)

  useEffect(() => { loadStudents() }, [])

  async function loadStudents() {
    setLoading(true)
    const { data: rows } = await sb.from('students').select('*').order('created_at', { ascending: false })
    if (!rows?.length) { setStudents([]); setLoading(false); return }

    const ids: string[] = rows.map((r: Record<string, unknown>) => r.id as string)
    const userIds: string[] = rows
      .map((r: Record<string, unknown>) => r.user_id as string)
      .filter(Boolean)

    const [{ data: sessionCounts }, { data: appUsers }] = await Promise.all([
      sb.from('quiz_sessions').select('student_id').in('student_id', ids),
      userIds.length
        ? sb.from('app_users').select('id, email').in('id', userIds)
        : Promise.resolve({ data: [] }),
    ])

    const countMap: Record<string, number> = {}
    for (const sc of (sessionCounts ?? []) as Array<Record<string, string>>) {
      countMap[sc.student_id] = (countMap[sc.student_id] ?? 0) + 1
    }

    const emailMap: Record<string, string> = {}
    for (const u of (appUsers ?? []) as Array<Record<string, string>>) {
      if (u.id && u.email) emailMap[u.id] = u.email
    }

    setStudents((rows as Record<string, unknown>[]).map((r) => ({
      id: r.id as string, name: r.name as string, grade: r.grade as number,
      xp: (r.xp as number) ?? 0, level: (r.level as number) ?? 1,
      streak: (r.streak as number) ?? 0, createdAt: r.created_at as string,
      quizCount: countMap[r.id as string] ?? 0,
      email: emailMap[r.user_id as string] ?? (r.email as string | undefined),
      lastActiveAt: r.last_active_at as string | undefined,
    })))
    setLoading(false)
  }

  function handleSort(key: keyof StudentRow) {
    if (sortKey === key) setSortDir(d => d === 'asc' ? 'desc' : 'asc')
    else { setSortKey(key); setSortDir('desc') }
  }

  function exportCSV() {
    const headers = ['Ad','E-posta','Sınıf','Seviye','XP','Seri','Quiz','Kayıt']
    const rows = sorted.map(s => [
      s.name, s.email ?? '—', s.grade, s.level, s.xp,
      s.streak, s.quizCount,
      new Date(s.createdAt).toLocaleDateString('tr-TR'),
    ])
    const csv = [headers, ...rows].map(r => r.join(',')).join('\n')
    const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `ogrenciler-${new Date().toISOString().slice(0, 10)}.csv`
    a.click(); URL.revokeObjectURL(url)
  }

  const filtered = students.filter(s => {
    const matchSearch = !search || s.name.toLowerCase().includes(search.toLowerCase()) || (s.email ?? '').toLowerCase().includes(search.toLowerCase())
    const matchGrade  = gradeFilter === 'all' || s.grade === gradeFilter
    return matchSearch && matchGrade
  })

  const sorted = [...filtered].sort((a, b) => {
    const av = a[sortKey] ?? ''; const bv = b[sortKey] ?? ''
    const cmp = av < bv ? -1 : av > bv ? 1 : 0
    return sortDir === 'asc' ? cmp : -cmp
  })

  const adm = {
    text: 'rgba(255,255,255,0.88)',
    muted: 'rgba(255,255,255,0.44)',
    faint: 'rgba(255,255,255,0.22)',
    surface: 'rgba(255,255,255,0.04)',
    surfaceHover: 'rgba(255,255,255,0.07)',
    border: 'rgba(255,255,255,0.08)',
  }

  const thCls = 'text-left text-[10px] font-semibold uppercase tracking-widest py-3 px-4 cursor-pointer select-none whitespace-nowrap transition-colors'

  function SortIcon({ k }: { k: keyof StudentRow }) {
    if (sortKey !== k) return <span className="ml-1 opacity-20">↕</span>
    return <span className="ml-1" style={{ color: '#818cf8' }}>{sortDir === 'asc' ? '↑' : '↓'}</span>
  }

  const counts7 = students.filter(s => s.grade === 7).length
  const counts8 = students.filter(s => s.grade === 8).length

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>

      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 mb-5">
        <div>
          <h2 className="text-lg font-black" style={{ color: adm.text }}>
            Öğrenciler
            {!loading && (
              <span className="ml-2 text-base font-semibold" style={{ color: adm.faint }}>({students.length})</span>
            )}
          </h2>
          <p className="text-sm mt-0.5" style={{ color: adm.muted }}>Kayıtlı öğrenci listesi · satıra tıkla → detaylar</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {/* Grade filter */}
          <div className="flex rounded-xl overflow-hidden text-xs font-bold" style={{ border: '1px solid rgba(255,255,255,0.09)', background: 'rgba(255,255,255,0.03)' }}>
            {(['all', 7, 8] as const).map(g => (
              <button key={g} onClick={() => setGradeFilter(g)}
                className="px-3 py-2 transition-all"
                style={gradeFilter === g
                  ? { background: '#6366f1', color: '#fff' }
                  : { color: adm.muted }}>
                {g === 'all' ? `Tümü (${students.length})` : `${g}. Sınıf (${g === 7 ? counts7 : counts8})`}
              </button>
            ))}
          </div>
          {/* Search */}
          <input type="text" value={search} onChange={e => setSearch(e.target.value)}
            placeholder="İsim / e-posta ara…"
            className="pl-3 pr-3 py-2 rounded-xl text-xs outline-none w-44 transition-all"
            style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.09)', color: adm.text }}
          />
          {/* Export CSV */}
          <button onClick={exportCSV} title="CSV İndir"
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all"
            style={{ background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.18)', color: '#34d399' }}>
            <Download size={12} /> CSV
          </button>
          {/* Refresh */}
          <button onClick={loadStudents} disabled={loading}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all disabled:opacity-40"
            style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.09)', color: adm.muted }}>
            <RefreshCw size={12} className={loading ? 'animate-spin' : ''} /> Yenile
          </button>
        </div>
      </div>

      {loading ? (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-16 rounded-xl animate-pulse" style={{ background: 'rgba(255,255,255,0.04)' }} />
          ))}
        </div>
      ) : students.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <div className="w-16 h-16 rounded-2xl flex items-center justify-center mb-4"
            style={{ background: 'rgba(255,255,255,0.05)' }}>
            <Users size={28} style={{ color: adm.faint }} />
          </div>
          <p className="font-bold" style={{ color: adm.text }}>Henüz öğrenci yok</p>
          <p className="text-sm mt-1" style={{ color: adm.muted }}>İlk profil oluşturulduğunda burada görünecek</p>
        </div>
      ) : (
        <>
          {/* Mobile card list */}
          <div className="md:hidden space-y-2">
            {sorted.map((s) => {
              const realIdx = students.findIndex(st => st.id === s.id)
              const avatarColor = AVATAR_COLORS_ADMIN[realIdx % AVATAR_COLORS_ADMIN.length]
              return (
                <button key={s.id} onClick={() => setSelectedIdx(realIdx)}
                  className="w-full text-left rounded-2xl p-4 transition-all"
                  style={{ background: adm.surface, border: `1px solid ${adm.border}` }}
                  onMouseEnter={e => (e.currentTarget.style.background = adm.surfaceHover)}
                  onMouseLeave={e => (e.currentTarget.style.background = adm.surface)}>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl flex items-center justify-center text-white font-black text-base shrink-0"
                      style={{ background: avatarColor }}>
                      {(s.name ?? '?').charAt(0).toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-sm leading-snug" style={{ color: adm.text }}>{s.name}</p>
                      <p className="text-[11px]" style={{ color: adm.muted }}>{s.grade}. Sınıf · Lv.{s.level} · {s.xp.toLocaleString('tr-TR')} XP</p>
                    </div>
                    <div className="flex flex-col items-end gap-1 shrink-0">
                      {s.streak > 0 && <span className="text-[11px] font-bold text-orange-400">🔥 {s.streak}g</span>}
                      <span className="text-[10px]" style={{ color: adm.faint }}>{s.quizCount} quiz</span>
                    </div>
                  </div>
                </button>
              )
            })}
            {filtered.length === 0 && (search || gradeFilter !== 'all') && (
              <p className="py-6 text-center text-sm" style={{ color: adm.muted }}>Sonuç bulunamadı</p>
            )}
          </div>

          {/* Desktop table */}
          <div className="hidden md:block rounded-2xl overflow-hidden" style={{ background: adm.surface, border: `1px solid ${adm.border}` }}>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.06)', background: 'rgba(99,102,241,0.04)' }}>
                    <th className={thCls} style={{ color: adm.faint }} onClick={() => handleSort('name')}>Ad <SortIcon k="name" /></th>
                    <th className={thCls} style={{ color: adm.faint }}>E-posta</th>
                    <th className={thCls} style={{ color: adm.faint }} onClick={() => handleSort('grade')}>Sınıf <SortIcon k="grade" /></th>
                    <th className={thCls} style={{ color: adm.faint }} onClick={() => handleSort('level')}>Seviye <SortIcon k="level" /></th>
                    <th className={thCls} style={{ color: adm.faint }} onClick={() => handleSort('xp')}>XP <SortIcon k="xp" /></th>
                    <th className={thCls} style={{ color: adm.faint }} onClick={() => handleSort('streak')}>Seri <SortIcon k="streak" /></th>
                    <th className={thCls} style={{ color: adm.faint }} onClick={() => handleSort('quizCount')}>Quiz <SortIcon k="quizCount" /></th>
                    <th className={thCls} style={{ color: adm.faint }} onClick={() => handleSort('createdAt')}>Kayıt <SortIcon k="createdAt" /></th>
                    <th className={thCls} style={{ color: adm.faint }}></th>
                  </tr>
                </thead>
                <tbody>
                  {sorted.map((s) => {
                    const realIdx = students.findIndex(st => st.id === s.id)
                    const avatarColor = AVATAR_COLORS_ADMIN[realIdx % AVATAR_COLORS_ADMIN.length]
                    return (
                      <tr key={s.id}
                        onClick={() => setSelectedIdx(realIdx)}
                        className="group cursor-pointer transition-all"
                        style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}
                        onMouseEnter={e => (e.currentTarget.style.background = 'rgba(99,102,241,0.06)')}
                        onMouseLeave={e => (e.currentTarget.style.background = '')}>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-xl flex items-center justify-center text-white text-xs font-black shrink-0"
                              style={{ background: avatarColor }}>
                              {(s.name ?? '?').charAt(0).toUpperCase()}
                            </div>
                            <div>
                              <p className="text-sm font-semibold" style={{ color: adm.text }}>{s.name}</p>
                              <p className="text-[10px] font-mono" style={{ color: adm.faint }}>{s.id.slice(0, 8)}…</p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <span className="text-xs font-mono" style={{ color: adm.muted }}>
                            {s.email ?? <span style={{ opacity: 0.3 }}>—</span>}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <span className="text-xs font-semibold px-2 py-1 rounded-lg"
                            style={{ background: 'rgba(255,255,255,0.07)', color: adm.muted }}>
                            {s.grade}. Sınıf
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <span className="text-xs font-bold px-2.5 py-1 rounded-lg text-white"
                            style={{ background: '#6366f1' }}>
                            Lv.{s.level}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-sm font-bold tabular-nums" style={{ color: adm.text }}>
                          {s.xp.toLocaleString('tr-TR')}
                        </td>
                        <td className="py-3 px-4 text-sm">
                          {s.streak > 0
                            ? <span className="font-semibold text-orange-400">🔥 {s.streak}g</span>
                            : <span style={{ color: adm.faint }}>—</span>}
                        </td>
                        <td className="py-3 px-4 text-sm tabular-nums font-medium" style={{ color: adm.muted }}>{s.quizCount}</td>
                        <td className="py-3 px-4 text-xs tabular-nums" style={{ color: adm.faint }}>
                          {new Date(s.createdAt).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', year: '2-digit' })}
                        </td>
                        <td className="py-3 px-4">
                          <div className="w-7 h-7 rounded-lg flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                            style={{ background: 'rgba(99,102,241,0.18)' }}>
                            <ChevronRight size={13} style={{ color: '#818cf8' }} />
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            {filtered.length === 0 && (search || gradeFilter !== 'all') && (
              <div className="py-8 text-center text-sm" style={{ color: adm.muted }}>
                Filtre için sonuç bulunamadı
              </div>
            )}
          </div>
        </>
      )}

      {/* Detail sheet */}
      <AnimatePresence>
        {selectedIdx !== null && students[selectedIdx] && (
          <StudentDetailSheet
            key={students[selectedIdx].id}
            student={students[selectedIdx]}
            colorIdx={selectedIdx}
            onClose={() => setSelectedIdx(null)}
            onDeleted={() => { loadStudents(); setSelectedIdx(null) }}
            onReset={() => loadStudents()}
          />
        )}
      </AnimatePresence>
    </motion.div>
  )
}

// ══════════════════════════════════════════════════════════════════════════════
// İÇERİK
// ══════════════════════════════════════════════════════════════════════════════

function ContentTab() {
  const [result, setResult] = useState<ImportResult | null>(null)
  const [importing, setImporting] = useState<string | null>(null)
  const [counts, setCounts] = useState<Record<string, number>>({})

  useEffect(() => { loadCounts() }, [])

  async function loadCounts() {
    const [
      { count: questions }, { count: subjects }, { count: units },
      { count: topics },   { count: exams },
    ] = await Promise.all([
      sb.from('questions').select('*',          { count: 'exact', head: true }),
      sb.from('subjects').select('*',           { count: 'exact', head: true }),
      sb.from('units').select('*',              { count: 'exact', head: true }),
      sb.from('topics').select('*',             { count: 'exact', head: true }),
      sb.from('exam_definitions').select('*',   { count: 'exact', head: true }),
    ])
    setCounts({ questions: questions ?? 0, subjects: subjects ?? 0, units: units ?? 0, topics: topics ?? 0, exams: exams ?? 0 })
  }

  function pickFile(accept: string, handler: (text: string) => Promise<void>) {
    const input = document.createElement('input')
    input.type = 'file'; input.accept = accept
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0]
      if (!file) return
      try { await handler(await file.text()) }
      catch (err) { setResult({ success: false, message: `Hata: ${err instanceof Error ? err.message : 'Bilinmeyen'}` }) }
    }
    input.click()
  }

  async function importQuestions(text: string) {
    setImporting('questions'); setResult(null)
    const data = JSON.parse(text)
    const questions: Question[] = Array.isArray(data) ? data : data.questions ?? []
    if (!questions.length) throw new Error('Soru bulunamadı')
    for (let i = 0; i < questions.length; i += 500) {
      const { error } = await sb.from('questions').upsert(questions.slice(i, i + 500))
      if (error) throw new Error(error.message)
    }
    await loadCounts()
    setResult({ success: true, message: `${questions.length} soru yüklendi` })
    setImporting(null)
  }

  async function importCurriculum(text: string) {
    setImporting('curriculum'); setResult(null)
    const data = JSON.parse(text); let count = 0
    if (data.subjects?.length) {
      const { error } = await sb.from('subjects').upsert(data.subjects as Subject[])
      if (error) throw new Error(error.message); count += data.subjects.length
    }
    if (data.units?.length) {
      const { error } = await sb.from('units').upsert(data.units as Unit[])
      if (error) throw new Error(error.message); count += data.units.length
    }
    if (data.topics?.length) {
      const { error } = await sb.from('topics').upsert(data.topics as Topic[])
      if (error) throw new Error(error.message); count += data.topics.length
    }
    await loadCounts()
    setResult({ success: true, message: `${count} müfredat kaydı yüklendi` })
    setImporting(null)
  }

  async function importExams(text: string) {
    setImporting('exams'); setResult(null)
    const data = JSON.parse(text)
    const exams = Array.isArray(data) ? data : data.exams ?? []
    if (!exams.length) throw new Error('Sınav bulunamadı')
    const { error } = await sb.from('exam_definitions').upsert(exams)
    if (error) throw new Error(error.message)
    await loadCounts()
    setResult({ success: true, message: `${exams.length} sınav tanımı yüklendi` })
    setImporting(null)
  }

  async function seedLGSArchive() {
    setImporting('lgs-archive'); setResult(null)
    try {
      // 1. Seed lgsRealQuestions (IDs encode year + session)
      const { LGS_REAL_QUESTIONS } = await import('@data/lgsRealQuestions')
      await questionRepository.saveBatch(LGS_REAL_QUESTIONS)

      // 2. Discover questions per year from DB by ID pattern
      // Sabit UUID'ler — her çalıştırmada aynı kayıtları günceller (upsert)
      const YEAR_UUIDS: Record<number, string> = {
        2022: 'a0000000-0000-0000-0000-000000002022',
        2023: 'a0000000-0000-0000-0000-000000002023',
        2024: 'a0000000-0000-0000-0000-000000002024',
        2025: 'a0000000-0000-0000-0000-000000002025',
        2026: 'a0000000-0000-0000-0000-000000002026',
      }
      const years = [2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026]
      const examDefs: Record<string, unknown>[] = []

      for (const year of years) {
        const [{ data: sozelData }, { data: sayisalData }] = await Promise.all([
          sb.from('questions').select('id').ilike('id', `lgs${year}-soz-%`),
          sb.from('questions').select('id').ilike('id', `lgs${year}-say-%`),
        ])
        const sozelCount = sozelData?.length ?? 0
        const sayisalCount = sayisalData?.length ?? 0
        if (sozelCount === 0 && sayisalCount === 0) continue

        examDefs.push({
          id: YEAR_UUIDS[year],
          type: 'lgs_archive',
          title: `${year} LGS`,
          description: `${year} yılı gerçek LGS sınavı (${sozelCount + sayisalCount} soru)`,
          subjects: ['turkce', 'tarih', 'din', 'ingilizce', 'matematik', 'fen'],
          question_count: sozelCount + sayisalCount,
          time_limit_seconds: 5100,
          sessions: [
            { name: 'Sözel Oturum', subjects: ['turkce', 'tarih', 'din', 'ingilizce'], questionCount: sozelCount, timeLimitSeconds: 2700 },
            { name: 'Sayısal Oturum', subjects: ['matematik', 'fen'], questionCount: sayisalCount, timeLimitSeconds: 2400 },
          ],
          metadata: { lgsYear: year, official: true },
          is_active: true,
          created_at: new Date().toISOString(),
        })
      }

      if (examDefs.length) {
        const { error } = await sb.from('exam_definitions').upsert(examDefs)
        if (error) throw new Error(error.message)
      }

      await loadCounts()
      setResult({ success: true, message: `${LGS_REAL_QUESTIONS.length} soru + ${examDefs.length} sınav tanımı (${examDefs.map((e) => e.id).join(', ')}) hazırlandı ✓` })
    } catch (err) {
      setResult({ success: false, message: `Hata: ${err instanceof Error ? err.message : 'Bilinmeyen'}` })
    }
    setImporting(null)
  }

  async function seedBuiltinQuestions() {
    setImporting('seed'); setResult(null)
    try {
      const [{ SAMPLE_QUESTIONS }, { LGS_QUESTIONS }, { LGS_REAL_QUESTIONS }] = await Promise.all([
        import('@data/sampleQuestions'), import('@data/lgsQuestions'), import('@data/lgsRealQuestions'),
      ])
      const all = [...SAMPLE_QUESTIONS, ...LGS_QUESTIONS, ...LGS_REAL_QUESTIONS]
      await questionRepository.saveBatch(all)
      await loadCounts()
      setResult({ success: true, message: `${all.length} soru yüklendi ✓` })
    } catch (err) {
      setResult({ success: false, message: `Hata: ${err instanceof Error ? err.message : 'Bilinmeyen'}` })
    }
    setImporting(null)
  }

  async function exportQuestions() {
    const { data } = await sb.from('questions').select('*')
    if (!data?.length) return
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a'); a.href = url
    a.download = `sinav-kocum-questions-${new Date().toISOString().slice(0, 10)}.json`
    a.click(); URL.revokeObjectURL(url)
  }

  const miniStats = [
    { label: 'Soru',  value: counts.questions ?? 0, accent: '#6366f1' },
    { label: 'Ders',  value: counts.subjects  ?? 0, accent: '#10b981' },
    { label: 'Ünite', value: counts.units     ?? 0, accent: '#10b981' },
    { label: 'Konu',  value: counts.topics    ?? 0, accent: '#10b981' },
    { label: 'Sınav', value: counts.exams     ?? 0, accent: '#f59e0b' },
  ]

  function ActionRow({ id, label, desc, icon: Icon, accent, onAction, actionLabel }: {
    id: string; label: string; desc: string; icon: typeof Brain
    accent: string; onAction: () => void; actionLabel?: string
  }) {
    return (
      <div className="flex items-center gap-4 px-4 py-3.5 border-b border-(--border-subtle) last:border-0 hover:bg-(--bg-subtle) transition-colors">
        <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
          style={{ background: `${accent}18` }}>
          <Icon size={16} style={{ color: accent }} />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-(--text-primary)">{label}</p>
          <p className="text-[11px] text-(--text-muted) mt-0.5">{desc}</p>
        </div>
        <button onClick={onAction} disabled={!!importing}
          className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl font-bold text-xs text-white disabled:opacity-40 transition-all hover:opacity-90 shrink-0"
          style={{ background: importing === id ? '#9ca3af' : accent }}>
          {importing === id ? <RefreshCw size={11} className="animate-spin" /> : <Upload size={11} />}
          {importing === id ? 'Yükleniyor…' : (actionLabel ?? 'Yükle')}
        </button>
      </div>
    )
  }

  function SectionLabel({ children }: { children: React.ReactNode }) {
    return <p className="text-[10px] font-black uppercase tracking-[0.15em] text-(--text-muted) mb-3 mt-6 first:mt-0">{children}</p>
  }

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>
      <div className="mb-6">
        <h2 className="text-lg font-black text-(--text-primary)">İçerik Yönetimi</h2>
        <p className="text-sm text-(--text-muted) mt-0.5">Soru bankası ve müfredat işlemleri</p>
      </div>

      {/* Mini stats */}
      <div className="grid grid-cols-5 gap-2 mb-6">
        {miniStats.map(({ label, value, accent }) => (
          <div key={label} className="rounded-xl border border-(--border-default) bg-(--bg-surface) p-3 text-center">
            <p className="text-xl font-black tabular-nums" style={{ color: value > 0 ? accent : 'var(--text-faint)' }}>
              {value.toLocaleString('tr-TR')}
            </p>
            <p className="text-[10px] text-(--text-muted) mt-0.5 font-medium">{label}</p>
          </div>
        ))}
      </div>

      <SectionLabel>Soru Oluştur</SectionLabel>
      <QuestionForm onSaved={loadCounts} />

      <SectionLabel>Veri Yükleme</SectionLabel>
      <div className="rounded-2xl border border-(--border-default) bg-(--bg-surface) overflow-hidden mb-6">
        <ActionRow id="lgs-archive" label="LGS Arşivini Hazırla"
          desc="2022–2026 gerçek LGS sorularını yükler ve yıllara göre sınav tanımları oluşturur"
          icon={Trophy} accent="#ef4444" onAction={seedLGSArchive} />
        <ActionRow id="seed" label="Tüm Sorular — Gömülü Veri"
          desc="Uygulamaya gömülü tüm LGS sorularını yükler · JSON dosyası gerekmez"
          icon={Brain} accent="#6366f1" onAction={seedBuiltinQuestions} />
        <ActionRow id="questions" label="Soru İçe Aktar"
          desc="Question[] dizisi veya { questions: [] } formatında JSON"
          icon={Brain} accent="#6366f1" onAction={() => pickFile('.json', importQuestions)} />
        <ActionRow id="curriculum" label="Müfredat İçe Aktar"
          desc="{ subjects, units, topics } formatında JSON"
          icon={BookOpen} accent="#22c55e" onAction={() => pickFile('.json', importCurriculum)} />
        <ActionRow id="exams" label="Sınav Tanımları İçe Aktar"
          desc="ExamDefinition[] veya { exams: [] } formatında JSON"
          icon={Trophy} accent="#f59e0b" onAction={() => pickFile('.json', importExams)} />
      </div>

      <SectionLabel>Dışa Aktarma</SectionLabel>
      <div className="rounded-2xl border border-(--border-default) bg-(--bg-surface) overflow-hidden mb-6">
        <div className="flex items-center gap-4 px-4 py-3.5 hover:bg-(--bg-subtle) transition-colors">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0" style={{ background: '#7c3aed18' }}>
            <Download size={16} style={{ color: '#7c3aed' }} />
          </div>
          <div className="flex-1">
            <p className="text-sm font-semibold text-(--text-primary)">Soruları Dışa Aktar</p>
            <p className="text-[11px] text-(--text-muted) mt-0.5">Tüm soruları JSON dosyası olarak indir</p>
          </div>
          <button onClick={exportQuestions}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl font-bold text-xs text-white shrink-0"
            style={{ background: '#7c3aed' }}>
            <Download size={11} /> İndir
          </button>
        </div>
      </div>

      <AnimatePresence>
        {result && (
          <motion.div initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            className={`p-3.5 rounded-xl text-sm font-semibold flex items-center gap-2 ${
              result.success ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-red-50 text-red-700 border border-red-200'
            }`}>
            {result.success ? <CheckCircle2 size={15} /> : <XCircle size={15} />}
            {result.message}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

// ── Soru Oluşturma Formu ───────────────────────────────────────────────────────

const SUBJECTS = [
  { code: 'matematik',       label: 'Matematik' },
  { code: 'fen-bilimleri',   label: 'Fen Bilimleri' },
  { code: 'turkce',          label: 'Türkçe' },
  { code: 'sosyal-bilgiler', label: 'Sosyal Bilgiler' },
  { code: 'ingilizce',       label: 'İngilizce' },
  { code: 'din-kulturu',     label: 'Din Kültürü' },
]
const OPTION_LABELS = ['A', 'B', 'C', 'D'] as const

interface QuestionDraft {
  subjectCode: string; grade: 7 | 8; topicId: string
  difficulty: 'easy' | 'medium' | 'hard'; questionText: string
  imageUrl: string; options: [string, string, string, string]
  correctAnswer: string; explanation: string
}

function emptyDraft(): QuestionDraft {
  return {
    subjectCode: 'matematik', grade: 8, topicId: '', difficulty: 'medium',
    questionText: '', imageUrl: '', options: ['', '', '', ''], correctAnswer: 'A', explanation: '',
  }
}

function QuestionForm({ onSaved }: { onSaved: () => void }) {
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState<QuestionDraft>(emptyDraft)
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)

  function set<K extends keyof QuestionDraft>(k: K, v: QuestionDraft[K]) {
    setDraft(d => ({ ...d, [k]: v }))
  }

  function handleImageFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => set('imageUrl', reader.result as string)
    reader.readAsDataURL(file)
  }

  async function handleSave() {
    if (!draft.questionText.trim()) { setMsg({ ok: false, text: 'Soru metni boş olamaz' }); return }
    const filledOptions = draft.options.filter(o => o.trim())
    if (filledOptions.length < 2) { setMsg({ ok: false, text: 'En az 2 şık gerekli' }); return }
    setSaving(true); setMsg(null)
    try {
      const id = `admin-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
      const question = {
        id, subjectCode: draft.subjectCode as import('@core/types').SubjectCode,
        grade: draft.grade as import('@core/types').Grade,
        topicId: draft.topicId.trim() || undefined, difficulty: draft.difficulty,
        type: 'multiple_choice' as const,
        content: { text: draft.questionText.trim(), imageUrl: draft.imageUrl.trim() || undefined },
        options: OPTION_LABELS.map((label, i) => ({ id: label, label, text: draft.options[i].trim() })).filter(o => o.text),
        correctAnswer: draft.correctAnswer,
        solution: draft.explanation.trim() ? { explanation: draft.explanation.trim() } : undefined,
        reviewStatus: 'approved' as const, tags: [], createdAt: Date.now(), updatedAt: Date.now(),
      }
      await questionRepository.save(question as unknown as import('@core/types').Question)
      setMsg({ ok: true, text: 'Soru kaydedildi ✓' })
      setDraft(emptyDraft()); onSaved()
    } catch (err) {
      setMsg({ ok: false, text: `Hata: ${err instanceof Error ? err.message : 'Bilinmeyen'}` })
    }
    setSaving(false)
  }

  const inputCls = 'w-full px-3 py-2 rounded-xl bg-(--bg-subtle) border border-(--border-default) text-(--text-primary) text-sm outline-none focus:border-indigo-400 transition-colors'
  const labelCls = 'block text-xs font-semibold text-(--text-muted) mb-1'

  return (
    <div className="mb-6">
      <button onClick={() => setOpen(o => !o)}
        className="w-full flex items-center justify-between px-4 py-3 rounded-2xl transition-colors"
        style={{ background: 'rgba(99,102,241,0.10)', border: '1px solid rgba(99,102,241,0.22)' }}>
        <div className="flex items-center gap-2">
          <Plus size={15} style={{ color: '#818cf8' }} />
          <span className="font-bold text-sm" style={{ color: '#a5b4fc' }}>Manuel Soru Ekle</span>
        </div>
        {open
          ? <ChevronUp size={15} style={{ color: '#818cf8' }} />
          : <ChevronDown size={15} style={{ color: '#818cf8' }} />}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
            <Card variant="bordered" className="mt-2 space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className={labelCls}>Ders</label>
                  <select value={draft.subjectCode} onChange={e => set('subjectCode', e.target.value)} className={inputCls}>
                    {SUBJECTS.map(s => <option key={s.code} value={s.code}>{s.label}</option>)}
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Sınıf</label>
                  <select value={draft.grade} onChange={e => set('grade', Number(e.target.value) as 7|8)} className={inputCls}>
                    <option value={7}>7. Sınıf</option><option value={8}>8. Sınıf</option>
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Zorluk</label>
                  <select value={draft.difficulty} onChange={e => set('difficulty', e.target.value as QuestionDraft['difficulty'])} className={inputCls}>
                    <option value="easy">Kolay</option><option value="medium">Orta</option><option value="hard">Zor</option>
                  </select>
                </div>
              </div>
              <div>
                <label className={labelCls}>Konu ID (opsiyonel)</label>
                <input type="text" value={draft.topicId} onChange={e => set('topicId', e.target.value)} placeholder="8-matematik-u1-t2" className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>Soru Metni *</label>
                <textarea value={draft.questionText} onChange={e => set('questionText', e.target.value)}
                  rows={3} placeholder="Soruyu buraya yaz..." className={inputCls + ' resize-none'} />
              </div>
              <div>
                <label className={labelCls}>Görsel (opsiyonel)</label>
                <div className="flex gap-2">
                  <input type="text" value={draft.imageUrl.startsWith('data:') ? '' : draft.imageUrl}
                    onChange={e => set('imageUrl', e.target.value)} placeholder="https://... veya dosya yükle"
                    className={inputCls + ' flex-1'} />
                  <label className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-(--bg-subtle) border border-(--border-default) text-(--text-muted) text-sm font-semibold cursor-pointer hover:bg-(--bg-surface) transition-colors shrink-0">
                    <Image size={13} /> Dosya
                    <input type="file" accept="image/*" onChange={handleImageFile} className="hidden" />
                  </label>
                  {draft.imageUrl && (
                    <button onClick={() => set('imageUrl', '')} className="p-2 rounded-xl hover:bg-red-50 text-red-400 transition-colors shrink-0">
                      <X size={13} />
                    </button>
                  )}
                </div>
                {draft.imageUrl && (
                  <img src={draft.imageUrl} alt="Önizleme" className="mt-2 max-h-40 rounded-xl border border-(--border-default) object-contain bg-(--bg-subtle)" />
                )}
              </div>
              <div>
                <label className={labelCls}>Şıklar *</label>
                <div className="space-y-2">
                  {OPTION_LABELS.map((label, i) => (
                    <div key={label} className="flex items-center gap-2">
                      <input type="radio" name="correct" value={label}
                        checked={draft.correctAnswer === label} onChange={() => set('correctAnswer', label)}
                        className="accent-indigo-600 w-4 h-4 shrink-0" />
                      <span className="w-5 text-xs font-black text-(--text-muted)">{label}</span>
                      <input type="text" value={draft.options[i]}
                        onChange={e => { const opts = [...draft.options] as [string,string,string,string]; opts[i] = e.target.value; set('options', opts) }}
                        placeholder={`${label} şıkkı...`} className={inputCls} />
                    </div>
                  ))}
                </div>
                <p className="text-[10px] text-(--text-faint) mt-1">Radyo butonu = doğru cevap</p>
              </div>
              <div>
                <label className={labelCls}>Çözüm Açıklaması (opsiyonel)</label>
                <textarea value={draft.explanation} onChange={e => set('explanation', e.target.value)}
                  rows={2} placeholder="Açıklama..." className={inputCls + ' resize-none'} />
              </div>
              <div className="flex items-center gap-3 pt-1">
                <button onClick={handleSave} disabled={saving}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white font-bold text-sm hover:bg-indigo-700 disabled:opacity-50 transition-colors">
                  {saving ? <RefreshCw size={12} className="animate-spin" /> : <CheckCircle2 size={12} />}
                  {saving ? 'Kaydediliyor...' : 'Kaydet'}
                </button>
                <button onClick={() => { setDraft(emptyDraft()); setMsg(null) }}
                  className="px-4 py-2 rounded-xl text-(--text-muted) text-sm font-semibold hover:bg-(--bg-subtle) transition-colors">
                  Temizle
                </button>
                {msg && (
                  <span className={`text-sm font-semibold flex items-center gap-1 ${msg.ok ? 'text-green-600' : 'text-red-500'}`}>
                    {msg.ok ? <CheckCircle2 size={13} /> : <XCircle size={13} />} {msg.text}
                  </span>
                )}
              </div>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

// ══════════════════════════════════════════════════════════════════════════════
// LİSANS
// ══════════════════════════════════════════════════════════════════════════════

interface StudentLicenseRow {
  profile: StudentProfile
  status: LicenseStatus | null
  loading: boolean
  confirmRemove: boolean
  removing: boolean
}

const STUDENT_GRADIENTS = [
  'from-violet-500 to-purple-600', 'from-blue-500 to-cyan-500',
  'from-green-500 to-emerald-600', 'from-orange-500 to-amber-500',
  'from-pink-500 to-rose-600',
]

function daysUntil(d: Date) { return Math.ceil((d.getTime() - Date.now()) / 86400000) }
function expiryColor(days: number) {
  if (days < 0) return '#ef4444'; if (days < 14) return '#f59e0b'
  if (days < 30) return '#3b82f6'; return '#10b981'
}

function LicenseBadge({ status }: { status: LicenseStatus | null }) {
  if (!status) return <span className="text-[10px] px-2 py-0.5 rounded-full bg-(--bg-subtle) text-(--text-faint)">Yükleniyor…</span>
  const { valid, error } = status
  if (error?.includes('süresi doldu') || error?.includes('dolmuş'))
    return <span className="flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-50 text-red-600 border border-red-200"><ShieldX size={9} /> Dolmuş</span>
  if (valid)
    return <span className="flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-600 border border-emerald-200"><ShieldCheck size={9} /> Aktif</span>
  return <span className="flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-(--bg-subtle) text-(--text-muted) border border-(--border-default)"><ShieldX size={9} /> Lisanssız</span>
}

function LicenseTab() {
  const [rows, setRows] = useState<StudentLicenseRow[]>([])
  const [loading, setLoading] = useState(true)
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null)
  const [grantingId, setGrantingId] = useState<string | null>(null)
  const [grantEditionById, setGrantEditionById] = useState<Record<string, 'pro' | 'premium'>>({})
  const [grantDaysById, setGrantDaysById] = useState<Record<string, number>>({})
  const [searchQuery, setSearchQuery] = useState('')
  const [licenseFilter, setLicenseFilter] = useState<'all' | 'active' | 'free' | 'pro' | 'premium'>('all')

  useEffect(() => {
    loadAll()
    const iv = setInterval(loadAll, 30_000)
    return () => clearInterval(iv)
  }, [])

  async function loadAll() {
    setLoading(true)
    const { data } = await (sb as any).from('students').select('*').order('created_at')
    const profiles: StudentProfile[] = data ?? []

    // Tüm öğrencilerin durumunu paralel çek
    const statuses = await Promise.all(profiles.map(p => licenseEngine.getStatus(p.id)))

    setRows(profiles.map((p, i) => ({
      profile: p,
      status: statuses[i],
      loading: false,
      confirmRemove: false,
      removing: false,
    })))
    setLastRefresh(new Date())
    setLoading(false)
  }

  async function refreshStudent(studentId: string) {
    setRows(r => r.map(row => row.profile.id === studentId ? { ...row, loading: true } : row))
    const status = await licenseEngine.getStatus(studentId)
    setRows(r => r.map(row => row.profile.id === studentId ? { ...row, status, loading: false } : row))
  }

  function toggleConfirm(studentId: string) {
    setRows(r => r.map(row => row.profile.id === studentId ? { ...row, confirmRemove: !row.confirmRemove } : row))
  }

  async function removeStudentLicense(studentId: string) {
    setRows(r => r.map(row => row.profile.id === studentId ? { ...row, removing: true, confirmRemove: false } : row))
    await licenseEngine.deactivate(studentId)
    await refreshStudent(studentId)
    await logAdminAction('Lisans Kaldırıldı', `Öğrenci ID: ${studentId}`)
    setRows(r => r.map(row => row.profile.id === studentId ? { ...row, removing: false } : row))
  }

  async function grantStudentLicense(profile: StudentProfile, isExtend: boolean) {
    const edition = grantEditionById[profile.id] ?? 'pro'
    const days = grantDaysById[profile.id] ?? 365
    setGrantingId(profile.id)
    try {
      await licenseEngine.grantDirectLicense(profile.id, {
        customerName: profile.name ?? 'Öğrenci',
        edition,
        days,
      })
      await logAdminAction(
        isExtend ? 'Lisans Süresi Uzatıldı' : 'Doğrudan Lisans Verildi',
        `${profile.name} · ${edition.toUpperCase()} (+${days} gün)`
      )
      await refreshStudent(profile.id)
    } finally {
      setGrantingId(null)
    }
  }

  const activeCount = rows.filter(r => r.status?.valid).length
  const filteredRows = rows.filter((row) => {
    const q = searchQuery.trim().toLowerCase()
    if (q) {
      const matchName = (row.profile.name ?? '').toLowerCase().includes(q)
      const matchGrade = String(row.profile.grade ?? '').includes(q)
      const matchLic = (row.status?.license?.licenseId ?? '').toLowerCase().includes(q)
      if (!matchName && !matchGrade && !matchLic) return false
    }
    const ed = String(row.status?.license?.edition ?? '').toLowerCase()
    if (licenseFilter === 'active') return Boolean(row.status?.valid)
    if (licenseFilter === 'free') return !row.status?.valid
    if (licenseFilter === 'pro') return Boolean(row.status?.valid) && ed === 'pro'
    if (licenseFilter === 'premium') return Boolean(row.status?.valid) && ed !== 'pro'
    return true
  })

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>

      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-lg font-black text-(--text-primary)">Öğrenci Lisansları</h2>
          <p className="text-sm text-(--text-muted) mt-0.5">
            Her öğrencinin lisansı kendine özeldir
            {lastRefresh && (
              <span className="ml-2 text-[10px] text-(--text-faint)">
                · son: {lastRefresh.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
              </span>
            )}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {!loading && (
            <span className="text-[11px] font-bold px-2.5 py-1 rounded-full"
              style={{ background: 'rgba(16,185,129,0.12)', color: '#34d399', border: '1px solid rgba(16,185,129,0.22)' }}>
              {activeCount}/{rows.length} Aktif
            </span>
          )}
          <button onClick={loadAll} disabled={loading}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl border border-(--border-default) bg-(--bg-surface) text-(--text-muted) hover:border-indigo-300 hover:text-indigo-600 text-xs font-bold transition-all disabled:opacity-40">
            <RefreshCw size={12} className={loading ? 'animate-spin' : ''} /> Yenile
          </button>
        </div>
      </div>

      {loading && rows.length === 0 ? (
        <div className="space-y-3">
          {[1,2,3].map(i => <div key={i} className="h-24 rounded-2xl bg-(--bg-subtle) animate-pulse" />)}
        </div>
      ) : rows.length === 0 ? (
        <div className="rounded-2xl border border-(--border-default) bg-(--bg-surface) p-10 text-center">
          <Users size={32} className="mx-auto mb-3 text-(--text-faint)" />
          <p className="font-bold text-(--text-primary)">Henüz öğrenci yok</p>
          <p className="text-xs text-(--text-muted) mt-1">Öğrenciler kaydolduktan sonra burada görünür</p>
        </div>
      ) : (
        <div className="space-y-3 mb-6">
          {/* Arama & Filtre Çubuğu */}
          <div className="rounded-2xl border border-(--border-default) bg-(--bg-surface) p-3 flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Öğrenci adı, sınıf veya lisans kodu ara..."
              className="flex-1 min-w-[200px] px-3 py-1.5 rounded-xl bg-(--bg-subtle) border border-(--border-default) text-xs text-(--text-primary) outline-none focus:border-indigo-400"
            />
            <div className="flex flex-wrap items-center gap-1">
              {([
                { id: 'all', label: `Tümü (${rows.length})` },
                { id: 'active', label: `Aktif (${activeCount})` },
                { id: 'free', label: `Ücretsiz (${rows.length - activeCount})` },
                { id: 'pro', label: 'PRO' },
                { id: 'premium', label: 'PREMIUM' },
              ] as const).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setLicenseFilter(f.id)}
                  className={cn(
                    'px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors',
                    licenseFilter === f.id
                      ? 'bg-indigo-600 text-white'
                      : 'bg-(--bg-subtle) text-(--text-muted) hover:text-(--text-primary)'
                  )}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {filteredRows.length === 0 ? (
            <div className="rounded-2xl border border-(--border-default) bg-(--bg-surface) p-6 text-center text-xs text-(--text-muted)">
              Arama veya filtreye uyan öğrenci bulunamadı.
            </div>
          ) : (
            <div className="space-y-3 max-h-[520px] overflow-y-auto pr-1">
              {filteredRows.map((row, idx) => {
            const { profile, status, loading: rowLoading, confirmRemove, removing } = row
            const grad = STUDENT_GRADIENTS[idx % STUDENT_GRADIENTS.length]
            const days = status?.expiresAt ? daysUntil(status.expiresAt) : null
            const color = days !== null ? expiryColor(days) : undefined

            return (
              <div key={profile.id} className="rounded-2xl border border-(--border-default) bg-(--bg-surface) overflow-hidden">
                {/* Öğrenci satırı */}
                <div className="flex items-center gap-3 px-4 py-3">
                  <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold text-base shrink-0 bg-gradient-to-br', grad)}>
                    {(profile.name ?? '?').charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-bold text-(--text-primary) text-sm leading-snug">{profile.name}</p>
                      <span className="text-[10px] text-(--text-faint)">{profile.grade}. Sınıf</span>
                    </div>
                    {status?.valid && status.expiresAt && (
                      <p className="text-[11px] font-semibold mt-0.5" style={{ color }}>
                        {days !== null && days > 0 ? `${days} gün kaldı` : 'Süresi doldu'} · {status.expiresAt.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </p>
                    )}
                    {status?.license?.licenseId && (
                      <p className="text-[10px] text-(--text-faint) font-mono mt-0.5 truncate">{status.license.licenseId}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {rowLoading && <RefreshCw size={11} className="animate-spin text-(--text-faint)" />}
                    <LicenseBadge status={status} />
                  </div>
                </div>

                {/* Aksiyon satırı */}
                {status?.valid && (
                  <div className="px-4 pb-2.5 flex items-center gap-2 border-t border-(--border-subtle) pt-2.5">
                    {/* Progress bar */}
                    {days !== null && color && (
                      <div className="flex-1 h-1.5 rounded-full bg-(--bg-subtle) overflow-hidden">
                        <div className="h-full rounded-full transition-all" style={{ width: `${Math.max(0, Math.min(100, (Math.max(0, days) / 365) * 100))}%`, background: color }} />
                      </div>
                    )}
                    <button
                      onClick={() => confirmRemove ? removeStudentLicense(profile.id) : toggleConfirm(profile.id)}
                      disabled={removing}
                      className={cn('flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all shrink-0',
                        confirmRemove ? 'bg-red-600 text-white hover:bg-red-700' : 'border border-red-200 text-red-500 hover:bg-red-50')}>
                      <ShieldX size={9} />
                      {removing ? 'Kaldırılıyor…' : confirmRemove ? 'Onayla' : 'Kaldır'}
                    </button>
                    {confirmRemove && (
                      <button onClick={() => toggleConfirm(profile.id)} className="text-[10px] text-(--text-muted) hover:text-(--text-primary)">
                        İptal
                      </button>
                    )}
                  </div>
                )}

                {/* Doğrudan Lisans Ver / Süre Uzat */}
                <div className="px-4 pb-3 pt-2 border-t border-(--border-subtle) flex flex-wrap items-center gap-1.5">
                  <select
                    value={grantEditionById[profile.id] ?? 'pro'}
                    onChange={(e) => setGrantEditionById((p) => ({ ...p, [profile.id]: e.target.value as 'pro' | 'premium' }))}
                    className="px-2 py-1 rounded-lg bg-(--bg-subtle) border border-(--border-default) text-[10px] font-bold text-(--text-primary) outline-none"
                  >
                    <option value="pro">PRO</option>
                    <option value="premium">PREMIUM</option>
                  </select>
                  <select
                    value={grantDaysById[profile.id] ?? 365}
                    onChange={(e) => setGrantDaysById((p) => ({ ...p, [profile.id]: Number(e.target.value) }))}
                    className="px-2 py-1 rounded-lg bg-(--bg-subtle) border border-(--border-default) text-[10px] font-bold text-(--text-primary) outline-none"
                  >
                    <option value={30}>30 Gün</option>
                    <option value={90}>90 Gün</option>
                    <option value={180}>180 Gün</option>
                    <option value={365}>365 Gün</option>
                  </select>
                  <button
                    type="button"
                    disabled={grantingId === profile.id}
                    onClick={() => grantStudentLicense(profile, Boolean(status?.valid))}
                    className="ml-auto px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-[10px] font-bold transition-colors disabled:opacity-50"
                  >
                    {grantingId === profile.id
                      ? 'Kaydediliyor…'
                      : status?.valid
                        ? '+ Süre Uzat'
                        : 'Lisans Ver'}
                  </button>
                </div>
              </div>
            )
          })}
            </div>
          )}
        </div>
      )}

      {/* Aktivasyon Akışı */}
      <div className="rounded-2xl border border-(--border-default) bg-(--bg-surface) p-5">
        <p className="text-[10px] font-black uppercase tracking-widest text-(--text-muted) mb-4 flex items-center gap-1.5">
          <Key size={10} /> Lisans Aktivasyon Akışı
        </p>
        <div className="space-y-0">
          {[
            { n: '1', who: 'Admin',   color: '#6366f1', text: 'Öğrenci için lisans anahtarı üret', sub: 'node license_setup.mjs generate-license' },
            { n: '2', who: 'Admin',   color: '#6366f1', text: 'Anahtarı öğrenciye gönder', sub: 'E-posta, mesaj vb.' },
            { n: '3', who: 'Öğrenci', color: '#10b981', text: 'Kendi profilinden Lisans sayfasına git', sub: 'Ayarlar → Lisans' },
            { n: '4', who: 'Öğrenci', color: '#10b981', text: 'Anahtarı yapıştır ve "Aktive Et"e tıkla', sub: 'Sadece o öğrencinin profiline kaydedilir' },
            { n: '5', who: 'Admin',   color: '#6366f1', text: 'Admin paneli otomatik güncellenir', sub: '30 sn\'de bir yenilenir — her öğrenci ayrı görünür' },
          ].map(({ n, who, color, text, sub }, i, arr) => (
            <div key={n} className="flex gap-3">
              <div className="flex flex-col items-center">
                <div className="w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-black text-white shrink-0" style={{ background: color }}>{n}</div>
                {i < arr.length - 1 && <div className="w-px flex-1 my-1" style={{ background: color, opacity: 0.2 }} />}
              </div>
              <div className="pb-3 flex-1">
                <div className="flex items-center gap-2 mb-0.5">
                  <span className="text-[10px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded" style={{ background: `${color}18`, color }}>{who}</span>
                  <p className="text-sm font-semibold text-(--text-primary)">{text}</p>
                </div>
                <p className="text-[11px] text-(--text-muted) font-mono">{sub}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <PaymentReceiptsPanel onApproved={loadAll} />

      <SingleLicensePanel />

      <BulkLicensePanel />

    </motion.div>
  )
}

// ══════════════════════════════════════════════════════════════════════════════
// SİSTEM
// ══════════════════════════════════════════════════════════════════════════════

function SystemTab() {
  const [result, setResult] = useState<ImportResult | null>(null)
  const [confirming, setConfirming] = useState<string | null>(null)
  const [newPass, setNewPass] = useState('')
  const [newPass2, setNewPass2] = useState('')
  const [passMsg, setPassMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [savingPass, setSavingPass] = useState(false)

  async function handleChangePassword() {
    if (!newPass || newPass.length < 6) { setPassMsg({ ok: false, text: 'En az 6 karakter gerekli' }); return }
    if (newPass !== newPass2) { setPassMsg({ ok: false, text: 'Şifreler eşleşmiyor' }); return }
    setSavingPass(true); setPassMsg(null)
    try {
      const hash = await hashStr(newPass)
      await setSetting('adminPasswordHash', hash)
      setPassMsg({ ok: true, text: 'Şifre güncellendi ✓' })
      setNewPass(''); setNewPass2('')
    } catch (err) {
      setPassMsg({ ok: false, text: `Hata: ${err instanceof Error ? err.message : 'Bilinmeyen'}` })
    }
    setSavingPass(false)
  }

  async function dangerousAction(key: string, action: () => Promise<void>) {
    if (confirming !== key) { setConfirming(key); return }
    setConfirming(null); setResult(null)
    try { await action(); setResult({ success: true, message: 'İşlem tamamlandı' }) }
    catch (err) { setResult({ success: false, message: `Hata: ${err instanceof Error ? err.message : 'Bilinmeyen'}` }) }
  }

  const dangerActions = [
    {
      key: 'clear-questions', label: 'Tüm Soruları Sil', desc: 'Veritabanındaki tüm soru kayıtlarını kaldırır',
      action: async () => { const { error } = await sb.from('questions').delete().neq('id', ''); if (error) throw new Error(error.message) },
    },
    {
      key: 'clear-curriculum', label: 'Müfredatı Sil', desc: 'subjects, units ve topics tablolarını temizler',
      action: async () => {
        for (const t of ['topics', 'units', 'subjects']) {
          const { error } = await sb.from(t).delete().neq('id', ''); if (error) throw new Error(error.message)
        }
      },
    },
    {
      key: 'clear-sessions', label: 'Quiz Oturumlarını Sil', desc: 'Tüm öğrencilerin quiz geçmişini siler',
      action: async () => { const { error } = await sb.from('quiz_sessions').delete().neq('id', ''); if (error) throw new Error(error.message) },
    },
  ]

  const infoInputCls = 'w-full px-3 py-2 rounded-xl bg-(--bg-subtle) border border-(--border-default) text-(--text-primary) text-sm outline-none focus:border-indigo-400 transition-colors'

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>
      <div className="mb-6">
        <h2 className="text-lg font-black text-(--text-primary)">Sistem</h2>
        <p className="text-sm text-(--text-muted) mt-0.5">Altyapı ve güvenlik ayarları</p>
      </div>

      {/* Info kartlar */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-7">
        <div className="rounded-2xl border border-(--border-default) bg-(--bg-surface) p-4">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: '#3ecf8e22' }}>
              <Database size={13} style={{ color: '#3ecf8e' }} />
            </div>
            <p className="text-sm font-bold text-(--text-primary)">Supabase</p>
            <span className="ml-auto text-[10px] font-bold px-2 py-0.5 rounded-full text-emerald-700 bg-emerald-50">Bağlı</span>
          </div>
          <p className="text-[11px] font-mono text-(--text-muted) break-all leading-relaxed bg-(--bg-subtle) rounded-lg px-3 py-2">
            {import.meta.env.VITE_SUPABASE_URL ?? '—'}
          </p>
        </div>
        <div className="rounded-2xl border border-(--border-default) bg-(--bg-surface) p-4">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-7 h-7 rounded-lg flex items-center justify-center bg-emerald-50">
              <CheckCircle2 size={13} className="text-emerald-600" />
            </div>
            <p className="text-sm font-bold text-(--text-primary)">Row Level Security</p>
            <span className="ml-auto text-[10px] font-bold px-2 py-0.5 rounded-full text-emerald-700 bg-emerald-50">Aktif</span>
          </div>
          <p className="text-[11px] text-(--text-muted) leading-relaxed">
            Anon key ile tüm uygulama tablolarına erişim açık. Supabase Auth entegrasyonunda kişisel politikalar devreye alınacak.
          </p>
        </div>
      </div>

      {/* RLS Düzeltmesi — Öğrenci Görünürlüğü */}
      <div className="rounded-2xl border border-amber-200 bg-amber-50 dark:bg-amber-950/20 dark:border-amber-800 overflow-hidden mb-7">
        <div className="flex items-center gap-3 px-5 py-4 border-b border-amber-200 dark:border-amber-800">
          <div className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 bg-amber-100 dark:bg-amber-900/40">
            <Database size={15} className="text-amber-600" />
          </div>
          <div>
            <p className="text-sm font-bold text-(--text-primary)">Öğrenci Görünürlük Düzeltmesi</p>
            <p className="text-[11px] text-amber-700 dark:text-amber-400">Eğer öğrenciler admin panelinde gözükmüyorsa bu SQL'i çalıştır</p>
          </div>
        </div>
        <div className="p-5">
          <p className="text-[11px] text-(--text-muted) mb-3 leading-relaxed">
            <strong>Sorun:</strong> <code>students_owner</code> RLS policy'si admin sorgusunu da kısıtlıyor.
            Aşağıdaki SQL'i Supabase Dashboard → SQL Editor'de çalıştır:
          </p>
          <pre className="text-[11px] font-mono bg-(--bg-subtle) rounded-xl p-4 overflow-x-auto text-(--text-primary) leading-relaxed select-all border border-(--border-default)">{`-- Tüm öğrenci verilerini admin panelinde okuma izni
DROP POLICY IF EXISTS "students_read_all" ON public.students;
CREATE POLICY "students_read_all"
  ON public.students FOR SELECT USING (true);

DROP POLICY IF EXISTS "student_stats_read_all" ON public.student_stats;
CREATE POLICY "student_stats_read_all"
  ON public.student_stats FOR SELECT USING (true);

DROP POLICY IF EXISTS "mistake_records_read_all" ON public.mistake_records;
CREATE POLICY "mistake_records_read_all"
  ON public.mistake_records FOR SELECT USING (true);

DROP POLICY IF EXISTS "favorite_questions_read_all" ON public.favorite_questions;
CREATE POLICY "favorite_questions_read_all"
  ON public.favorite_questions FOR SELECT USING (true);

DROP POLICY IF EXISTS "student_achievements_read_all" ON public.student_achievements;
CREATE POLICY "student_achievements_read_all"
  ON public.student_achievements FOR SELECT USING (true);

DROP POLICY IF EXISTS "xp_log_read_all" ON public.xp_log;
CREATE POLICY "xp_log_read_all"
  ON public.xp_log FOR SELECT USING (true);

DROP POLICY IF EXISTS "quiz_sessions_read_all" ON public.quiz_sessions;
CREATE POLICY "quiz_sessions_read_all"
  ON public.quiz_sessions FOR SELECT USING (true);`}</pre>
          <p className="text-[10px] text-(--text-faint) mt-3">
            Bu policy yalnızca okuma (SELECT) izni verir. Yazma/silme işlemleri yine sahip doğrulamasına tabi kalır.
          </p>
        </div>
      </div>

      {/* Güvenlik — Şifre Değiştir */}
      <div className="rounded-2xl border border-(--border-default) bg-(--bg-surface) overflow-hidden mb-7">
        <div className="flex items-center gap-3 px-5 py-4 border-b border-(--border-subtle)" style={{ background: 'rgba(99,102,241,.04)' }}>
          <div className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0" style={{ background: 'rgba(99,102,241,.12)' }}>
            <Lock size={15} style={{ color: '#6366f1' }} />
          </div>
          <div>
            <p className="text-sm font-bold text-(--text-primary)">Admin Şifresi</p>
            <p className="text-[11px] text-(--text-muted)">Varsayılan: admin1234 · Değiştirmeniz önerilir</p>
          </div>
        </div>
        <div className="p-5 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-(--text-muted) mb-1">Yeni Şifre</label>
              <input type="password" value={newPass} onChange={e => setNewPass(e.target.value)}
                placeholder="En az 6 karakter" className={infoInputCls} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-(--text-muted) mb-1">Tekrar</label>
              <input type="password" value={newPass2} onChange={e => setNewPass2(e.target.value)}
                placeholder="Şifreyi tekrarla" className={infoInputCls} />
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button onClick={handleChangePassword} disabled={savingPass || !newPass || !newPass2}
              className="flex items-center gap-2 px-4 py-2 rounded-xl font-bold text-sm text-white disabled:opacity-40 transition-all"
              style={{ background: '#6366f1' }}>
              {savingPass ? <RefreshCw size={13} className="animate-spin" /> : <CheckCircle2 size={13} />}
              {savingPass ? 'Kaydediliyor…' : 'Şifreyi Güncelle'}
            </button>
            {passMsg && (
              <span className={`text-sm font-semibold flex items-center gap-1 ${passMsg.ok ? 'text-emerald-600' : 'text-red-500'}`}>
                {passMsg.ok ? <CheckCircle2 size={13} /> : <XCircle size={13} />} {passMsg.text}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Danger zone */}
      <div className="rounded-2xl border-2 border-red-200 bg-red-50/40 overflow-hidden">
        <div className="flex items-center gap-2 px-4 py-3 border-b border-red-200">
          <AlertTriangle size={13} className="text-red-500" />
          <p className="text-xs font-black text-red-600 uppercase tracking-widest">Tehlikeli İşlemler</p>
          <p className="ml-auto text-[10px] text-red-400">Geri alınamaz</p>
        </div>
        <div className="divide-y divide-red-100">
          {dangerActions.map(({ key, label, desc, action }) => (
            <div key={key} className={cn('flex items-center gap-3 px-4 py-3.5 transition-colors', confirming === key && 'bg-red-50')}>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-(--text-primary)">{label}</p>
                <p className="text-[11px] text-(--text-muted) mt-0.5">{desc}</p>
                <AnimatePresence>
                  {confirming === key && (
                    <motion.p initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
                      className="text-xs text-red-600 font-bold mt-1">
                      ⚠ Bu işlem geri alınamaz. Onaylamak için tekrar tıkla.
                    </motion.p>
                  )}
                </AnimatePresence>
              </div>
              <button onClick={() => dangerousAction(key, action)}
                className={cn('flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl font-bold text-sm transition-all shrink-0',
                  confirming === key ? 'bg-red-600 text-white hover:bg-red-700' : 'border border-red-200 text-red-600 hover:bg-red-50')}>
                <Trash2 size={12} /> {confirming === key ? 'Onayla' : 'Sil'}
              </button>
            </div>
          ))}
        </div>
      </div>

      <AnimatePresence>
        {result && (
          <motion.div initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            className={`mt-4 p-3.5 rounded-xl text-sm font-semibold flex items-center gap-2 border ${
              result.success ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-red-50 text-red-700 border-red-200'
            }`}>
            {result.success ? <CheckCircle2 size={15} /> : <XCircle size={15} />}
            {result.message}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

function ReportsTab() {
  const [reports, setReports] = useState<QuestionReport[]>(() => getQuestionReports())
  const [filter, setFilter] = useState<'active' | 'archived' | 'all'>('active')
  const [loadingReports, setLoadingReports] = useState(true)

  async function refreshReports() {
    setLoadingReports(true)
    try {
      const list = await fetchQuestionReports()
      setReports(list)
    } finally {
      setLoadingReports(false)
    }
  }

  useEffect(() => {
    void refreshReports()
  }, [])

  function handleStatus(id: string, status: QuestionReport['status']) {
    setReports(updateQuestionReportStatus(id, status))
  }

  function handleDelete(id: string) {
    setReports(deleteQuestionReport(id))
  }

  const filteredReports = reports.filter((r) => {
    if (filter === 'archived') return r.status === 'archived'
    if (filter === 'active') return r.status !== 'archived'
    return true
  })

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-2xl border border-white/10 bg-white/[0.03]">
          <p className="text-xs text-white/50">Taranan Soru Havuzu</p>
          <p className="text-2xl font-black text-white mt-1 tabular-nums">{QUARANTINE_SUMMARY.totalScanned}</p>
        </div>
        <div className="p-4 rounded-2xl border border-amber-500/25 bg-amber-500/[0.06]">
          <p className="text-xs text-amber-300/80">Otomatik Karantina</p>
          <p className="text-2xl font-black text-amber-300 mt-1 tabular-nums">{QUARANTINE_SUMMARY.quarantinedCount}</p>
        </div>
        <div className="p-4 rounded-2xl border border-rose-500/25 bg-rose-500/[0.06]">
          <p className="text-xs text-rose-300/80">Açık Öğrenci Bildirimi</p>
          <p className="text-2xl font-black text-rose-300 mt-1 tabular-nums">
            {reports.filter((r) => r.status === 'open').length}
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <h3 className="font-bold text-white text-sm">Bildirilen Sorular Kuyruğu ({filteredReports.length})</h3>
            <button
              type="button"
              onClick={refreshReports}
              className="p-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-white/70"
              title="Buluttan yenile"
            >
              <RefreshCw size={12} className={loadingReports ? 'animate-spin' : ''} />
            </button>
          </div>
          <div className="flex gap-1.5">
            {([
              { id: 'active', label: 'Aktif' },
              { id: 'archived', label: `Arşiv (${reports.filter((r) => r.status === 'archived').length})` },
              { id: 'all', label: 'Tümü' },
            ] as const).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                className={cn(
                  'px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors',
                  filter === f.id ? 'bg-indigo-600 text-white' : 'bg-white/10 text-white/60 hover:text-white'
                )}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
        {filteredReports.length === 0 ? (
          <p className="text-xs text-white/45 py-6 text-center">Bu görünümde bildirilen soru yok.</p>
        ) : (
          <div className="space-y-2.5">
            {filteredReports.map((r) => (
              <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl border border-white/10 bg-white/[0.02]">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono font-bold text-indigo-300">{r.questionId}</span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/10 text-white/70 uppercase">{r.subjectCode}</span>
                    <span className={cn(
                      'text-[10px] px-2 py-0.5 rounded-full font-bold',
                      r.status === 'open' && 'bg-rose-500/20 text-rose-300',
                      r.status === 'quarantined' && 'bg-amber-500/20 text-amber-300',
                      r.status === 'resolved' && 'bg-emerald-500/20 text-emerald-300',
                      r.status === 'archived' && 'bg-slate-500/20 text-slate-300',
                    )}>
                      {r.status === 'open'
                        ? 'Açık'
                        : r.status === 'quarantined'
                          ? 'Karantina'
                          : r.status === 'resolved'
                            ? 'Çözüldü'
                            : 'Arşiv'}
                    </span>
                  </div>
                  <p className="text-xs text-white/70 mt-1">{REPORT_REASON_LABELS[r.reason]}</p>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    onClick={() => handleStatus(r.id, 'quarantined')}
                    className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-amber-500/15 text-amber-300 hover:bg-amber-500/25"
                  >
                    Karantina
                  </button>
                  <button
                    onClick={() => handleStatus(r.id, 'resolved')}
                    className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25"
                  >
                    Çözüldü
                  </button>
                  <button
                    onClick={() => handleStatus(r.id, r.status === 'archived' ? 'open' : 'archived')}
                    className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-white/10 text-white/80 hover:bg-white/15 inline-flex items-center gap-1"
                  >
                    <Archive size={12} />
                    {r.status === 'archived' ? 'Arşivden Çıkar' : 'Arşivle'}
                  </button>
                  <button
                    onClick={() => handleDelete(r.id)}
                    className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-rose-500/15 text-rose-300 hover:bg-rose-500/25 inline-flex items-center gap-1"
                  >
                    <Trash2 size={12} />
                    Sil
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      <QuarantineRescuePanel />
    </motion.div>
  )
}

// ══════════════════════════════════════════════════════════════════════════════
// HAFTALIK CANLI PROVA YÖNETİMİ
// ══════════════════════════════════════════════════════════════════════════════

function RehearsalTab() {
  const winState = getRehearsalWindowState()
  const [selectedWeek, setSelectedWeek] = useState(winState.weekKey)
  const [weeks, setWeeks] = useState<string[]>([winState.weekKey])
  const [loading, setLoading] = useState(true)
  const [rows, setRows] = useState<Array<{
    id: string
    studentId: string
    studentName: string
    netScore: number
    correct: number
    wrong: number
    empty: number
    accuracy: number
    createdAt: string
    subjectResults: Array<{ subjectCode: string; net: number }>
  }>>([])

  useEffect(() => {
    loadWeeks()
  }, [])

  useEffect(() => {
    loadWeekResults(selectedWeek)
  }, [selectedWeek])

  async function loadWeeks() {
    try {
      const { data } = await sb
        .from('exam_definitions')
        .select('id')
        .ilike('id', 'lgs-rehearsal-%')
      const found = ((data ?? []) as Array<{ id: string }>)
        .map((d) => d.id.replace('lgs-rehearsal-', ''))
        .filter(Boolean)
      const merged = Array.from(new Set([winState.weekKey, ...found])).sort().reverse()
      setWeeks(merged)
    } catch { /* ignore */ }
  }

  async function loadWeekResults(weekKey: string) {
    setLoading(true)
    try {
      const examId = `lgs-rehearsal-${weekKey}`
      const [{ data: resRows }, { data: stuRows }] = await Promise.all([
        sb
          .from('exam_results')
          .select('id, student_id, net_score, correct, wrong, empty, accuracy_percent, subject_results, created_at')
          .eq('exam_definition_id', examId)
          .order('net_score', { ascending: false }),
        sb.from('students').select('id, name'),
      ])
      const nameMap = new Map<string, string>()
      for (const s of ((stuRows ?? []) as Array<{ id: string; name: string }>)) {
        nameMap.set(s.id, s.name)
      }
      const mapped = ((resRows ?? []) as Array<Record<string, unknown>>).map((r) => ({
        id: String(r.id),
        studentId: String(r.student_id),
        studentName: nameMap.get(String(r.student_id)) ?? `Öğrenci (${String(r.student_id).slice(0, 6)})`,
        netScore: Number(r.net_score ?? 0),
        correct: Number(r.correct ?? 0),
        wrong: Number(r.wrong ?? 0),
        empty: Number(r.empty ?? 0),
        accuracy: Number(r.accuracy_percent ?? 0),
        createdAt: r.created_at
          ? new Date(String(r.created_at)).toLocaleString('tr-TR', { dateStyle: 'short', timeStyle: 'short' })
          : '—',
        subjectResults: (r.subject_results as Array<{ subjectCode: string; net: number }>) ?? [],
      }))
      setRows(mapped)
    } catch {
      setRows([])
    } finally {
      setLoading(false)
    }
  }

  const total = rows.length
  const avgNet = total > 0 ? rows.reduce((s, r) => s + r.netScore, 0) / total : 0
  const topNet = total > 0 ? Math.max(...rows.map((r) => r.netScore)) : 0
  const avgAcc = total > 0 ? Math.round(rows.reduce((s, r) => s + r.accuracy, 0) / total) : 0

  const subjectAvgMap: Record<string, number> = {}
  const subjectCounts: Record<string, number> = {}
  for (const r of rows) {
    for (const sr of r.subjectResults) {
      subjectAvgMap[sr.subjectCode] = (subjectAvgMap[sr.subjectCode] ?? 0) + Number(sr.net ?? 0)
      subjectCounts[sr.subjectCode] = (subjectCounts[sr.subjectCode] ?? 0) + 1
    }
  }

  const phaseLabel =
    winState.phase === 'waiting_room'
      ? '09:15 Bekleme Salonu Açık'
      : winState.phase === 'live_open'
        ? '09:30 Canlı Prova Aktif'
        : winState.phase === 'late_locked'
          ? '09:40 Geç Kalma Kilidi Aktif'
          : 'Sonraki Pazar 09:30 Bekleniyor'

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      className="space-y-5 max-w-5xl mx-auto"
    >
      {/* Top banner */}
      <div className="rounded-2xl border border-rose-500/25 bg-gradient-to-r from-rose-500/10 via-indigo-500/10 to-slate-900/60 p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-rose-500/20 text-rose-300">
              {phaseLabel}
            </span>
            <span className="text-[11px] font-mono text-white/50">Europe/Istanbul</span>
          </div>
          <h2 className="text-lg font-black text-white">Haftalık Canlı LGS Prova Yönetimi</h2>
          <p className="text-xs text-white/55 mt-0.5">
            Pazar 09:30 oturumuna katılan öğrenciler, net ortalamaları ve ders bazlı dağılım.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedWeek}
            onChange={(e) => setSelectedWeek(e.target.value)}
            className="px-3 py-2 rounded-xl bg-slate-900/80 border border-white/15 text-xs font-bold text-white outline-none"
          >
            {weeks.map((w) => (
              <option key={w} value={w}>
                Hafta: {w}
              </option>
            ))}
          </select>
          {rows.length > 0 && (
            <>
              <button
                type="button"
                onClick={() => {
                  const header = ['Sira', 'Ogrenci', 'Net', 'Dogru', 'Yanlis', 'Bos', 'Basari %', 'Tarih']
                  const csvRows = rows.map((r, i) => [
                    String(i + 1),
                    r.studentName,
                    r.netScore.toFixed(2),
                    String(r.correct),
                    String(r.wrong),
                    String(r.empty),
                    String(r.accuracy),
                    r.createdAt,
                  ])
                  const csv =
                    '\uFEFF' +
                    [header, ...csvRows]
                      .map((row) => row.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))
                      .join('\n')
                  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
                  const url = URL.createObjectURL(blob)
                  const a = document.createElement('a')
                  a.href = url
                  a.download = `lgs-rota-prova-${selectedWeek}.csv`
                  a.click()
                  URL.revokeObjectURL(url)
                }}
                className="px-3 py-2 rounded-xl bg-emerald-600/80 hover:bg-emerald-600 text-xs font-bold text-white flex items-center gap-1.5 transition-colors"
              >
                <Download size={13} />
                CSV İndir
              </button>
              <button
                type="button"
                onClick={async () => {
                  const sentWeeks = await getSetting<string[]>('rehearsal_awards_sent', [])
                  if (Array.isArray(sentWeeks) && sentWeeks.includes(selectedWeek)) {
                    alert(`${selectedWeek} haftasının ilk 3 ödülleri zaten dağıtıldı.`)
                    return
                  }
                  const top3 = rows.slice(0, 3)
                  const xpRewards = [250, 150, 100]
                  for (let i = 0; i < top3.length; i++) {
                    const st = top3[i]
                    const bonus = xpRewards[i] ?? 100
                    try {
                      await sb.from('xp_log').insert({
                        student_id: st.studentId,
                        amount: bonus,
                        source: 'bonus',
                        description: `${selectedWeek} Canlı Prova ${i + 1}. sıra ödülü`,
                      })
                      const { data: stu } = await sb.from('students').select('xp').eq('id', st.studentId).maybeSingle()
                      if (stu) {
                        await sb.from('students').update({ xp: Number(stu.xp ?? 0) + bonus }).eq('id', st.studentId)
                      }
                    } catch { /* continue */ }
                  }
                  await setSetting('rehearsal_awards_sent', [...(Array.isArray(sentWeeks) ? sentWeeks : []), selectedWeek])
                  await logAdminAction('Canlı Prova Ödülü', `${selectedWeek} haftası ilk ${top3.length} öğrenciye XP dağıtıldı`)
                  alert(`İlk ${top3.length} öğrenciye bonus XP dağıtıldı!`)
                }}
                className="px-3 py-2 rounded-xl bg-amber-600/80 hover:bg-amber-600 text-xs font-bold text-white flex items-center gap-1.5 transition-colors"
              >
                <Trophy size={13} />
                İlk 3&apos;e Ödül Dağıt
              </button>
            </>
          )}
          <button
            onClick={() => loadWeekResults(selectedWeek)}
            className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-bold text-white flex items-center gap-1.5 transition-colors"
          >
            <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
            Yenile
          </button>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-4 rounded-2xl border border-white/10 bg-white/[0.03]">
          <p className="text-xs text-white/50">Toplam Katılımcı</p>
          <p className="text-2xl font-black text-white mt-1 tabular-nums">{total}</p>
        </div>
        <div className="p-4 rounded-2xl border border-indigo-500/25 bg-indigo-500/[0.07]">
          <p className="text-xs text-indigo-300/80">Oturum Ortalama Net</p>
          <p className="text-2xl font-black text-indigo-300 mt-1 tabular-nums">{avgNet.toFixed(2)}</p>
        </div>
        <div className="p-4 rounded-2xl border border-emerald-500/25 bg-emerald-500/[0.07]">
          <p className="text-xs text-emerald-300/80">En Yüksek Net</p>
          <p className="text-2xl font-black text-emerald-300 mt-1 tabular-nums">{topNet.toFixed(2)}</p>
        </div>
        <div className="p-4 rounded-2xl border border-amber-500/25 bg-amber-500/[0.07]">
          <p className="text-xs text-amber-300/80">Ortalama Doğruluk</p>
          <p className="text-2xl font-black text-amber-300 mt-1 tabular-nums">%{avgAcc}</p>
        </div>
      </div>

      {/* Ders bazlı ortalamalar */}
      {Object.keys(subjectAvgMap).length > 0 && (
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
          <h3 className="font-bold text-white text-sm mb-3">Ders Bazlı Türkiye Prova Ortalamaları</h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
            {Object.entries(subjectAvgMap).map(([code, sum]) => {
              const avg = sum / Math.max(1, subjectCounts[code] ?? 1)
              return (
                <div key={code} className="rounded-xl border border-white/10 bg-white/[0.02] p-3 text-center">
                  <p className="text-[11px] uppercase font-bold text-white/50">{code}</p>
                  <p className="text-lg font-black text-white mt-1 tabular-nums">{avg.toFixed(2)}</p>
                  <p className="text-[10px] text-white/35">Ort. Net</p>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Katılımcı listesi */}
      <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
        <h3 className="font-bold text-white text-sm mb-3">Katılımcı Sıralama Listesi</h3>
        {loading ? (
          <p className="text-xs text-white/45 py-8 text-center">Katılımcı verileri yükleniyor...</p>
        ) : rows.length === 0 ? (
          <p className="text-xs text-white/45 py-8 text-center">
            Bu hafta ({selectedWeek}) için henüz canlı prova katılımı kaydedilmemiş.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/10 text-white/45">
                  <th className="py-2 pr-3">Sıra</th>
                  <th className="py-2 pr-3">Öğrenci</th>
                  <th className="py-2 pr-3">Net</th>
                  <th className="py-2 pr-3">D / Y / B</th>
                  <th className="py-2 pr-3">Doğruluk</th>
                  <th className="py-2">Tarih</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {rows.map((r, idx) => (
                  <tr key={r.id} className="hover:bg-white/[0.02]">
                    <td className="py-2.5 pr-3 font-black text-amber-300 tabular-nums">#{idx + 1}</td>
                    <td className="py-2.5 pr-3 font-bold text-white">{r.studentName}</td>
                    <td className="py-2.5 pr-3 font-black text-indigo-300 tabular-nums">{r.netScore.toFixed(2)}</td>
                    <td className="py-2.5 pr-3 text-white/75 tabular-nums">
                      {r.correct}D / {r.wrong}Y / {r.empty}B
                    </td>
                    <td className="py-2.5 pr-3 font-semibold text-emerald-300 tabular-nums">%{r.accuracy}</td>
                    <td className="py-2.5 text-white/45 tabular-nums">{r.createdAt}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </motion.div>
  )
}

// ══════════════════════════════════════════════════════════════════════════════
// GELEN KUTUSU & E-POSTA YÖNETİMİ
// ══════════════════════════════════════════════════════════════════════════════

function InboxTab() {
  const [items, setItems] = useState<SupportMessage[]>([])
  const [loading, setLoading] = useState(true)
  const [inboxFilter, setInboxFilter] = useState<'active' | 'archived' | 'all'>('active')
  const [replyById, setReplyById] = useState<Record<string, string>>({})
  const [sendingId, setSendingId] = useState<string | null>(null)
  const [composeTo, setComposeTo] = useState('')
  const [composeSubject, setComposeSubject] = useState('')
  const [composeBody, setComposeBody] = useState('')
  const [composeNotice, setComposeNotice] = useState<string | null>(null)

  useEffect(() => {
    loadInbox()
  }, [])

  async function loadInbox() {
    setLoading(true)
    try {
      const list = await fetchSupportInbox()
      setItems(list)
    } catch {
      setItems([])
    } finally {
      setLoading(false)
    }
  }

  async function handleReply(msg: SupportMessage) {
    const text = (replyById[msg.id] ?? '').trim()
    if (!text || !msg.senderEmail || sendingId) return
    setSendingId(msg.id)
    const res = await sendAdminEmailReply({
      id: msg.id,
      toEmail: msg.senderEmail,
      toName: msg.senderName,
      subject: `Re: ${msg.subject}`,
      message: text,
    })
    setSendingId(null)
    if (res.ok) {
      setReplyById((prev) => ({ ...prev, [msg.id]: '' }))
      await loadInbox()
    } else {
      setComposeNotice(res.error || 'Yanıt gönderilemedi.')
    }
  }

  async function handleCompose(e: React.FormEvent) {
    e.preventDefault()
    if (!composeTo.trim() || !composeBody.trim()) return
    setSendingId('compose')
    setComposeNotice(null)
    const res = await sendAdminEmailReply({
      toEmail: composeTo.trim(),
      subject: composeSubject.trim() || 'LGS Rota Bilgilendirme',
      message: composeBody.trim(),
    })
    setSendingId(null)
    if (res.ok) {
      setComposeNotice(`E-posta gönderildi (${composeTo.trim()})`)
      setComposeTo('')
      setComposeSubject('')
      setComposeBody('')
    } else {
      setComposeNotice(res.error || 'E-posta gönderilemedi.')
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      className="space-y-5 max-w-5xl mx-auto"
    >
      {/* Hedefli Uygulama İçi Bildirim Gönderici */}
      <BroadcastNotificationPanel />

      {/* Yeni E-posta Gönderme Kutusu */}
      <div className="rounded-2xl border border-cyan-500/25 bg-gradient-to-r from-cyan-500/10 via-indigo-500/10 to-slate-900/60 p-5">
        <div className="flex items-center justify-between gap-3 mb-3">
          <div>
            <h2 className="text-base font-black text-white">Yeni E-posta Gönder (info@lgsrota.com.tr)</h2>
            <p className="text-xs text-white/55">
              Cloudflare Email Sending üzerinden öğrenci veya velilere doğrudan e-posta gönderin.
            </p>
          </div>
          <button
            onClick={loadInbox}
            className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-bold text-white flex items-center gap-1.5"
          >
            <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
            Yenile
          </button>
        </div>

        <form onSubmit={handleCompose} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="email"
              value={composeTo}
              onChange={(e) => setComposeTo(e.target.value)}
              placeholder="Alıcı e-posta (ornek@mail.com)"
              className="px-3 py-2 rounded-xl bg-slate-900/70 border border-white/15 text-xs text-white outline-none focus:border-cyan-400"
            />
            <input
              type="text"
              value={composeSubject}
              onChange={(e) => setComposeSubject(e.target.value)}
              placeholder="Konu"
              className="px-3 py-2 rounded-xl bg-slate-900/70 border border-white/15 text-xs text-white outline-none focus:border-cyan-400"
            />
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={composeBody}
              onChange={(e) => setComposeBody(e.target.value)}
              placeholder="Mesaj içeriği..."
              className="flex-1 px-3 py-2 rounded-xl bg-slate-900/70 border border-white/15 text-xs text-white outline-none focus:border-cyan-400"
            />
            <button
              type="submit"
              disabled={sendingId === 'compose'}
              className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold flex items-center gap-1.5 shrink-0 disabled:opacity-50"
            >
              <Send size={13} />
              Gönder
            </button>
          </div>
          {composeNotice && <p className="text-xs text-cyan-300 font-semibold">{composeNotice}</p>}
        </form>
      </div>

      {/* Gelen Kutusu Listesi */}
      <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h3 className="font-bold text-white text-sm">
            Gelen Mesajlar &amp; E-postalar ({items.length})
          </h3>
          <div className="flex gap-1.5">
            {([
              { id: 'active', label: `Aktif (${items.filter((m) => m.status !== 'archived').length})` },
              { id: 'archived', label: `Arşiv (${items.filter((m) => m.status === 'archived').length})` },
              { id: 'all', label: 'Tümü' },
            ] as const).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setInboxFilter(f.id)}
                className={cn(
                  'px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors',
                  inboxFilter === f.id ? 'bg-cyan-600 text-white' : 'bg-white/10 text-white/60 hover:text-white'
                )}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
        {loading ? (
          <p className="text-xs text-white/45 py-8 text-center">Gelen kutusu yükleniyor...</p>
        ) : items.filter((m) => (inboxFilter === 'archived' ? m.status === 'archived' : inboxFilter === 'active' ? m.status !== 'archived' : true)).length === 0 ? (
          <p className="text-xs text-white/45 py-8 text-center">
            Bu görünümde uygulama içi bildirim veya destek@lgsrota.com.tr e-postası yok.
          </p>
        ) : (
          <div className="space-y-3">
            {items
              .filter((m) =>
                inboxFilter === 'archived'
                  ? m.status === 'archived'
                  : inboxFilter === 'active'
                    ? m.status !== 'archived'
                    : true
              )
              .map((msg) => (
              <div key={msg.id} className="p-4 rounded-xl border border-white/10 bg-white/[0.02] space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={cn(
                      'text-[10px] px-2 py-0.5 rounded-full font-bold uppercase',
                      msg.source === 'email' ? 'bg-cyan-500/20 text-cyan-300' : 'bg-indigo-500/20 text-indigo-300'
                    )}>
                      {msg.source === 'email' ? 'E-posta' : 'Uygulama'}
                    </span>
                    <span className="text-xs font-bold text-white">{msg.senderName}</span>
                    {msg.senderEmail && (
                      <span className="text-[11px] font-mono text-white/50">&lt;{msg.senderEmail}&gt;</span>
                    )}
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/10 text-white/70">
                      {msg.category}
                    </span>
                  </div>
                  <span className={cn(
                    'text-[10px] px-2 py-0.5 rounded-full font-bold',
                    msg.status === 'open' && 'bg-amber-500/20 text-amber-300',
                    msg.status === 'replied' && 'bg-emerald-500/20 text-emerald-300',
                    msg.status === 'archived' && 'bg-slate-500/20 text-slate-300'
                  )}>
                    {msg.status === 'open' ? 'Açık' : msg.status === 'replied' ? 'Yanıtlandı' : 'Arşiv'}
                  </span>
                </div>

                <div>
                  <p className="text-xs font-bold text-white/90">{msg.subject}</p>
                  <p className="text-xs text-white/70 mt-1 whitespace-pre-line">{msg.body}</p>
                </div>

                {msg.replyText && (
                  <div className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-200">
                    <strong>Gönderilen Yanıt:</strong> {msg.replyText}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {msg.senderEmail && (
                    <>
                      <input
                        type="text"
                        value={replyById[msg.id] ?? ''}
                        onChange={(e) => setReplyById((p) => ({ ...p, [msg.id]: e.target.value }))}
                        placeholder="E-posta yanıtı yaz..."
                        className="flex-1 min-w-[200px] px-3 py-1.5 rounded-lg bg-slate-900/70 border border-white/15 text-xs text-white outline-none"
                      />
                      <button
                        onClick={() => handleReply(msg)}
                        disabled={sendingId === msg.id || !(replyById[msg.id] ?? '').trim()}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold disabled:opacity-50"
                      >
                        {sendingId === msg.id ? 'Gönderiliyor...' : 'E-posta ile Yanıtla'}
                      </button>
                    </>
                  )}
                  <button
                    onClick={async () => {
                      await updateSupportMessageStatus(
                        msg.id,
                        msg.status === 'archived' ? 'open' : 'archived'
                      )
                      loadInbox()
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs text-white/80 inline-flex items-center gap-1"
                  >
                    <Archive size={12} />
                    {msg.status === 'archived' ? 'Arşivden Çıkar' : 'Arşivle'}
                  </button>
                  <button
                    onClick={async () => {
                      await deleteSupportMessage(msg.id)
                      setItems((prev) => prev.filter((x) => x.id !== msg.id))
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-xs font-semibold text-rose-300 inline-flex items-center gap-1"
                  >
                    <Trash2 size={12} />
                    Sil
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </motion.div>
  )
}

// ══════════════════════════════════════════════════════════════════════════════
// AYARLAR & ADMİN YÖNETİMİ SEKMESİ
// ══════════════════════════════════════════════════════════════════════════════

function SettingsTab() {
  const [admins, setAdmins] = useState<AdminAccount[]>([])
  const [loadingAdmins, setLoadingAdmins] = useState(true)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [adminMsg, setAdminMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [savingAdmin, setSavingAdmin] = useState(false)

  const [siteTitle, setSiteTitle] = useState('LGS Rota')
  const [supportEmail, setSupportEmail] = useState('destek@lgsrota.com.tr')
  const [announcementBanner, setAnnouncementBanner] = useState('')
  const [maintenanceMode, setMaintenanceMode] = useState(false)
  const [rehearsalEnabled, setRehearsalEnabled] = useState(true)
  const [savingGeneral, setSavingGeneral] = useState(false)
  const [generalMsg, setGeneralMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [auditLog, setAuditLog] = useState<AdminAuditEntry[]>([])
  const [bankName, setBankName] = useState('')
  const [accountHolder, setAccountHolder] = useState('')
  const [iban, setIban] = useState('')
  const [bankNote, setBankNote] = useState('Açıklamaya öğrenci ad soyad ve e-posta adresini yazınız.')
  const [savingBank, setSavingBank] = useState(false)
  const [bankMsg, setBankMsg] = useState<{ ok: boolean; text: string } | null>(null)

  async function refreshAudit() {
    const logs = await fetchAdminAuditLog()
    setAuditLog(logs)
  }

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const [list, title, sEmail, banner, maint, reh, logs, bank] = await Promise.all([
          getSetting<AdminAccount[]>('adminUsers', []),
          getSetting<string>('siteTitle', 'LGS Rota'),
          getSetting<string>('supportEmail', 'destek@lgsrota.com.tr'),
          getSetting<string>('announcementBanner', ''),
          getSetting<boolean>('maintenanceMode', false),
          getSetting<boolean>('rehearsalEnabled', true),
          fetchAdminAuditLog(),
          fetchBankAccountInfo(),
        ])
        if (cancelled) return
        setAdmins(Array.isArray(list) ? list : [])
        setSiteTitle(title || 'LGS Rota')
        setSupportEmail(sEmail || 'destek@lgsrota.com.tr')
        setAnnouncementBanner(banner || '')
        setMaintenanceMode(Boolean(maint))
        setRehearsalEnabled(reh !== false)
        setAuditLog(logs)
        if (bank) {
          setBankName(bank.bankName)
          setAccountHolder(bank.accountHolder)
          setIban(bank.iban)
          setBankNote(bank.note ?? '')
        }
      } finally {
        if (!cancelled) setLoadingAdmins(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  async function handleAddAdmin(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim() || !email.trim() || password.length < 6) {
      setAdminMsg({ ok: false, text: 'Ad, e-posta ve en az 6 karakterli şifre zorunludur.' })
      return
    }
    if (admins.some((a) => a.email.toLowerCase() === email.trim().toLowerCase())) {
      setAdminMsg({ ok: false, text: 'Bu e-posta ile kayıtlı bir admin zaten var.' })
      return
    }
    setSavingAdmin(true)
    setAdminMsg(null)
    try {
      const passwordHash = await hashStr(password)
      const next: AdminAccount[] = [
        ...admins,
        {
          id: crypto.randomUUID(),
          name: name.trim(),
          email: email.trim().toLowerCase(),
          passwordHash,
          role: 'full_admin',
          createdAt: new Date().toISOString(),
        },
      ]
      await setSetting('adminUsers', next)
      setAdmins(next)
      await logAdminAction('Admin Eklendi', `${name.trim()} (${email.trim().toLowerCase()})`)
      await refreshAudit()
      setName('')
      setEmail('')
      setPassword('')
      setAdminMsg({ ok: true, text: 'Tam yetkili admin başarıyla eklendi.' })
    } catch (err) {
      setAdminMsg({ ok: false, text: err instanceof Error ? err.message : 'Admin eklenemedi' })
    } finally {
      setSavingAdmin(false)
    }
  }

  async function handleRemoveAdmin(id: string) {
    const removed = admins.find((a) => a.id === id)
    const next = admins.filter((a) => a.id !== id)
    await setSetting('adminUsers', next)
    setAdmins(next)
    if (removed) {
      await logAdminAction('Admin Çıkarıldı', `${removed.name} (${removed.email})`)
      await refreshAudit()
    }
    setAdminMsg({ ok: true, text: 'Admin yetkisi kaldırıldı.' })
  }

  async function handleSaveGeneral(e: React.FormEvent) {
    e.preventDefault()
    setSavingGeneral(true)
    setGeneralMsg(null)
    try {
      await Promise.all([
        setSetting('siteTitle', siteTitle.trim() || 'LGS Rota'),
        setSetting('supportEmail', supportEmail.trim() || 'destek@lgsrota.com.tr'),
        setSetting('announcementBanner', announcementBanner.trim()),
        setSetting('maintenanceMode', maintenanceMode),
        setSetting('rehearsalEnabled', rehearsalEnabled),
      ])
      await logAdminAction(
        'Ayarlar Güncellendi',
        `Bakım: ${maintenanceMode ? 'Açık' : 'Kapalı'}, Banner: ${announcementBanner.trim() ? 'Var' : 'Yok'}`
      )
      await refreshAudit()
      setGeneralMsg({ ok: true, text: 'Panel ve platform ayarları kaydedildi.' })
    } catch (err) {
      setGeneralMsg({ ok: false, text: err instanceof Error ? err.message : 'Kaydedilemedi' })
    } finally {
      setSavingGeneral(false)
    }
  }

  async function handleSaveBank(e: React.FormEvent) {
    e.preventDefault()
    if (!bankName.trim() || !accountHolder.trim() || !iban.trim()) {
      setBankMsg({ ok: false, text: 'Banka adı, hesap sahibi ve IBAN zorunludur.' })
      return
    }
    setSavingBank(true)
    setBankMsg(null)
    try {
      await saveBankAccountInfo({
        bankName: bankName.trim(),
        accountHolder: accountHolder.trim(),
        iban: iban.trim().toUpperCase(),
        note: bankNote.trim() || undefined,
      })
      await logAdminAction('Banka Hesabı Güncellendi', `${bankName.trim()} · ${iban.trim().slice(0, 10)}...`)
      await refreshAudit()
      setBankMsg({ ok: true, text: 'Banka hesap bilgileri kaydedildi.' })
    } catch (err) {
      setBankMsg({ ok: false, text: err instanceof Error ? err.message : 'Kaydedilemedi' })
    } finally {
      setSavingBank(false)
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      className="space-y-6 max-w-4xl mx-auto"
    >
      <div>
        <h2 className="text-lg font-black text-white">Ayarlar &amp; Admin Yönetimi</h2>
        <p className="text-xs text-white/55 mt-0.5">
          Tam yetkili yönetici hesaplarını yönetin ve genel platform ayarlarını yapılandırın.
        </p>
      </div>

      {/* Tam Yetkili Admin Ekleme / Çıkarma */}
      <div className="rounded-2xl border border-violet-500/25 bg-white/[0.03] p-5 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-violet-500/20 flex items-center justify-center">
              <UserPlus size={16} className="text-violet-300" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">Tam Yetkili Admin Hesapları</h3>
              <p className="text-[11px] text-white/50">
                Eklenen tüm adminler mevcut yönetici ile aynı tam yetkilere sahip olur ve şifreleriyle giriş yapabilir.
              </p>
            </div>
          </div>
          <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-violet-500/15 text-violet-300">
            {1 + admins.length} Aktif Admin
          </span>
        </div>

        {/* Ana Yönetici */}
        <div className="p-3 rounded-xl border border-emerald-500/25 bg-emerald-500/[0.06] flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold text-white">Ana Yönetici (Kurucu Hesap)</p>
            <p className="text-[11px] text-white/55">Sistem şifresi ile tam erişim</p>
          </div>
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300">
            Tam Yetkili · Sabit
          </span>
        </div>

        {/* Eklenen Adminler Listesi */}
        {loadingAdmins ? (
          <p className="text-xs text-white/45 py-2">Yöneticiler yükleniyor...</p>
        ) : admins.length === 0 ? (
          <p className="text-xs text-white/45 py-2">Henüz ek admin eklenmedi.</p>
        ) : (
          <div className="space-y-2">
            {admins.map((adm) => (
              <div
                key={adm.id}
                className="p-3 rounded-xl border border-white/10 bg-white/[0.02] flex flex-wrap items-center justify-between gap-3"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-white">{adm.name}</span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-violet-500/20 text-violet-300">
                      Tam Yetkili
                    </span>
                  </div>
                  <p className="text-[11px] font-mono text-white/55 mt-0.5">{adm.email}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleRemoveAdmin(adm.id)}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-rose-500/15 text-rose-300 hover:bg-rose-500/25 inline-flex items-center gap-1"
                >
                  <Trash2 size={12} />
                  Çıkar
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Yeni Admin Ekle Formu */}
        <form onSubmit={handleAddAdmin} className="pt-3 border-t border-white/10 space-y-3">
          <p className="text-xs font-bold text-white/80">Yeni Tam Yetkili Admin Ekle</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ad Soyad"
              className="px-3 py-2 rounded-xl bg-slate-900/70 border border-white/15 text-xs text-white outline-none focus:border-violet-400"
            />
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="E-posta adresi"
              className="px-3 py-2 rounded-xl bg-slate-900/70 border border-white/15 text-xs text-white outline-none focus:border-violet-400"
            />
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Giriş şifresi (min 6)"
              className="px-3 py-2 rounded-xl bg-slate-900/70 border border-white/15 text-xs text-white outline-none focus:border-violet-400"
            />
          </div>
          <div className="flex items-center justify-between gap-3">
            {adminMsg ? (
              <p className={cn('text-xs font-semibold', adminMsg.ok ? 'text-emerald-300' : 'text-rose-300')}>
                {adminMsg.text}
              </p>
            ) : (
              <span />
            )}
            <button
              type="submit"
              disabled={savingAdmin}
              className="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50"
            >
              <Plus size={14} />
              {savingAdmin ? 'Ekleniyor...' : 'Admin Ekle'}
            </button>
          </div>
        </form>
      </div>

      {/* Genel Panel & Platform Ayarları */}
      <form onSubmit={handleSaveGeneral} className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 space-y-4">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-indigo-500/20 flex items-center justify-center">
            <Settings2 size={16} className="text-indigo-300" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">Genel Platform Ayarları</h3>
            <p className="text-[11px] text-white/50">Marka adı, destek adresi, duyuru ve canlı prova kontrolü</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-bold text-white/60 mb-1">Platform Adı</label>
            <input
              type="text"
              value={siteTitle}
              onChange={(e) => setSiteTitle(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-900/70 border border-white/15 text-xs text-white outline-none focus:border-indigo-400"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-white/60 mb-1">Destek E-postası</label>
            <input
              type="email"
              value={supportEmail}
              onChange={(e) => setSupportEmail(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-900/70 border border-white/15 text-xs text-white outline-none focus:border-indigo-400"
            />
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-bold text-white/60 mb-1">Üst Duyuru Banner Metni (Opsiyonel)</label>
          <input
            type="text"
            value={announcementBanner}
            onChange={(e) => setAnnouncementBanner(e.target.value)}
            placeholder="Örn: Pazar 09:30 Türkiye Geneli Canlı LGS Provasına katılmayı unutma!"
            className="w-full px-3 py-2 rounded-xl bg-slate-900/70 border border-white/15 text-xs text-white outline-none focus:border-indigo-400"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="flex items-center justify-between p-3 rounded-xl border border-white/10 bg-white/[0.02] cursor-pointer">
            <div>
              <p className="text-xs font-bold text-white">Haftalık Canlı Prova Aktif</p>
              <p className="text-[11px] text-white/50">Pazar 09:30 LGS provasını açık tut</p>
            </div>
            <input
              type="checkbox"
              checked={rehearsalEnabled}
              onChange={(e) => setRehearsalEnabled(e.target.checked)}
              className="w-4 h-4 accent-emerald-500"
            />
          </label>
          <label className="flex items-center justify-between p-3 rounded-xl border border-white/10 bg-white/[0.02] cursor-pointer">
            <div>
              <p className="text-xs font-bold text-white">Bakım Modu</p>
              <p className="text-[11px] text-white/50">Yalnızca admin erişimine izin ver</p>
            </div>
            <input
              type="checkbox"
              checked={maintenanceMode}
              onChange={(e) => setMaintenanceMode(e.target.checked)}
              className="w-4 h-4 accent-amber-500"
            />
          </label>
        </div>

        <div className="flex items-center justify-between gap-3 pt-1">
          {generalMsg ? (
            <p className={cn('text-xs font-semibold', generalMsg.ok ? 'text-emerald-300' : 'text-rose-300')}>
              {generalMsg.text}
            </p>
          ) : (
            <span />
          )}
          <button
            type="submit"
            disabled={savingGeneral}
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold disabled:opacity-50"
          >
            {savingGeneral ? 'Kaydediliyor...' : 'Ayarları Kaydet'}
          </button>
        </div>
      </form>

      {/* Banka / Havale Hesap Bilgileri */}
      <form onSubmit={handleSaveBank} className="rounded-2xl border border-emerald-500/25 bg-white/[0.03] p-5 space-y-3">
        <div>
          <h3 className="text-sm font-bold text-white">Banka / Havale Hesap Bilgileri</h3>
          <p className="text-[11px] text-white/50">
            Öğrenciler Lisans sayfasında PRO veya PREMIUM paketini seçtiğinde bu banka bilgileri gösterilir.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            type="text"
            value={bankName}
            onChange={(e) => setBankName(e.target.value)}
            placeholder="Banka Adı (ör. Ziraat Bankası)"
            className="px-3 py-2 rounded-xl bg-slate-900/70 border border-white/15 text-xs text-white outline-none focus:border-emerald-400"
          />
          <input
            type="text"
            value={accountHolder}
            onChange={(e) => setAccountHolder(e.target.value)}
            placeholder="Hesap Sahibi Ad Soyad"
            className="px-3 py-2 rounded-xl bg-slate-900/70 border border-white/15 text-xs text-white outline-none focus:border-emerald-400"
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            type="text"
            value={iban}
            onChange={(e) => setIban(e.target.value)}
            placeholder="IBAN (TR00 0000 ...)"
            className="px-3 py-2 rounded-xl bg-slate-900/70 border border-white/15 text-xs font-mono text-white outline-none focus:border-emerald-400"
          />
          <input
            type="text"
            value={bankNote}
            onChange={(e) => setBankNote(e.target.value)}
            placeholder="Ödeme açıklaması notu"
            className="px-3 py-2 rounded-xl bg-slate-900/70 border border-white/15 text-xs text-white outline-none focus:border-emerald-400"
          />
        </div>
        <div className="flex items-center justify-between gap-3">
          {bankMsg ? (
            <p className={cn('text-xs font-semibold', bankMsg.ok ? 'text-emerald-300' : 'text-rose-300')}>
              {bankMsg.text}
            </p>
          ) : (
            <span />
          )}
          <button
            type="submit"
            disabled={savingBank}
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold disabled:opacity-50"
          >
            {savingBank ? 'Kaydediliyor...' : 'Banka Bilgilerini Kaydet'}
          </button>
        </div>
      </form>

      {/* Admin Denetim Günlüğü (Audit Log) */}
      <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-white">Admin Denetim Günlüğü (Son İşlemler)</h3>
            <p className="text-[11px] text-white/50">
              Yönetici işlemleri tarih ve detaylarıyla kaydedilir ({auditLog.length} kayıt)
            </p>
          </div>
          <button
            type="button"
            onClick={refreshAudit}
            className="px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-white inline-flex items-center gap-1"
          >
            <RefreshCw size={12} />
            Yenile
          </button>
        </div>
        {auditLog.length === 0 ? (
          <p className="text-xs text-white/45 py-4 text-center">Henüz kayıtlı admin işlemi yok.</p>
        ) : (
          <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
            {auditLog.slice(0, 30).map((entry) => (
              <div
                key={entry.id}
                className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white/[0.02] border border-white/10 text-xs"
              >
                <div className="min-w-0">
                  <span className="font-bold text-indigo-300">{entry.action}</span>
                  <span className="text-white/70 ml-2">{entry.detail}</span>
                </div>
                <span className="text-[10px] font-mono text-white/45 shrink-0">
                  {new Date(entry.createdAt).toLocaleString('tr-TR', { dateStyle: 'short', timeStyle: 'short' })}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </motion.div>
  )
}
