import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Mail, Lock, Eye, EyeOff, User, Loader2, ArrowRight, CheckCircle2, School } from 'lucide-react'
import { supabase } from '@storage/supabase/client'
import { studentRepository } from '@storage/supabase'
import { studentService } from '@engines/student/StudentService'
import { getSetting } from '@storage/supabase'
import { cn } from '@utils/cn'
import { SCHOOL_ENABLED } from '@engines/license/schoolLicense'
import { isNativeAndroid, openExternalUrl, publicUrl } from '@platform/index'

// ── Sabit seed'li rastgele (hydration mismatch olmaz) ─────────────────────────
function seededRng(seed: number) {
  let s = seed
  return () => { s = (s * 9301 + 49297) % 233280; return s / 233280 }
}

const MATH_WORDS = [
  'π', '√', '∑', '∞', '∫', 'Δ', 'θ', 'α', 'β', 'γ', 'λ', 'σ',
  'cos', 'sin', 'tan', 'log', '≤', '≥', '≠', '²', '³', '÷',
  'LGS', 'Matematik', 'Fen', 'Türkçe', 'Tarih', 'İngilizce',
  'Fizik', 'Kimya', 'Biyoloji', 'Coğrafya', 'Başarı', '8. Sınıf',
]

const GLOW_COLORS = ['#a78bfa', '#60a5fa', '#34d399', '#f472b6', '#fbbf24']

const PARTICLES = (() => {
  const rng = seededRng(42)
  return Array.from({ length: 32 }, (_, i) => ({
    id: i,
    text: MATH_WORDS[i % MATH_WORDS.length],
    x: rng() * 94 + 3,
    y: rng() * 94 + 3,
    size: rng() * 14 + 12,
    dur: rng() * 14 + 10,
    delay: rng() * 9,
    glow: rng() > 0.42,           // 58% glow
    color: GLOW_COLORS[i % GLOW_COLORS.length],
    driftX: (rng() - 0.5) * 60,
    driftY: (rng() - 0.5) * 50,
    rotate: (rng() - 0.5) * 35,
  }))
})()

const ORBS = [
  { x: '12%', y: '18%', size: 560, color: '#6366f1', o: 0.16, dur: 18 },
  { x: '82%', y: '12%', size: 420, color: '#8b5cf6', o: 0.13, dur: 23 },
  { x: '68%', y: '82%', size: 500, color: '#3b82f6', o: 0.11, dur: 17 },
  { x: '8%',  y: '78%', size: 340, color: '#06b6d4', o: 0.09, dur: 25 },
]

type Tab = 'login' | 'signup'
type SignupStep = 'credentials' | 'profile' | 'verify'

export default function AuthPage() {
  const navigate = useNavigate()
  const [tab, setTab] = useState<Tab>('login')

  // Login state
  const [loginEmail, setLoginEmail]     = useState('')
  const [loginPass, setLoginPass]       = useState('')
  const [rememberMe, setRememberMe]     = useState(false)
  const [showLoginPass, setShowLoginPass] = useState(false)
  const [loginLoading, setLoginLoading]   = useState(false)
  const [loginError, setLoginError]       = useState('')

  // Signup state
  const [signupStep, setSignupStep]       = useState<SignupStep>('credentials')
  const [signupEmail, setSignupEmail]     = useState('')
  const [signupPass, setSignupPass]       = useState('')
  const [signupPass2, setSignupPass2]     = useState('')
  const [showSignupPass, setShowSignupPass] = useState(false)
  const [signupName, setSignupName]       = useState('')
  const [signupGrade, setSignupGrade]     = useState<7 | 8>(8)
  const [signupParentEmail, setSignupParentEmail] = useState('')
  const [signupLoading, setSignupLoading] = useState(false)
  const [signupError, setSignupError]     = useState('')
  const [signupDone, setSignupDone]       = useState(false)
  const [signupCode, setSignupCode]       = useState('')
  // Auth hesabı var ama profil yok — login'den gelen recovery
  const [recoveryUserId, setRecoveryUserId] = useState<string | null>(null)

  // Kayıtlı mail'i yükle
  useEffect(() => {
    try {
      const saved = localStorage.getItem('lgs_remember_email')
      if (saved) { setLoginEmail(saved); setRememberMe(true) }
    } catch { /* ignore */ }
  }, [])

  // Google OAuth sonrası AuthCallback'ten gelen yeni kullanıcı
  useEffect(() => {
    try {
      const pendingId    = sessionStorage.getItem('pendingOAuthUserId')
      const pendingEmail = sessionStorage.getItem('pendingOAuthEmail')
      if (pendingId) {
        sessionStorage.removeItem('pendingOAuthUserId')
        sessionStorage.removeItem('pendingOAuthEmail')
        setRecoveryUserId(pendingId)
        setSignupEmail(pendingEmail ?? '')
        setSignupStep('profile')
        setTab('signup')
      }
    } catch { /* ignore */ }
  }, [])

  async function handleGoogleSignIn(e?: React.MouseEvent) {
    e?.preventDefault()
    e?.stopPropagation()
    try {
      const redirectTo = isNativeAndroid()
        ? 'com.lgsrota.app://auth/callback'
        : window.location.origin + '/auth/callback'
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo,
          skipBrowserRedirect: true,
        },
      })
      if (error) { setLoginError('Google: ' + error.message); return }
      if (!data?.url) { setLoginError('Google URL alınamadı — konsolu kontrol et'); return }
      if (isNativeAndroid()) {
        await openExternalUrl(data.url)
      } else {
        window.location.href = data.url
      }
    } catch (err: any) {
      setLoginError('Google hatası: ' + (err?.message ?? String(err)))
    }
  }

  // ── Giriş ───────────────────────────────────────────────────────────────────
  async function handleLogin() {
    if (!loginEmail.trim() || !loginPass) return
    setLoginLoading(true); setLoginError('')
    try {
      if (rememberMe) localStorage.setItem('lgs_remember_email', loginEmail.trim().toLowerCase())
      else localStorage.removeItem('lgs_remember_email')
    } catch { /* ignore */ }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: loginEmail.trim().toLowerCase(),
      password: loginPass,
    })
    if (error || !data.user) {
      setLoginError(mapAuthError(error?.message ?? ''))
      setLoginLoading(false); return
    }
    const student = await studentRepository.getByUserId(data.user.id)
    if (!student) {
      // Auth hesabı var ama profil oluşturulmamış — profil adımına yönlendir
      setRecoveryUserId(data.user.id)
      setSignupEmail(loginEmail.trim().toLowerCase())
      setSignupStep('profile')
      setTab('signup')
      setLoginLoading(false); return
    }
    await studentService.loginStudent(student.id)
    const done = await getSetting<boolean>('onboardingCompleted', false)
    navigate(done ? '/home' : '/onboarding', { replace: true })
    setLoginLoading(false)
  }

  // ── Kayıt ────────────────────────────────────────────────────────────────────
  async function handleSignupCredentials() {
    if (!signupEmail.trim() || signupPass.length < 6) return
    if (signupPass !== signupPass2) { setSignupError('Şifreler eşleşmiyor.'); return }
    setSignupError(''); setSignupStep('profile')
  }

  async function handleSignupProfile() {
    if (!signupName.trim()) return
    setSignupLoading(true); setSignupError('')

    let userId = recoveryUserId  // login'den recovery ise zaten auth hesabı var
    const email = signupEmail.trim().toLowerCase()

    if (!userId) {
      // Normal kayıt — önce auth hesabı oluştur
      const { data, error } = await supabase.auth.signUp({
        email, password: signupPass,
        options: { emailRedirectTo: publicUrl('/auth/callback') },
      })
      if (error || !data.user) {
        setSignupError(mapAuthError(error?.message ?? ''))
        setSignupLoading(false); return
      }
      if (data.user.identities?.length === 0) {
        setSignupError('Bu e-posta zaten kayıtlı. Giriş yapmayı dene.')
        setSignupLoading(false); return
      }
      if (!data.session) {
        // E-posta onaylanmadan oturum yok; profil onaydan sonra oluşturulur
        setSignupStep('verify')
        setSignupLoading(false); return
      }
      userId = data.user.id
    }

    await finishSignup(userId, email)
  }

  async function handleVerifyCode() {
    if (!signupCode.trim()) return
    setSignupLoading(true); setSignupError('')
    const email = signupEmail.trim().toLowerCase()
    const { data, error } = await supabase.auth.verifyOtp({ email, token: signupCode.trim(), type: 'email' })
    if (error || !data.user) {
      setSignupError('Kod hatalı veya süresi dolmuş.')
      setSignupLoading(false); return
    }
    setRecoveryUserId(data.user.id)
    setSignupStep('profile')
    await finishSignup(data.user.id, email)
  }

  async function finishSignup(userId: string, email: string) {
    try {
      const student = await studentService.createStudentWithAuth(
        signupName.trim(), signupGrade, userId, email
      )
      const parentEmail = signupParentEmail.trim().toLowerCase()
      if (parentEmail && parentEmail.includes('@')) {
        try {
          await (supabase.from('students') as any)
            .update({
              settings: {
                parentEmail,
                parentPrivacy: {
                  showMistakes: true,
                  showStudyTime: true,
                  weeklyEmailSummary: true,
                },
              },
            })
            .eq('id', student.id)
        } catch {
          // Veli e-postası kaydı hata verse de öğrenci kaydı tamamlanır
        }
      }
      setSignupDone(true)
      await new Promise(r => setTimeout(r, 900))
      await studentService.loginStudent(student.id)
      const done = await getSetting<boolean>('onboardingCompleted', false)
      navigate(done ? '/home' : '/onboarding', { replace: true })
    } catch (err) {
      setSignupError(err instanceof Error ? err.message : 'Kayıt başarısız')
    }
    setSignupLoading(false)
  }

  const passwordStrength = signupPass.length === 0 ? 0 : signupPass.length < 6 ? 1 : signupPass.length < 10 ? 2 : 3
  const strengthColor = ['', '#ef4444', '#f59e0b', '#10b981'][passwordStrength]
  const strengthLabel = ['', 'Zayıf', 'Orta', 'Güçlü'][passwordStrength]

  return (
    <div className="min-h-dvh w-full flex flex-col items-center justify-center relative overflow-hidden"
      style={{ background: 'linear-gradient(135deg, #0f0c29 0%, #1a1040 45%, #0d1b3e 100%)' }}>

      {/* ── CSS ── */}
      <style>{`
        @keyframes orbPulse  { 0%,100%{transform:translate(-50%,-50%) scale(1)} 50%{transform:translate(-50%,-50%) scale(1.13)} }
        @keyframes particleFloat {
          0%   { transform: translate(0,0) rotate(0deg); opacity: var(--po); }
          40%  { transform: translate(var(--dx), var(--dy)) rotate(var(--dr)); opacity: calc(var(--po)*1.5); }
          100% { transform: translate(0,0) rotate(0deg); opacity: var(--po); }
        }
        @keyframes glowPulse {
          0%,100% { text-shadow: 0 0 3px currentColor, 0 0 7px currentColor;  opacity: var(--po); }
          50%     { text-shadow: 0 0 7px currentColor, 0 0 14px currentColor;  opacity: calc(var(--po)*1.7); }
        }
        @keyframes dimFloat {
          0%,100% { opacity: var(--po); transform: translate(0,0) rotate(0deg); }
          50%     { opacity: calc(var(--po)*1.9); transform: translate(var(--dx),var(--dy)) rotate(var(--dr)); }
        }
        @keyframes twinkle  { 0%,100%{opacity:.06;transform:scale(.6)} 50%{opacity:.8;transform:scale(1.4)} }
        @keyframes shimmer  { 0%{background-position:-200% center} 100%{background-position:200% center} }
        @keyframes waveArm {
          0%       { transform: rotate(0deg);   }
          6%       { transform: rotate(-44deg);  }  /* hızlı kalk */
          14%      { transform: rotate(-18deg);  }  /* 1. dalga aşağı */
          22%      { transform: rotate(-40deg);  }  /* 1. dalga yukarı */
          30%      { transform: rotate(-14deg);  }  /* 2. dalga aşağı */
          38%      { transform: rotate(-36deg);  }  /* 2. dalga yukarı */
          46%      { transform: rotate(-10deg);  }  /* 3. dalga aşağı */
          54%      { transform: rotate(-30deg);  }  /* 3. dalga yukarı */
          64%      { transform: rotate(8deg);    }  /* aşağı inerken aşma */
          75%      { transform: rotate(-4deg);   }  /* küçük toparlanma */
          85%,100% { transform: rotate(0deg);    }  /* dinlenme */
        }
        @keyframes bodyBob    { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-6px)} }
        @keyframes bodyLean   { 0%,50%,100%{transform:rotate(0deg)} 20%{transform:rotate(2.5deg)} }
        @keyframes eyeBlink   { 0%,85%,100%{transform:scaleY(1)} 91%{transform:scaleY(0.06)} 93%{transform:scaleY(0.04)} 95%{transform:scaleY(0.06)} }
        @keyframes capWobble  { 0%,100%{transform:rotate(-2deg)} 50%{transform:rotate(2deg)} }
        @keyframes starSpin   { from{transform:rotate(0deg)} to{transform:rotate(360deg)} }
        @keyframes inputGlow  { 0%,100%{box-shadow:0 0 0 0 rgba(99,102,241,0)} 50%{box-shadow:0 0 0 3px rgba(99,102,241,0.25)} }
        .mascot-body   { animation: bodyBob 2.8s ease-in-out infinite, bodyLean 3.4s ease-in-out infinite; }
        .mascot-arm    { transform-origin: 82px 76px; animation: waveArm 3.6s cubic-bezier(0.4,0,0.2,1) infinite; }
        .mascot-eye    { transform-origin: 55px 56px; animation: eyeBlink 4.5s ease-in-out infinite; }
        .mascot-cap    { transform-origin: center bottom; animation: capWobble 2.8s ease-in-out infinite; }
        .glow-text     { animation: glowPulse 3s ease-in-out infinite; }
        .input-focused { animation: inputGlow 1.5s ease-in-out infinite; }
      `}</style>

      {/* ── Orb'lar ── */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {ORBS.map((o, i) => (
          <div key={i} className="absolute rounded-full"
            style={{
              left: o.x, top: o.y, width: o.size, height: o.size,
              transform: 'translate(-50%,-50%)',
              background: o.color, opacity: o.o, filter: 'blur(90px)',
              animation: `orbPulse ${o.dur}s ${i * 3.5}s ease-in-out infinite`,
            }} />
        ))}
      </div>

      {/* ── Grid ── */}
      <div className="absolute inset-0 pointer-events-none"
        style={{ backgroundImage: 'radial-gradient(rgba(255,255,255,0.025) 1px,transparent 1px)', backgroundSize: '38px 38px' }} />

      {/* ── Yıldızlar ── */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {Array.from({ length: 55 }).map((_, i) => {
          const rng = seededRng(i * 7 + 13)
          return (
            <div key={i} className="absolute w-px h-px rounded-full bg-white"
              style={{
                left: `${rng() * 100}%`, top: `${rng() * 100}%`,
                animation: `twinkle ${2 + rng() * 4}s ${rng() * 6}s ease-in-out infinite`,
              }} />
          )
        })}
      </div>

      {/* ── Yüzen eğitim partikülleri ── */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {PARTICLES.map(p => (
          <div key={p.id}
            className={p.glow ? 'glow-text' : ''}
            style={{
              position: 'absolute',
              left: `${p.x}%`, top: `${p.y}%`,
              fontSize: p.size,
              color: p.glow ? p.color : 'rgba(255,255,255,0.85)',
              fontWeight: 800,
              fontFamily: p.text.length > 2 ? 'system-ui, sans-serif' : 'monospace',
              letterSpacing: p.text.length > 3 ? '-0.02em' : '0',
              '--po': p.glow ? 0.28 : 0.10,
              '--dx': `${p.driftX}px`,
              '--dy': `${p.driftY}px`,
              '--dr': `${p.rotate}deg`,
              opacity: p.glow ? 0.28 : 0.10,
              animation: p.glow
                ? `glowPulse ${p.dur}s ${p.delay}s ease-in-out infinite, particleFloat ${p.dur * 1.3}s ${p.delay}s ease-in-out infinite`
                : `dimFloat ${p.dur}s ${p.delay}s ease-in-out infinite`,
              userSelect: 'none',
              whiteSpace: 'nowrap',
              filter: p.glow ? `drop-shadow(0 0 3px ${p.color}80)` : 'none',
            } as React.CSSProperties}>
            {p.text}
          </div>
        ))}
      </div>

      {/* ── İçerik wrapper (scroll için) ── */}
      <div className="relative z-10 w-full flex flex-col items-center px-4 py-8 gap-6">

        {/* ── Maskot + Başlık ── */}
        <motion.div
          initial={{ opacity: 0, y: -24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: 'easeOut' }}
          className="flex flex-col items-center gap-3"
        >
          {/* SVG Maskot — mezun baykuş */}
          <div className="mascot-body">
            <svg width="110" height="130" viewBox="0 0 110 130" fill="none" xmlns="http://www.w3.org/2000/svg">
              {/* Glow hale */}
              <ellipse cx="55" cy="118" rx="30" ry="8" fill="#6366f1" opacity="0.25" />

              {/* Vücut */}
              <ellipse cx="55" cy="88" rx="34" ry="36" fill="#1e1b4b" />
              <ellipse cx="55" cy="88" rx="34" ry="36" fill="url(#bodyGrad)" />
              {/* Göğüs tüyleri */}
              <ellipse cx="55" cy="96" rx="20" ry="22" fill="#ede9fe" opacity="0.12" />

              {/* Sol kanat (sabit) */}
              <path d="M22 78 Q8 72 12 56 Q16 44 24 52 L28 72Z" fill="#4c1d95" />
              <path d="M22 78 Q8 72 12 56 Q16 44 24 52 L28 72Z" fill="#6d28d9" opacity="0.6" />

              {/* Sağ kanat (sallayan) */}
              <g className="mascot-arm">
                <path d="M88 78 Q102 72 98 56 Q94 44 86 52 L82 72Z" fill="#4c1d95" />
                <path d="M88 78 Q102 72 98 56 Q94 44 86 52 L82 72Z" fill="#7c3aed" opacity="0.7" />
              </g>

              {/* Kafa */}
              <circle cx="55" cy="56" r="28" fill="#2d1b69" />
              <circle cx="55" cy="56" r="28" fill="url(#headGrad)" />

              {/* Kulak tüyleri */}
              <path d="M33 34 L29 20 L39 30Z" fill="#4c1d95" />
              <path d="M77 34 L81 20 L71 30Z" fill="#4c1d95" />
              <path d="M33 34 L31 24 L39 30Z" fill="#7c3aed" opacity="0.5" />
              <path d="M77 34 L79 24 L71 30Z" fill="#7c3aed" opacity="0.5" />

              {/* Gözler — tüm katmanlar tek grupta, scaleY ile gerçek kapanış */}
              <g className="mascot-eye">
                {/* Sol göz */}
                <circle cx="43" cy="56" r="10" fill="white" />
                <circle cx="43" cy="56" r="10" fill="#e0e7ff" opacity="0.4" />
                <circle cx="45" cy="57" r="6"  fill="#1e1b4b" />
                <circle cx="46.5" cy="55" r="2" fill="white" />
                <circle cx="47"   cy="54" r="1" fill="white" opacity="0.85" />
                {/* Sağ göz */}
                <circle cx="67" cy="56" r="10" fill="white" />
                <circle cx="67" cy="56" r="10" fill="#e0e7ff" opacity="0.4" />
                <circle cx="69" cy="57" r="6"  fill="#1e1b4b" />
                <circle cx="70.5" cy="55" r="2" fill="white" />
                <circle cx="71"   cy="54" r="1" fill="white" opacity="0.85" />
              </g>

              {/* Gaga */}
              <path d="M51 64 L59 64 L55 71Z" fill="#fbbf24" />

              {/* Mezuniyet şapkası */}
              <g className="mascot-cap">
                <rect x="36" y="30" width="38" height="6" rx="2" fill="#0f172a" />
                <rect x="42" y="22" width="26" height="10" rx="3" fill="#1e293b" />
                {/* Püskül */}
                <line x1="74" y1="30" x2="80" y2="38" stroke="#fbbf24" strokeWidth="2" strokeLinecap="round" />
                <circle cx="80" cy="39" r="3" fill="#fbbf24" />
              </g>

              {/* Yıldız dekor */}
              <g style={{ animation: 'starSpin 4s linear infinite', transformOrigin: '18px 42px' }}>
                <text x="14" y="46" fill="#fbbf24" fontSize="10" fontWeight="bold">✦</text>
              </g>
              <g style={{ animation: 'starSpin 6s linear infinite reverse', transformOrigin: '92px 65px' }}>
                <text x="88" y="69" fill="#a78bfa" fontSize="8" fontWeight="bold">✦</text>
              </g>

              {/* Ayaklar */}
              <path d="M45 122 L42 114 L48 114Z" fill="#fbbf24" />
              <path d="M65 122 L62 114 L68 114Z" fill="#fbbf24" />
              <path d="M42 122 L38 124 L46 124Z" fill="#fbbf24" />
              <path d="M62 122 L58 124 L66 124Z" fill="#fbbf24" />

              <defs>
                <radialGradient id="bodyGrad" cx="45%" cy="35%">
                  <stop offset="0%" stopColor="#4c1d95" stopOpacity="0.8" />
                  <stop offset="100%" stopColor="#1e1b4b" stopOpacity="0" />
                </radialGradient>
                <radialGradient id="headGrad" cx="40%" cy="30%">
                  <stop offset="0%" stopColor="#5b21b6" stopOpacity="0.9" />
                  <stop offset="100%" stopColor="#1e1b4b" stopOpacity="0" />
                </radialGradient>
              </defs>
            </svg>
          </div>

          {/* Başlık */}
          <div className="text-center">
            <motion.h1
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.35, duration: 0.5 }}
              className="text-3xl font-black text-white tracking-tight leading-none"
            >
              LGS Rota
            </motion.h1>
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
              className="text-sm mt-1.5 font-semibold"
              style={{ color: '#a78bfa' }}
            >
              LGS'ye giden yolda yanındayız ✦
            </motion.p>
          </div>
        </motion.div>

        {/* ── Kart ── */}
        <motion.div
          initial={{ opacity: 0, y: 30, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.55, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
          className="w-full max-w-sm rounded-3xl overflow-hidden"
          style={{
            background: 'rgba(255,255,255,0.055)',
            backdropFilter: 'blur(28px)',
            WebkitBackdropFilter: 'blur(28px)',
            border: '1px solid rgba(255,255,255,0.11)',
            boxShadow: '0 28px 60px rgba(0,0,0,0.45), inset 0 1px 0 rgba(255,255,255,0.09)',
          }}
        >
          {/* Sekmeler */}
          <div className="flex relative" style={{ borderBottom: '1px solid rgba(255,255,255,0.07)' }}>
            {(['login', 'signup'] as Tab[]).map(t => (
              <button key={t}
                onClick={() => { setTab(t); setLoginError(''); setSignupError(''); setSignupStep('credentials') }}
                className="relative flex-1 py-4 text-sm font-bold transition-colors duration-200"
                style={{ color: tab === t ? 'white' : 'rgba(255,255,255,0.35)' }}
              >
                {t === 'login' ? 'Giriş Yap' : 'Kayıt Ol'}
                {tab === t && (
                  <motion.div layoutId="tab-bar"
                    className="absolute bottom-0 left-6 right-6 h-0.5 rounded-full"
                    style={{ background: 'linear-gradient(90deg,#6366f1,#a78bfa)' }} />
                )}
              </button>
            ))}
          </div>

          <div className="p-7">
            <AnimatePresence mode="wait">

              {/* ══ GİRİŞ ══ */}
              {tab === 'login' && (
                <motion.div key="login"
                  initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 16 }}
                  transition={{ duration: 0.22 }}
                  style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}
                >
                  <GlassInput icon={<Mail size={15} />} type="email" value={loginEmail}
                    onChange={setLoginEmail} placeholder="E-posta adresi"
                    onEnter={handleLogin} autoFocus />

                  <GlassInput
                    icon={<Lock size={15} />}
                    type={showLoginPass ? 'text' : 'password'}
                    value={loginPass} onChange={setLoginPass}
                    placeholder="Şifre" onEnter={handleLogin}
                    rightElement={
                      <button onClick={() => setShowLoginPass(s => !s)}
                        className="opacity-40 hover:opacity-100 transition-opacity p-1">
                        {showLoginPass ? <EyeOff size={15} className="text-white" /> : <Eye size={15} className="text-white" />}
                      </button>
                    }
                  />

                  {/* Beni hatırla */}
                  <label className="flex items-center gap-2.5 cursor-pointer group select-none">
                    <div
                      onClick={() => setRememberMe(s => !s)}
                      className="w-5 h-5 rounded-md flex items-center justify-center shrink-0 transition-all duration-200"
                      style={{
                        background: rememberMe ? 'linear-gradient(135deg,#6366f1,#8b5cf6)' : 'rgba(255,255,255,0.07)',
                        border: rememberMe ? 'none' : '1.5px solid rgba(255,255,255,0.2)',
                        boxShadow: rememberMe ? '0 0 0 2px rgba(99,102,241,0.35)' : 'none',
                      }}>
                      {rememberMe && (
                        <motion.svg initial={{ scale: 0 }} animate={{ scale: 1 }} width="11" height="9" viewBox="0 0 11 9">
                          <path d="M1 4L4 7.5L10 1" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill="none" />
                        </motion.svg>
                      )}
                    </div>
                    <span className="text-sm font-medium" style={{ color: 'rgba(255,255,255,0.55)' }}>
                      Beni hatırla
                    </span>
                  </label>

                  <Link to="/sifre-yenile" state={{ email: loginEmail }}
                    className="self-start -mt-2 py-1 text-sm font-semibold hover:underline" style={{ color: '#a78bfa' }}>
                    Şifremi unuttum
                  </Link>

                  <AnimatePresence>
                    {loginError && <ErrorBubble message={loginError} />}
                  </AnimatePresence>

                  <PrimaryButton onClick={handleLogin} disabled={!loginEmail.trim() || !loginPass}
                    loading={loginLoading} label="Giriş Yap" icon={<ArrowRight size={16} />} />

                  <Divider />
                  <GoogleButton onClick={(e) => handleGoogleSignIn(e)} label="Google ile Giriş Yap" />

                  <p className="text-center text-xs" style={{ color: 'rgba(255,255,255,0.28)' }}>
                    Hesabın yok mu?{' '}
                    <button onClick={() => setTab('signup')} className="font-bold" style={{ color: '#a78bfa' }}>
                      Kayıt ol
                    </button>
                  </p>
                </motion.div>
              )}

              {/* ══ KAYIT ══ */}
              {tab === 'signup' && (
                <motion.div key="signup"
                  initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }}
                  transition={{ duration: 0.22 }}
                >
                  {/* Recovery banner */}
                  {recoveryUserId && (
                    <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}
                      className="flex items-center gap-2 px-3 py-2.5 rounded-xl mb-4 text-xs font-semibold"
                      style={{ background: 'rgba(99,102,241,0.15)', border: '1px solid rgba(99,102,241,0.3)', color: '#c4b5fd' }}>
                      <span>ℹ️</span>
                      Hesabın mevcut — profil bilgilerini tamamla.
                    </motion.div>
                  )}

                  {/* Adım göstergesi — recovery'de gizle */}
                  {!recoveryUserId && <div className="flex items-center gap-1.5 mb-5">
                    {[1, 2].map(n => {
                      const active = (n === 1 && signupStep === 'credentials') || (n === 2 && signupStep === 'profile')
                      const done   = n === 1 && signupStep === 'profile'
                      return (
                        <div key={n} className="flex items-center gap-1.5 flex-1">
                          <div className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-black shrink-0 transition-all duration-300"
                            style={{
                              background: active || done ? 'linear-gradient(135deg,#6366f1,#8b5cf6)' : 'rgba(255,255,255,0.08)',
                              color: active || done ? 'white' : 'rgba(255,255,255,0.3)',
                              boxShadow: active ? '0 0 0 3px rgba(99,102,241,0.3)' : 'none',
                            }}>
                            {done ? <CheckCircle2 size={13} /> : n}
                          </div>
                          <span className="text-xs font-semibold transition-colors"
                            style={{ color: active ? 'white' : 'rgba(255,255,255,0.28)' }}>
                            {n === 1 ? 'Hesap' : 'Profil'}
                          </span>
                          {n === 1 && (
                            <div className="flex-1 h-px rounded-full transition-all duration-500"
                              style={{ background: signupStep === 'profile' ? '#6366f1' : 'rgba(255,255,255,0.1)' }} />
                          )}
                        </div>
                      )
                    })}
                  </div>}

                  <AnimatePresence mode="wait">
                    {/* Adım 1 */}
                    {signupStep === 'credentials' && (
                      <motion.div key="creds"
                        initial={{ opacity: 0, x: -14 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 14 }}
                        transition={{ duration: 0.2 }} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}
                      >
                        <GlassInput icon={<Mail size={15} />} type="email" value={signupEmail}
                          onChange={setSignupEmail} placeholder="E-posta adresi" autoFocus />

                        <div className="space-y-1.5">
                          <GlassInput
                            icon={<Lock size={15} />}
                            type={showSignupPass ? 'text' : 'password'}
                            value={signupPass} onChange={setSignupPass}
                            placeholder="Şifre (en az 6 karakter)"
                            rightElement={
                              <button onClick={() => setShowSignupPass(s => !s)}
                                className="opacity-40 hover:opacity-100 transition-opacity p-1">
                                {showSignupPass ? <EyeOff size={15} className="text-white" /> : <Eye size={15} className="text-white" />}
                              </button>
                            }
                          />
                          {signupPass.length > 0 && (
                            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}
                              className="flex items-center gap-2 px-1">
                              <div className="flex gap-1 flex-1">
                                {[1, 2, 3].map(n => (
                                  <div key={n} className="h-1 flex-1 rounded-full transition-all duration-300"
                                    style={{ background: n <= passwordStrength ? strengthColor : 'rgba(255,255,255,0.1)' }} />
                                ))}
                              </div>
                              <span className="text-[10px] font-bold" style={{ color: strengthColor }}>{strengthLabel}</span>
                            </motion.div>
                          )}
                        </div>

                        <GlassInput icon={<Lock size={15} />}
                          type={showSignupPass ? 'text' : 'password'}
                          value={signupPass2} onChange={setSignupPass2}
                          placeholder="Şifreyi tekrar gir"
                          onEnter={handleSignupCredentials} />

                        <AnimatePresence>{signupError && <ErrorBubble message={signupError} />}</AnimatePresence>

                        <PrimaryButton onClick={handleSignupCredentials}
                          disabled={!signupEmail.trim() || signupPass.length < 6 || !signupPass2}
                          label="Devam" icon={<ArrowRight size={16} />} />

                        <Divider />
                        <GoogleButton onClick={(e) => handleGoogleSignIn(e)} label="Google ile Kayıt Ol" />
                      </motion.div>
                    )}

                    {/* E-posta onayı */}
                    {signupStep === 'verify' && (
                      <motion.div key="verify"
                        initial={{ opacity: 0, x: 14 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -14 }}
                        transition={{ duration: 0.2 }} className="space-y-5"
                      >
                        <p className="text-sm text-white/80 leading-relaxed">
                          <strong className="text-white break-all">{signupEmail.trim().toLowerCase()}</strong> adresine gönderilen kodu gir veya e-postadaki bağlantıya tıkla. Gelmediyse istenmeyen (spam) klasörüne bak.
                        </p>
                        <GlassInput icon={<Lock size={15} />} type="text" value={signupCode}
                          onChange={setSignupCode} placeholder="Onay kodu" maxLength={10}
                          onEnter={handleVerifyCode} autoFocus />
                        <AnimatePresence>{signupError && <ErrorBubble message={signupError} />}</AnimatePresence>
                        <PrimaryButton onClick={handleVerifyCode}
                          disabled={!signupCode.trim()} loading={signupLoading}
                          label="Onayla" icon={<ArrowRight size={16} />} />
                        <button type="button" onClick={() => { setSignupStep('profile'); setSignupError(''); setSignupCode('') }}
                          className="w-full text-xs font-semibold text-white/60 hover:text-white">
                          Geri dön ve kodu yeniden iste
                        </button>
                      </motion.div>
                    )}

                    {/* Adım 2 */}
                    {signupStep === 'profile' && (
                      <motion.div key="profile"
                        initial={{ opacity: 0, x: 14 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -14 }}
                        transition={{ duration: 0.2 }} className="space-y-5"
                      >
                        <div>
                          <p className="text-[11px] font-bold mb-2 tracking-widest"
                            style={{ color: 'rgba(255,255,255,0.35)' }}>ADINIZ</p>
                          <GlassInput icon={<User size={15} />} type="text" value={signupName}
                            onChange={setSignupName} placeholder="Ad ve soyad" maxLength={30}
                            onEnter={signupName.trim() ? handleSignupProfile : undefined} autoFocus />
                        </div>

                        <div>
                          <p className="text-[11px] font-bold mb-2 tracking-widest"
                            style={{ color: 'rgba(255,255,255,0.35)' }}>SINIF</p>
                          <div className="grid grid-cols-2 gap-3">
                            {([7, 8] as const).map(g => (
                              <motion.button key={g}
                                onClick={() => setSignupGrade(g)}
                                whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.96 }}
                                className="h-14 rounded-2xl text-sm font-black transition-all duration-200 relative"
                                style={{
                                  background: signupGrade === g
                                    ? 'linear-gradient(135deg,#6366f1,#8b5cf6)'
                                    : 'rgba(255,255,255,0.06)',
                                  border: signupGrade === g ? 'none' : '1px solid rgba(255,255,255,0.1)',
                                  color: signupGrade === g ? 'white' : 'rgba(255,255,255,0.45)',
                                  boxShadow: signupGrade === g ? '0 8px 24px rgba(99,102,241,0.4)' : 'none',
                                }}>
                                {g === 7 ? '7. Sınıf' : '8. Sınıf'}
                              </motion.button>
                            ))}
                          </div>
                        </div>

                        <div>
                          <p className="text-[11px] font-bold mb-2 tracking-widest"
                            style={{ color: 'rgba(255,255,255,0.35)' }}>
                            VELİ E-POSTA <span className="font-normal opacity-75">(HAFTALIK ÖZET · İSTEĞE BAĞLI)</span>
                          </p>
                          <GlassInput
                            icon={<Mail size={15} />}
                            type="email"
                            value={signupParentEmail}
                            onChange={setSignupParentEmail}
                            placeholder="veli@ornek.com"
                            onEnter={signupName.trim() ? handleSignupProfile : undefined}
                          />
                        </div>

                        <AnimatePresence>{signupError && <ErrorBubble message={signupError} />}</AnimatePresence>

                        {signupDone ? (
                          <motion.div initial={{ scale: 0.85, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
                            className="flex items-center justify-center gap-2 h-12 rounded-2xl"
                            style={{ background: 'linear-gradient(135deg,#10b981,#059669)' }}>
                            <CheckCircle2 size={18} className="text-white" />
                            <span className="text-white font-black text-sm">Hesap oluşturuldu!</span>
                          </motion.div>
                        ) : (
                          <div className="flex gap-2">
                            <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
                              onClick={() => { setSignupStep('credentials'); setSignupError('') }}
                              className="px-4 h-12 rounded-2xl text-sm font-bold"
                              style={{ background: 'rgba(255,255,255,0.07)', color: 'rgba(255,255,255,0.55)', border: '1px solid rgba(255,255,255,0.1)' }}>
                              Geri
                            </motion.button>
                            <PrimaryButton onClick={handleSignupProfile}
                              disabled={!signupName.trim()} loading={signupLoading}
                              label="Hesap Oluştur" icon={<ArrowRight size={16} />} className="flex-1" />
                          </div>
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              )}

            </AnimatePresence>
          </div>
        </motion.div>

        {/* Uygulamada adres çubuğu yok; okul paneline buradan girilir */}
        {SCHOOL_ENABLED && isNativeAndroid() && (
          <button type="button" onClick={() => navigate('/okul')}
            className="mx-auto flex min-h-11 items-center gap-2 px-4 text-sm font-bold"
            style={{ color: 'rgba(255,255,255,0.7)' }}>
            <School size={16} />
            Okul yöneticisi / öğretmen girişi
          </button>
        )}

        {/* Alt yazı */}
        <motion.p
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.8 }}
          className="text-center text-xs pb-2"
          style={{ color: 'rgba(255,255,255,0.18)' }}
        >
          © 2026 LGS Rota · Tüm hakları saklıdır
        </motion.p>
      </div>
    </div>
  )
}

// ── Alt bileşenler ─────────────────────────────────────────────────────────────

function GlassInput({ icon, type, value, onChange, placeholder, onEnter, autoFocus, rightElement, maxLength }: {
  icon: React.ReactNode
  type: string
  value: string
  onChange: (v: string) => void
  placeholder: string
  onEnter?: () => void
  autoFocus?: boolean
  rightElement?: React.ReactNode
  maxLength?: number
}) {
  const [focused, setFocused] = useState(false)
  return (
    <div className="relative">
      {focused && (
        <div className="absolute -inset-px rounded-2xl pointer-events-none"
          style={{
            background: 'linear-gradient(135deg,#6366f1,#a78bfa)',
            padding: 1,
            borderRadius: 16,
            zIndex: 0,
          }}>
          <div className="w-full h-full rounded-[14px]" style={{ background: '#1a1040' }} />
        </div>
      )}
      <div className="absolute left-3.5 top-1/2 -translate-y-1/2 z-10 transition-colors duration-200"
        style={{ color: focused ? '#a78bfa' : 'rgba(255,255,255,0.3)' }}>
        {icon}
      </div>
      <input
        type={type} value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        autoFocus={autoFocus} maxLength={maxLength}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onKeyDown={e => e.key === 'Enter' && onEnter?.()}
        className="relative z-10 w-full h-12 rounded-2xl text-sm font-medium outline-none transition-all duration-200"
        style={{
          background: focused ? 'rgba(26,16,64,0.95)' : 'rgba(255,255,255,0.06)',
          border: focused ? 'none' : '1px solid rgba(255,255,255,0.09)',
          color: 'white',
          paddingLeft: '2.5rem',
          paddingRight: rightElement ? '2.75rem' : '1rem',
        }}
      />
      {rightElement && (
        <div className="absolute right-3 top-1/2 -translate-y-1/2 z-10">{rightElement}</div>
      )}
    </div>
  )
}

function PrimaryButton({ onClick, disabled, loading, label, icon, className }: {
  onClick: () => void
  disabled?: boolean
  loading?: boolean
  label: string
  icon?: React.ReactNode
  className?: string
}) {
  return (
    <motion.button
      whileHover={!disabled ? { scale: 1.02, y: -1 } : {}}
      whileTap={!disabled ? { scale: 0.97 } : {}}
      onClick={onClick}
      disabled={disabled || loading}
      className={cn('relative h-12 rounded-2xl font-black text-sm text-white flex items-center justify-center gap-2 overflow-hidden w-full', className)}
      style={{
        background: disabled ? 'rgba(255,255,255,0.1)' : 'linear-gradient(135deg,#6366f1,#8b5cf6)',
        boxShadow: disabled ? 'none' : '0 8px 28px rgba(99,102,241,0.45)',
        opacity: disabled ? 0.45 : 1,
      }}
    >
      {!disabled && !loading && (
        <div className="absolute inset-0 pointer-events-none"
          style={{
            background: 'linear-gradient(90deg,transparent 0%,rgba(255,255,255,0.14) 50%,transparent 100%)',
            backgroundSize: '200% 100%',
            animation: 'shimmer 2.8s linear infinite',
          }} />
      )}
      {loading ? <Loader2 size={17} className="animate-spin" /> : (
        <>{label}{icon && <span className="ml-0.5">{icon}</span>}</>
      )}
    </motion.button>
  )
}

function ErrorBubble({ message }: { message: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -6, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, scale: 0.96 }}
      className="flex items-start gap-2 px-4 py-3 rounded-2xl text-sm font-semibold"
      style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.22)', color: '#fca5a5' }}
    >
      <span className="text-red-400 shrink-0 mt-0.5">⚠</span>
      {message}
    </motion.div>
  )
}

function Divider() {
  return (
    <div className="flex items-center gap-3">
      <div className="flex-1 h-px" style={{ background: 'rgba(255,255,255,0.1)' }} />
      <span className="text-xs font-semibold" style={{ color: 'rgba(255,255,255,0.3)' }}>veya</span>
      <div className="flex-1 h-px" style={{ background: 'rgba(255,255,255,0.1)' }} />
    </div>
  )
}

function GoogleButton({ onClick, label }: { onClick: (e: React.MouseEvent) => void; label: string }) {
  return (
    <motion.button
      whileHover={{ scale: 1.02, y: -1 }}
      whileTap={{ scale: 0.97 }}
      onClick={onClick}
      className="w-full h-12 rounded-2xl flex items-center justify-center gap-3 text-sm font-bold transition-all"
      style={{
        background: 'rgba(255,255,255,0.95)',
        color: '#1f1f1f',
        boxShadow: '0 4px 16px rgba(0,0,0,0.25)',
      }}
    >
      {/* Google G logo */}
      <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
        <path d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844c-.209 1.125-.843 2.078-1.796 2.717v2.258h2.908c1.702-1.567 2.684-3.874 2.684-6.615z" fill="#4285F4"/>
        <path d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18z" fill="#34A853"/>
        <path d="M3.964 10.71A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.042l3.007-2.332z" fill="#FBBC05"/>
        <path d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58z" fill="#EA4335"/>
      </svg>
      {label}
    </motion.button>
  )
}

function mapAuthError(msg: string): string {
  if (msg.includes('Invalid login') || msg.includes('invalid_credentials')) return 'E-posta veya şifre yanlış.'
  if (msg.includes('Email not confirmed')) return 'E-posta adresini doğrula.'
  if (msg.includes('User already registered')) return 'Bu e-posta zaten kayıtlı. Giriş yapmayı dene.'
  if (msg.includes('Password should be')) return 'Şifre en az 6 karakter olmalı.'
  if (msg.includes('rate limit') || msg.includes('too many')) return 'Çok fazla deneme. Lütfen bekle.'
  if (msg) return msg
  return 'Bir hata oluştu, tekrar dene.'
}
