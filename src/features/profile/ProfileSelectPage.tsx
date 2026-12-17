import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Plus, ChevronRight, Star, Lock, Delete, X, Check, Eye, EyeOff } from 'lucide-react'
import { Button } from '@components/ui/Button'
import { Card } from '@components/ui/Card'
import { useStudentStore } from '@app/stores/studentStore'
import type { StudentProfile } from '@core/types'
import { FullscreenLoader } from '@components/ui/FullscreenLoader'
import { cn } from '@utils/cn'
import { studentService } from '@engines/student/StudentService'
import { verifyStudentPin, studentHasPin, setStudentPin } from '@engines/license/LicenseEngine'

const AVATAR_GRADIENTS = [
  'from-violet-500 to-purple-600',
  'from-blue-500 to-cyan-500',
  'from-green-500 to-emerald-600',
  'from-orange-500 to-amber-500',
  'from-pink-500 to-rose-600',
]

const PIN_KEYS = ['1','2','3','4','5','6','7','8','9','','0','⌫']

export default function ProfileSelectPage() {
  const navigate = useNavigate()
  const [profiles, setProfiles] = useState<StudentProfile[]>([])
  const [loading, setLoading] = useState(true)

  // Yeni profil oluşturma
  const [creating, setCreating] = useState(false)
  const [saving, setSaving] = useState(false)
  const [newName, setNewName] = useState('')
  const [newGrade, setNewGrade] = useState<7 | 8>(8)
  const [newPin, setNewPin] = useState('')
  const [newPinConfirm, setNewPinConfirm] = useState('')
  const [pinStep, setPinStep] = useState<'name' | 'pin' | 'pinConfirm'>('name')

  // PIN modal
  const [pinTarget, setPinTarget] = useState<StudentProfile | null>(null)
  const [pinInput, setPinInput] = useState('')
  const [pinError, setPinError] = useState(false)
  const [pinShake, setPinShake] = useState(false)
  const [loggingIn, setLoggingIn] = useState(false)

  // Her profilin PIN'i var mı?
  const [profilePins, setProfilePins] = useState<Record<string, boolean>>({})

  const studentStats = useStudentStore((s) => s.stats)

  useEffect(() => {
    studentService.getAllProfiles().then(async (all) => {
      setProfiles(all)
      // Her profilin PIN durumunu kontrol et
      const pins: Record<string, boolean> = {}
      await Promise.all(all.map(async (p) => {
        pins[p.id] = await studentHasPin(p.id)
      }))
      setProfilePins(pins)
      setLoading(false)
    })
  }, [])

  async function handleSelectProfile(profile: StudentProfile) {
    const hasPin = profilePins[profile.id]
    if (hasPin) {
      // PIN modal aç
      setPinTarget(profile)
      setPinInput('')
      setPinError(false)
    } else {
      // Direkt giriş
      await doLogin(profile)
    }
  }

  async function doLogin(profile: StudentProfile) {
    setLoggingIn(true)
    try {
      await studentService.loginStudent(profile.id)
      navigate('/home', { replace: true })
    } finally {
      setLoggingIn(false)
    }
  }

  const handlePinKey = useCallback(async (key: string) => {
    if (!pinTarget) return
    if (key === '⌫') {
      setPinInput(p => p.slice(0, -1))
      setPinError(false)
      return
    }
    if (pinInput.length >= 4) return
    const next = pinInput + key
    setPinInput(next)

    if (next.length === 4) {
      // Doğrula
      const ok = await verifyStudentPin(pinTarget.id, next)
      if (ok) {
        setPinError(false)
        await doLogin(pinTarget)
        setPinTarget(null)
        setPinInput('')
      } else {
        setPinError(true)
        setPinShake(true)
        setTimeout(() => {
          setPinInput('')
          setPinShake(false)
        }, 600)
      }
    }
  }, [pinTarget, pinInput])

  async function doCreateProfile() {
    setSaving(true)
    try {
      const profile = await studentService.createStudent(newName.trim(), newGrade)
      if (newPin.length === 4) {
        await setStudentPin(profile.id, newPin)
      }
      await studentService.loginStudent(profile.id)
      navigate('/home', { replace: true })
    } finally {
      setSaving(false)
    }
  }

  function resetCreating() {
    setCreating(false)
    setNewName('')
    setNewGrade(8)
    setNewPin('')
    setNewPinConfirm('')
    setPinStep('name')
  }

  if (loading) return <FullscreenLoader message="Profiller yükleniyor..." />

  return (
    <div className="fixed inset-0 bg-gradient-to-br from-[var(--color-primary-900)] via-[var(--bg-base)] to-[var(--bg-base)] flex flex-col items-center justify-center p-6 overflow-y-auto">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md py-8">

        {/* Başlık */}
        <div className="text-center mb-8">
          <motion.div
            initial={{ scale: 0.5 }} animate={{ scale: 1 }} transition={{ type: 'spring', bounce: 0.4 }}
            className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[var(--color-primary-500)] to-[var(--color-secondary-500)] flex items-center justify-center mx-auto mb-4 shadow-xl"
          >
            <span className="text-white text-2xl font-black">LGS</span>
          </motion.div>
          <h1 className="text-2xl font-black text-[var(--text-primary)]">Kim çalışacak?</h1>
          <p className="text-[var(--text-muted)] mt-1 text-sm">Profilini seç veya yeni profil oluştur</p>
        </div>

        {/* Profil listesi */}
        {profiles.length > 0 && (
          <div className="space-y-3 mb-6">
            {profiles.map((profile, i) => (
              <motion.div key={profile.id} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.08 }}>
                <button onClick={() => handleSelectProfile(profile)} className="w-full text-left" disabled={loggingIn}>
                  <Card hoverable clickable>
                    <div className="flex items-center gap-4">
                      <div className={cn('w-12 h-12 rounded-2xl flex items-center justify-center text-white font-bold text-lg shrink-0 bg-gradient-to-br', AVATAR_GRADIENTS[i % AVATAR_GRADIENTS.length])}>
                        {(profile.name ?? '?').charAt(0).toUpperCase()}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p className="font-bold text-[var(--text-primary)]">{profile.name}</p>
                          {profilePins[profile.id] && <Lock size={11} className="text-[var(--text-faint)] shrink-0" />}
                        </div>
                        <p className="text-sm text-[var(--text-muted)]">{profile.grade}. Sınıf</p>
                      </div>
                      {studentStats && (
                        <div className="flex items-center gap-1 text-amber-500 text-sm font-semibold mr-2">
                          <Star size={13} fill="currentColor" />
                          <span>{studentStats.currentLevel}</span>
                        </div>
                      )}
                      <ChevronRight size={18} className="text-[var(--text-faint)] shrink-0" />
                    </div>
                  </Card>
                </button>
              </motion.div>
            ))}
          </div>
        )}

        {/* Yeni profil */}
        {!creating ? (
          <Button variant="outline" fullWidth size="lg" leftIcon={<Plus size={18} />} onClick={() => setCreating(true)}>
            Yeni Profil Oluştur
          </Button>
        ) : (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="space-y-3">
            <Card>
              {pinStep === 'name' && (
                <>
                  <p className="font-semibold text-[var(--text-primary)] mb-4">Yeni Profil</p>
                  <div className="space-y-3">
                    <div>
                      <label className="block text-sm text-[var(--text-muted)] mb-1.5">Adın nedir?</label>
                      <input type="text" value={newName} onChange={(e) => setNewName(e.target.value)}
                        placeholder="Adını gir..." maxLength={30}
                        onKeyDown={(e) => e.key === 'Enter' && newName.trim() && setPinStep('pin')}
                        className="w-full h-11 px-4 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-default)] text-[var(--text-primary)] text-sm outline-none focus:border-[var(--color-primary-500)] transition-colors"
                        autoFocus />
                    </div>
                    <div>
                      <label className="block text-sm text-[var(--text-muted)] mb-1.5">Sınıfın?</label>
                      <div className="flex gap-2">
                        {([7, 8] as const).map((g) => (
                          <button key={g} onClick={() => setNewGrade(g)}
                            className={cn('flex-1 h-11 rounded-xl text-sm font-semibold border-2 transition-all',
                              newGrade === g ? 'border-[var(--color-primary-500)] bg-[var(--color-primary-50)] text-[var(--color-primary-700)]' : 'border-[var(--border-default)] text-[var(--text-secondary)]')}>
                            {g}. Sınıf
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="flex gap-2 pt-1">
                      <Button variant="ghost" fullWidth onClick={resetCreating} disabled={saving}>İptal</Button>
                      <Button fullWidth disabled={!newName.trim()} onClick={() => setPinStep('pin')}>Devam</Button>
                    </div>
                  </div>
                </>
              )}

              {(pinStep === 'pin' || pinStep === 'pinConfirm') && (
                <PinSetupStep
                  step={pinStep}
                  pin={pinStep === 'pin' ? newPin : newPinConfirm}
                  setPin={pinStep === 'pin' ? setNewPin : setNewPinConfirm}
                  firstPin={newPin}
                  saving={saving}
                  onBack={() => {
                    if (pinStep === 'pinConfirm') { setPinStep('pin'); setNewPinConfirm('') }
                    else setPinStep('name')
                  }}
                  onSkip={async () => { setNewPin(''); await doCreateProfile() }}
                  onConfirm={async () => {
                    if (pinStep === 'pin' && newPin.length === 4) { setPinStep('pinConfirm'); return }
                    if (pinStep === 'pinConfirm' && newPin === newPinConfirm) await doCreateProfile()
                  }}
                />
              )}
            </Card>
          </motion.div>
        )}
      </motion.div>

      {/* PIN Modal */}
      <AnimatePresence>
        {pinTarget && (
          <PinModal
            profile={pinTarget}
            pinInput={pinInput}
            pinError={pinError}
            pinShake={pinShake}
            loggingIn={loggingIn}
            onKey={handlePinKey}
            onClose={() => { setPinTarget(null); setPinInput('') }}
            gradientClass={AVATAR_GRADIENTS[profiles.findIndex(p => p.id === pinTarget.id) % AVATAR_GRADIENTS.length]}
          />
        )}
      </AnimatePresence>
    </div>
  )
}

// ── PIN Girişi Modal ──────────────────────────────────────────────────────────

function PinModal({ profile, pinInput, pinError, pinShake, loggingIn, onKey, onClose, gradientClass }: {
  profile: StudentProfile
  pinInput: string
  pinError: boolean
  pinShake: boolean
  loggingIn: boolean
  onKey: (k: string) => void
  onClose: () => void
  gradientClass: string
}) {
  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(8px)' }}
    >
      <motion.div
        initial={{ scale: 0.85, opacity: 0, y: 20 }} animate={{ scale: 1, opacity: 1, y: 0 }} exit={{ scale: 0.85, opacity: 0, y: 20 }}
        className="bg-[var(--bg-surface)] rounded-3xl p-7 w-full max-w-xs shadow-2xl relative"
      >
        {/* Kapat */}
        <button onClick={onClose} className="absolute top-4 right-4 w-8 h-8 rounded-full flex items-center justify-center text-[var(--text-faint)] hover:bg-[var(--bg-subtle)] transition-colors">
          <X size={16} />
        </button>

        {/* Avatar */}
        <div className="flex flex-col items-center mb-6">
          <div className={cn('w-16 h-16 rounded-2xl flex items-center justify-center text-white font-bold text-2xl mb-3 bg-gradient-to-br', gradientClass)}>
            {(profile.name ?? '?').charAt(0).toUpperCase()}
          </div>
          <p className="font-black text-[var(--text-primary)] text-lg">{profile.name}</p>
          <p className="text-sm text-[var(--text-muted)] mt-0.5 flex items-center gap-1">
            <Lock size={11} /> PIN gir
          </p>
        </div>

        {/* Noktalar */}
        <motion.div
          animate={pinShake ? { x: [-8, 8, -6, 6, -4, 4, 0] } : { x: 0 }}
          transition={{ duration: 0.5 }}
          className="flex justify-center gap-4 mb-7"
        >
          {[0,1,2,3].map(i => (
            <div key={i} className={cn('w-4 h-4 rounded-full border-2 transition-all duration-150',
              i < pinInput.length
                ? pinError ? 'bg-red-500 border-red-500' : 'bg-[var(--color-primary-500)] border-[var(--color-primary-500)]'
                : 'border-[var(--border-default)]'
            )} />
          ))}
        </motion.div>

        {/* Tuş takımı */}
        <div className="grid grid-cols-3 gap-3">
          {PIN_KEYS.map((key, i) => key === '' ? (
            <div key={i} />
          ) : (
            <button key={i} onClick={() => onKey(key)} disabled={loggingIn}
              className={cn(
                'h-14 rounded-2xl text-xl font-bold transition-all active:scale-95',
                key === '⌫'
                  ? 'text-[var(--text-muted)] hover:bg-[var(--bg-subtle)]'
                  : 'bg-[var(--bg-subtle)] text-[var(--text-primary)] hover:bg-[var(--border-default)]'
              )}>
              {key === '⌫' ? <Delete size={20} className="mx-auto" /> : key}
            </button>
          ))}
        </div>

        {pinError && (
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center text-sm text-red-500 font-semibold mt-4">
            Yanlış PIN. Tekrar dene.
          </motion.p>
        )}

        {loggingIn && (
          <div className="absolute inset-0 rounded-3xl bg-[var(--bg-surface)]/80 flex items-center justify-center">
            <div className="w-8 h-8 rounded-full border-2 border-[var(--color-primary-500)] border-t-transparent animate-spin" />
          </div>
        )}
      </motion.div>
    </motion.div>
  )
}

// ── PIN Kurulum Adımı (profil oluştururken) ───────────────────────────────────

function PinSetupStep({ step, pin, setPin, firstPin, saving, onBack, onSkip, onConfirm }: {
  step: 'pin' | 'pinConfirm'
  pin: string
  setPin: (v: string) => void
  firstPin: string
  saving: boolean
  onBack: () => void
  onSkip: () => Promise<void>
  onConfirm: () => Promise<void>
}) {
  const [show, setShow] = useState(false)
  const mismatch = step === 'pinConfirm' && pin.length === 4 && pin !== firstPin

  return (
    <div>
      <div className="flex items-center gap-2 mb-4">
        <button onClick={onBack} className="text-[var(--text-faint)] hover:text-[var(--text-primary)] transition-colors">
          <X size={16} />
        </button>
        <p className="font-semibold text-[var(--text-primary)]">
          {step === 'pin' ? 'PIN Belirle (İsteğe Bağlı)' : 'PIN Tekrar'}
        </p>
      </div>
      <p className="text-xs text-[var(--text-muted)] mb-4">
        {step === 'pin'
          ? 'Profilini korumak için 4 haneli PIN belirle. İstemezsen geç.'
          : 'Aynı PIN\'i tekrar gir.'}
      </p>
      <div className="relative mb-4">
        <input
          type={show ? 'text' : 'password'}
          inputMode="numeric"
          maxLength={4}
          value={pin}
          onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
          placeholder="••••"
          className={cn(
            'w-full h-14 px-4 pr-12 rounded-xl text-center text-2xl font-bold tracking-widest border-2 outline-none transition-colors bg-[var(--bg-subtle)] text-[var(--text-primary)]',
            mismatch ? 'border-red-400 focus:border-red-400' : 'border-[var(--border-default)] focus:border-[var(--color-primary-500)]'
          )}
          autoFocus
        />
        <button onClick={() => setShow(s => !s)} className="absolute right-4 top-1/2 -translate-y-1/2 text-[var(--text-faint)]">
          {show ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      </div>
      {mismatch && <p className="text-xs text-red-500 mb-3">PIN'ler eşleşmiyor.</p>}

      <div className="flex gap-2">
        {step === 'pin' && (
          <Button variant="ghost" fullWidth onClick={onSkip} disabled={saving}>PIN'siz Devam</Button>
        )}
        <Button fullWidth
          disabled={pin.length !== 4 || (step === 'pinConfirm' && pin !== firstPin) || saving}
          loading={saving}
          leftIcon={step === 'pinConfirm' ? <Check size={15} /> : undefined}
          onClick={onConfirm}>
          {step === 'pin' ? 'Onayla' : 'Profil Oluştur'}
        </Button>
      </div>
    </div>
  )
}
