import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { School,
  Moon, Sun, Bell, Download, Upload, Trash2,
  ChevronRight, Shield, Info, LogOut, Users, Lock, KeyRound, Eye, EyeOff, CheckCircle2
} from 'lucide-react'
import { SCHOOL_ENABLED } from '@engines/license/schoolLicense'
import { useStudentStore } from '@app/stores/studentStore'
import { useAppStore } from '@app/stores/appStore'
import { TARGET_SCHOOLS_CATALOG } from '@engines/exam/LGSScoreEstimator'
import { studentService } from '@engines/student/StudentService'
import { backupService } from '@engines/backup/BackupService'
import { studentRepository } from '@storage/supabase/SupabaseStudentRepository'
import { supabase as _supabase } from '@storage/supabase/client'
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const sb = _supabase as any
import { cn } from '@utils/cn'

type ThemeMode = 'light' | 'dark' | 'system'

export default function SettingsPage() {
  const navigate = useNavigate()
  const profile = useStudentStore((s) => s.profile)
  const reset = useStudentStore((s) => s.reset)
  const theme = useAppStore((s) => s.themeMode)
  const setThemeMode = useAppStore((s) => s.setThemeMode)
  const dyslexicFont = useAppStore((s) => s.dyslexicFont)
  const setDyslexicFont = useAppStore((s) => s.setDyslexicFont)
  const [soundEnabled, setSoundEnabled] = useState(true)
  const [notifEnabled, setNotifEnabled] = useState(false)
  const [backupMsg, setBackupMsg] = useState<string | null>(null)
  const [importing, setImporting] = useState(false)
  const [authEmail, setAuthEmail] = useState<string | null>(null)
  const [authProvider, setAuthProvider] = useState<string>('email')
  const [pwOpen, setPwOpen] = useState(false)
  const [newPass, setNewPass] = useState('')
  const [confirmPass, setConfirmPass] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [pwLoading, setPwLoading] = useState(false)
  const [pwError, setPwError] = useState<string | null>(null)
  const [pwSuccess, setPwSuccess] = useState<string | null>(null)

  useEffect(() => {
    _supabase.auth.getUser().then(({ data }) => {
      if (data?.user) {
        setAuthEmail(data.user.email ?? null)
        const providers = (data.user.app_metadata?.providers as string[] | undefined) ?? []
        const primary = (data.user.app_metadata?.provider as string | undefined) ?? providers[0] ?? 'email'
        setAuthProvider(primary)
      }
    }).catch(() => {})
  }, [])

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault()
    setPwError(null)
    setPwSuccess(null)
    if (newPass.length < 6) {
      setPwError('Yeni şifre en az 6 karakter olmalıdır.')
      return
    }
    if (newPass !== confirmPass) {
      setPwError('Şifreler birbiriyle eşleşmiyor.')
      return
    }
    setPwLoading(true)
    try {
      const { error } = await _supabase.auth.updateUser({ password: newPass })
      if (error) {
        setPwError(
          error.message.includes('same_password')
            ? 'Yeni şifreniz mevcut şifrenizle aynı olamaz.'
            : error.message.includes('reauthentication')
              ? 'Güvenlik nedeniyle yeniden giriş yapmanız gerekiyor.'
              : 'Şifre güncellenemedi. Lütfen tekrar deneyin.'
        )
      } else {
        setPwSuccess('Şifreniz başarıyla güncellendi!')
        setNewPass('')
        setConfirmPass('')
      }
    } catch {
      setPwError('Bağlantı hatası. Lütfen tekrar deneyin.')
    } finally {
      setPwLoading(false)
    }
  }

  function applyTheme(mode: ThemeMode) {
    setThemeMode(mode)
  }

  async function handleExport() {
    if (!profile) return
    try {
      const json = await backupService.exportBackup(profile.id)
      const date = new Date().toISOString().slice(0, 10)
      backupService.downloadFile(json, `sinav-kocum-yedek-${date}.json`)
      setBackupMsg('Yedek indirildi!')
    } catch {
      setBackupMsg('Yedek alınamadı')
    }
    setTimeout(() => setBackupMsg(null), 3000)
  }

  function handleImport() {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = '.json'
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0]
      if (!file) return
      setImporting(true)
      try {
        const text = await file.text()
        const result = await backupService.importBackup(text)
        setBackupMsg(`${result.studentName} verisi geri yüklendi`)
      } catch {
        setBackupMsg('Yedek dosyası okunamadı')
      }
      setImporting(false)
      setTimeout(() => setBackupMsg(null), 3000)
    }
    input.click()
  }

  function handleLogout() {
    navigate('/login', { replace: true })
    reset()
    _supabase.auth.signOut().catch(() => {})
  }

  async function handleDeleteAccount() {
    if (!profile) return
    if (!window.confirm(`${profile.name} profilini ve tüm verilerini silmek istediğinden emin misin?`)) return
    const pid = profile.id
    navigate('/login', { replace: true })
    _supabase.auth.signOut().catch(() => {})
    // Arka planda veriler silinir
    Promise.all([
      sb.from('quiz_sessions').delete().eq('student_id', pid),
      sb.from('exam_attempts').delete().eq('student_id', pid),
      sb.from('exam_results').delete().eq('student_id', pid),
      sb.from('xp_log').delete().eq('student_id', pid),
      sb.from('student_achievements').delete().eq('student_id', pid),
      sb.from('student_stats').delete().eq('student_id', pid),
      sb.from('topic_mastery').delete().eq('student_id', pid),
      sb.from('mistake_records').delete().eq('student_id', pid),
      sb.from('favorite_questions').delete().eq('student_id', pid),
    ]).then(() => studentRepository.delete(pid)).catch(() => {})
    reset()
  }

  return (
    <div className="px-4 md:px-6 pt-5 pb-24 lg:pb-8 max-w-2xl lg:max-w-none mx-auto">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
        <h1
          className="text-3xl font-black text-[var(--text-primary)]"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          Ayarlar
        </h1>
      </motion.div>

      {/* Theme */}
      <Section title="Görünüm" delay={0.05}>
        <div className="p-3">
          <div className="flex gap-2 p-1.5 bg-[var(--bg-subtle)] rounded-2xl">
            {([['light', '☀️', 'Açık'], ['system', '🖥️', 'Sistem'], ['dark', '🌙', 'Koyu']] as const).map(
              ([mode, icon, label]) => (
                <button
                  key={mode}
                  onClick={() => applyTheme(mode)}
                  className={cn(
                    'flex-1 flex flex-col items-center py-2.5 rounded-xl text-xs font-semibold transition-all active:scale-95',
                    theme === mode
                      ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-[var(--shadow-sm)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)]'
                  )}
                >
                  <span className="text-xl mb-0.5">{icon}</span>
                  {label}
                </button>
              )
            )}
          </div>
        </div>
      </Section>

      {/* Preferences */}
      <Section title="Tercihler" delay={0.1}>
        <ToggleRow
          label="Disleksi Dostu Yazı Tipi"
          description="Lexend fontu ve geniş harf/satır aralığı"
          enabled={dyslexicFont}
          onToggle={() => setDyslexicFont(!dyslexicFont)}
          icon={<Info size={16} className={dyslexicFont ? 'text-[var(--color-primary-500)]' : 'text-[var(--text-muted)]'} />}
          iconBg={dyslexicFont ? 'bg-[var(--color-primary-500)]/10' : 'bg-[var(--bg-subtle)]'}
        />
        <ToggleRow
          label="Ses Efektleri"
          description="Doğru/yanlış ses efektleri"
          enabled={soundEnabled}
          onToggle={() => setSoundEnabled(!soundEnabled)}
          icon={soundEnabled ? <Sun size={16} className="text-amber-500" /> : <Moon size={16} className="text-indigo-400" />}
          iconBg={soundEnabled ? 'bg-amber-500/10' : 'bg-indigo-500/10'}
        />
        <ToggleRow
          label="Bildirimler"
          description="Günlük çalışma hatırlatmaları"
          enabled={notifEnabled}
          onToggle={() => {
            if (!notifEnabled) {
              Notification.requestPermission().then((perm) => {
                if (perm === 'granted') setNotifEnabled(true)
              })
            } else {
              setNotifEnabled(false)
            }
          }}
          icon={<Bell size={16} className={notifEnabled ? 'text-[var(--color-primary-500)]' : 'text-[var(--text-muted)]'} />}
          iconBg={notifEnabled ? 'bg-[var(--color-primary-500)]/10' : 'bg-[var(--bg-subtle)]'}
        />
        {profile && (
          <div className="px-4 py-3 border-t border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-[var(--text-primary)]">Hedef Lise</p>
              <p className="text-xs text-[var(--text-muted)]">Deneme sonuçlarında puan/net kıyaslaması için</p>
            </div>
            <select
              value={profile.targetSchool ?? ''}
              onChange={async (e) => {
                const val = e.target.value || undefined
                await studentService.updateProfile(profile.id, { targetSchool: val })
                useStudentStore.getState().setStudentData({ profile: { ...profile, targetSchool: val } })
              }}
              aria-label="Hedef Lise seçimi"
              className="text-xs font-semibold px-3 py-2 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-default)] text-[var(--text-primary)] w-full sm:w-auto sm:max-w-[260px]"
            >
              <option value="">Seçilmedi</option>
              {TARGET_SCHOOLS_CATALOG.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.baseScore})
                </option>
              ))}
            </select>
          </div>
        )}
      </Section>

      {/* Backup */}
      <Section title="Veri Yönetimi" delay={0.15}>
        <ActionRow
          label="Yedek Al"
          description="Verilerini .json dosyasına kaydet"
          icon={<Download size={16} className="text-blue-500" />}
          iconBg="bg-blue-500/10"
          onClick={handleExport}
        />
        <ActionRow
          label={importing ? 'Yükleniyor...' : 'Yedeği Geri Yükle'}
          description="Daha önce alınan yedekten geri yükle"
          icon={<Upload size={16} className="text-emerald-500" />}
          iconBg="bg-emerald-500/10"
          onClick={handleImport}
        />
        {backupMsg && (
          <motion.p
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-xs text-emerald-600 font-semibold px-4 pb-3"
          >
            {backupMsg}
          </motion.p>
        )}
      </Section>

      {/* Parent */}
      <Section title="Veli" delay={0.18}>
        <ActionRow
          label="Veli Paneli"
          description="Öğrenci istatistiklerini ve ilerlemeyi görüntüle"
          icon={<Users size={16} className="text-emerald-500" />}
          iconBg="bg-emerald-500/10"
          onClick={() => navigate('/parent')}
          showArrow
        />
      </Section>

      {SCHOOL_ENABLED && (
        <Section title="Okul" delay={0.19}>
          <ActionRow
            label="Okulum"
            description="Sınıfına katıl; ödev, deneme ve duyurularını gör"
            icon={<School size={16} className="text-indigo-500" />}
            iconBg="bg-indigo-500/10"
            onClick={() => navigate('/okulum')}
            showArrow
          />
        </Section>
      )}

      {/* Account */}
      <Section title="Hesap" delay={0.2}>
        {authEmail && (
          <div className="border-b border-[var(--border-subtle)]">
            <ActionRow
              label={authProvider === 'google' ? 'Şifre Belirle / Değiştir' : 'Şifre Değiştir'}
              description={`${authEmail} (${authProvider === 'google' ? 'Google hesabı' : 'E-posta & Şifre'})`}
              icon={<KeyRound size={16} className="text-indigo-500" />}
              iconBg="bg-indigo-500/10"
              onClick={() => {
                setPwOpen((v) => !v)
                setPwError(null)
                setPwSuccess(null)
              }}
              showArrow
            />
            {pwOpen && (
              <form onSubmit={handleChangePassword} className="px-4 pb-4 pt-1 space-y-2.5">
                <div className="relative">
                  <input
                    type={showPass ? 'text' : 'password'}
                    value={newPass}
                    onChange={(e) => setNewPass(e.target.value)}
                    placeholder="Yeni şifre (en az 6 karakter)"
                    className="w-full px-3 py-2 pr-9 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-default)] text-xs text-[var(--text-primary)]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((v) => !v)}
                    aria-label="Şifreyi göster"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
                  >
                    {showPass ? <EyeOff size={14} /> : <Eye size={14} />}
                  </button>
                </div>
                <input
                  type={showPass ? 'text' : 'password'}
                  value={confirmPass}
                  onChange={(e) => setConfirmPass(e.target.value)}
                  placeholder="Yeni şifre (tekrar)"
                  className="w-full px-3 py-2 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-default)] text-xs text-[var(--text-primary)]"
                />
                {pwError && <p className="text-xs font-semibold text-rose-500">{pwError}</p>}
                {pwSuccess && (
                  <p className="text-xs font-semibold text-emerald-500 flex items-center gap-1">
                    <CheckCircle2 size={13} />
                    {pwSuccess}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={pwLoading}
                  className="w-full py-2 rounded-xl bg-indigo-500 hover:bg-indigo-600 text-white text-xs font-bold disabled:opacity-50 transition-colors"
                >
                  {pwLoading ? 'Güncelleniyor...' : 'Şifreyi Kaydet'}
                </button>
              </form>
            )}
          </div>
        )}
        <ActionRow
          label="Abonelik / Lisans"
          description="Mevcut planını görüntüle ve yönet"
          icon={<Shield size={16} className="text-indigo-500" />}
          iconBg="bg-indigo-500/10"
          onClick={() => navigate('/license')}
          showArrow
        />
        <ActionRow
          label="Gizlilik Politikası"
          description="Veri kullanımı ve KVKK haklarınız"
          icon={<Lock size={16} className="text-indigo-500" />}
          iconBg="bg-indigo-500/10"
          onClick={() => navigate('/privacy')}
          showArrow
        />
        <ActionRow
          label="Hakkında"
          description="Sürüm ve uygulama bilgileri"
          icon={<Info size={16} className="text-[var(--text-muted)]" />}
          iconBg="bg-[var(--bg-subtle)]"
          onClick={() => navigate('/about')}
          showArrow
        />
        <ActionRow
          label="Profil Değiştir"
          description="Farklı bir profille giriş yap"
          icon={<LogOut size={16} className="text-[var(--text-muted)]" />}
          iconBg="bg-[var(--bg-subtle)]"
          onClick={handleLogout}
        />
      </Section>

      {/* Danger zone */}
      {profile && (
        <Section title="Tehlikeli Bölge" delay={0.25}>
          <button
            onClick={handleDeleteAccount}
            className="w-full flex items-center gap-3 p-4 hover:bg-rose-500/5 transition-colors group active:scale-[0.98]"
          >
            <div className="w-10 h-10 rounded-xl bg-rose-500/10 flex items-center justify-center shrink-0
                            group-hover:bg-rose-500/20 transition-colors">
              <Trash2 size={16} className="text-rose-500" />
            </div>
            <div className="flex-1 text-left">
              <p className="text-sm font-bold text-rose-600">Profili Sil</p>
              <p className="text-xs text-[var(--text-muted)]">{profile.name} ve tüm verileri kalıcı olarak sil</p>
            </div>
          </button>
          <button
            type="button"
            onClick={async () => {
              if (!window.confirm('Hesabınızın ve tüm verilerinizin kalıcı olarak silinmesi için talep oluşturulsun mu?')) return
              const { data: userData } = await _supabase.auth.getUser()
              if (userData.user) {
                const { error } = await (_supabase as any).from('account_deletion_requests').insert({
                  user_id: userData.user.id,
                  email: userData.user.email ?? null,
                  reason: 'Uygulama içi hesap silme talebi',
                })
                if (error) {
                  window.alert('Talep kaydedilemedi. Lütfen info@lgsrota.com.tr adresine yazın.')
                  return
                }
              }
              await handleLogout()
            }}
            className="w-full flex items-center gap-3 p-4 hover:bg-rose-500/5 transition-colors group active:scale-[0.98]"
          >
            <div className="w-10 h-10 rounded-xl bg-rose-500/10 flex items-center justify-center shrink-0">
              <Trash2 size={16} className="text-rose-500" />
            </div>
            <div className="flex-1 text-left">
              <p className="text-sm font-bold text-rose-600">Hesap Silme Talebi Oluştur</p>
              <p className="text-xs text-[var(--text-muted)]">
                Tüm hesap verilerini silme talebi (Web: https://bagkonak32hs.github.io/lgs-rota-android/delete-account.html)
              </p>
            </div>
          </button>
        </Section>
      )}
    </div>
  )
}

function Section({ title, children, delay }: { title: string; children: React.ReactNode; delay?: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: delay ?? 0 }}
      className="mt-7"
    >
      <p className="text-xs font-semibold text-[var(--text-faint)] mb-2.5 px-0.5">{title}</p>
      <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] overflow-hidden divide-y divide-[var(--border-subtle)]">
        {children}
      </div>
    </motion.div>
  )
}

function ToggleRow({
  label, description, enabled, onToggle, icon, iconBg,
}: {
  label: string; description: string; enabled: boolean; onToggle: () => void; icon: React.ReactNode; iconBg: string
}) {
  return (
    <div className="flex items-center gap-3 px-4 py-3.5">
      <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors', iconBg)}>
        {icon}
      </div>
      <div className="flex-1">
        <p className="text-sm font-semibold text-[var(--text-primary)]">{label}</p>
        <p className="text-xs text-[var(--text-muted)] mt-0.5">{description}</p>
      </div>
      <button
        onClick={onToggle}
        className={cn(
          'w-12 h-6.5 rounded-full transition-all relative shrink-0 focus:outline-none',
          enabled ? 'bg-[var(--color-primary-500)]' : 'bg-[var(--border-default)]'
        )}
        style={{ height: '26px' }}
        role="switch"
        aria-checked={enabled}
      >
        <span
          className={cn(
            'absolute top-0.5 w-5 h-5 rounded-full bg-white shadow-sm transition-all duration-200',
            enabled ? 'left-[calc(100%-22px)]' : 'left-0.5'
          )}
        />
      </button>
    </div>
  )
}

function ActionRow({
  label, description, icon, iconBg, onClick, showArrow,
}: {
  label: string; description: string; icon: React.ReactNode; iconBg: string; onClick: () => void; showArrow?: boolean
}) {
  return (
    <button
      onClick={onClick}
      className="w-full flex items-center gap-3 px-4 py-3.5 hover:bg-[var(--bg-subtle)] transition-colors text-left active:scale-[0.98]"
    >
      <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center shrink-0', iconBg)}>
        {icon}
      </div>
      <div className="flex-1">
        <p className="text-sm font-semibold text-[var(--text-primary)]">{label}</p>
        <p className="text-xs text-[var(--text-muted)] mt-0.5">{description}</p>
      </div>
      {showArrow && <ChevronRight size={14} className="text-[var(--text-faint)] shrink-0" />}
    </button>
  )
}
