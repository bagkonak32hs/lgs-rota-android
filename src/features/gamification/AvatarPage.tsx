import { useState } from 'react'
import { motion } from 'framer-motion'
import { Check, Sparkles } from 'lucide-react'
import { useStudentStore } from '@app/stores/studentStore'
import { studentService } from '@engines/student/StudentService'
import { cn } from '@utils/cn'

const AVATAR_BASES = [
  { id: 'fox', emoji: '🦊', name: 'Tilki' },
  { id: 'owl', emoji: '🦉', name: 'Baykuş' },
  { id: 'lion', emoji: '🦁', name: 'Aslan' },
  { id: 'penguin', emoji: '🐧', name: 'Penguen' },
  { id: 'dragon', emoji: '🐉', name: 'Ejderha' },
  { id: 'robot', emoji: '🤖', name: 'Robot' },
  { id: 'ninja', emoji: '🥷', name: 'Ninja' },
  { id: 'wizard', emoji: '🧙', name: 'Büyücü' },
  { id: 'astronaut', emoji: '👨‍🚀', name: 'Astronot' },
  { id: 'scientist', emoji: '🧑‍🔬', name: 'Bilim İnsanı' },
  { id: 'default', emoji: '😊', name: 'Mutlu Yüz' },
  { id: 'cat', emoji: '🐱', name: 'Kedi' },
]

const THEMES = [
  { id: 'blue', name: 'Okyanus', bg: '#EFF6FF', ring: '#3B82F6' },
  { id: 'purple', name: 'Galaksi', bg: '#F5F3FF', ring: '#8B5CF6' },
  { id: 'green', name: 'Orman', bg: '#F0FDF4', ring: '#22C55E' },
  { id: 'amber', name: 'Güneş', bg: '#FFFBEB', ring: '#F59E0B' },
  { id: 'rose', name: 'Gün Batımı', bg: '#FFF1F2', ring: '#F43F5E' },
  { id: 'teal', name: 'Derin Deniz', bg: '#F0FDFA', ring: '#14B8A6' },
]

const ACCESSORIES = [
  { id: 'crown', emoji: '👑', name: 'Taç' },
  { id: 'glasses', emoji: '🕶️', name: 'Gözlük' },
  { id: 'hat', emoji: '🎩', name: 'Şapka' },
  { id: 'star', emoji: '⭐', name: 'Yıldız' },
  { id: 'lightning', emoji: '⚡', name: 'Şimşek' },
  { id: 'fire', emoji: '🔥', name: 'Ateş' },
]

export default function AvatarPage() {
  const profile = useStudentStore((s) => s.profile)
  const setStudentData = useStudentStore((s) => s.setStudentData)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  const [selectedBase, setSelectedBase] = useState(profile?.avatar.baseId ?? 'default')
  const [selectedTheme, setSelectedTheme] = useState(profile?.avatar.themeId ?? 'blue')
  const [selectedAcc, setSelectedAcc] = useState<string[]>(profile?.avatar.accessories ?? [])

  if (!profile) return null

  function toggleAcc(id: string) {
    setSelectedAcc((prev) =>
      prev.includes(id) ? prev.filter((a) => a !== id) : [...prev, id].slice(-2)
    )
  }

  async function handleSave() {
    if (!profile || saving) return
    setSaving(true)
    const newAvatar = { baseId: selectedBase, themeId: selectedTheme, accessories: selectedAcc }
    await studentService.updateProfile(profile.id, { avatar: newAvatar })
    setStudentData({ profile: { ...profile, avatar: newAvatar } })
    setSaving(false)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  const baseEmoji = AVATAR_BASES.find((b) => b.id === selectedBase)?.emoji ?? '😊'
  const theme = THEMES.find((t) => t.id === selectedTheme) ?? THEMES[0]
  const accEmojis = selectedAcc.map((id) => ACCESSORIES.find((a) => a.id === id)?.emoji ?? '')

  return (
    <div className="p-4 md:p-6 max-w-xl mx-auto">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-black text-(--text-primary)">Avatar</h1>
        <p className="text-(--text-muted) text-sm mt-1">Karakterini özelleştir</p>
      </motion.div>

      {/* Preview */}
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.1 }}
        className="mt-6 flex justify-center"
      >
        <div
          className="w-32 h-32 rounded-3xl flex flex-col items-center justify-center text-5xl shadow-lg relative"
          style={{ backgroundColor: theme.bg, border: `3px solid ${theme.ring}` }}
        >
          {baseEmoji}
          {accEmojis.length > 0 && (
            <div className="absolute -top-3 -right-3 text-2xl">
              {accEmojis[0]}
            </div>
          )}
          {accEmojis.length > 1 && (
            <div className="absolute -bottom-3 -left-3 text-2xl">
              {accEmojis[1]}
            </div>
          )}
        </div>
      </motion.div>

      <p className="text-center text-sm text-(--text-muted) mt-2">{profile.name}</p>

      {/* Base character */}
      <section className="mt-6">
        <h2 className="text-xs font-bold text-(--text-muted) uppercase tracking-widest mb-3">
          Karakter
        </h2>
        <div className="grid grid-cols-6 gap-2">
          {AVATAR_BASES.map((base) => (
            <motion.button
              key={base.id}
              whileTap={{ scale: 0.9 }}
              onClick={() => setSelectedBase(base.id)}
              className={cn(
                'aspect-square rounded-2xl text-2xl flex items-center justify-center border-2 transition-all',
                selectedBase === base.id
                  ? 'border-(--color-primary-500) bg-(--color-primary-50) scale-110'
                  : 'border-(--border-subtle) bg-(--bg-surface) hover:border-(--border-default)'
              )}
              title={base.name}
            >
              {base.emoji}
            </motion.button>
          ))}
        </div>
      </section>

      {/* Theme */}
      <section className="mt-6">
        <h2 className="text-xs font-bold text-(--text-muted) uppercase tracking-widest mb-3">
          Renk Teması
        </h2>
        <div className="grid grid-cols-6 gap-2">
          {THEMES.map((t) => (
            <motion.button
              key={t.id}
              whileTap={{ scale: 0.9 }}
              onClick={() => setSelectedTheme(t.id)}
              className={cn(
                'w-full aspect-square rounded-2xl flex items-center justify-center border-2 transition-all',
                selectedTheme === t.id ? 'scale-110' : ''
              )}
              style={{
                backgroundColor: t.bg,
                borderColor: selectedTheme === t.id ? t.ring : 'var(--border-subtle)',
              }}
              title={t.name}
            >
              {selectedTheme === t.id && (
                <Check size={14} style={{ color: t.ring }} strokeWidth={3} />
              )}
            </motion.button>
          ))}
        </div>
      </section>

      {/* Accessories */}
      <section className="mt-6">
        <h2 className="text-xs font-bold text-(--text-muted) uppercase tracking-widest mb-1">
          Aksesuarlar
        </h2>
        <p className="text-xs text-(--text-faint) mb-3">En fazla 2 aksesuar seçilebilir</p>
        <div className="grid grid-cols-6 gap-2">
          {ACCESSORIES.map((acc) => (
            <motion.button
              key={acc.id}
              whileTap={{ scale: 0.9 }}
              onClick={() => toggleAcc(acc.id)}
              className={cn(
                'aspect-square rounded-2xl text-2xl flex items-center justify-center border-2 transition-all',
                selectedAcc.includes(acc.id)
                  ? 'border-(--color-primary-500) bg-(--color-primary-50) scale-110'
                  : 'border-(--border-subtle) bg-(--bg-surface) hover:border-(--border-default)'
              )}
              title={acc.name}
            >
              {acc.emoji}
            </motion.button>
          ))}
        </div>
      </section>

      {/* Save */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.3 }}
        className="mt-8 pb-4"
      >
        <button
          onClick={handleSave}
          disabled={saving}
          className={cn(
            'w-full py-3 rounded-2xl font-bold text-white transition-all flex items-center justify-center gap-2',
            saved
              ? 'bg-green-500'
              : 'bg-(--color-primary-600) hover:bg-(--color-primary-700) active:scale-95'
          )}
        >
          {saved ? (
            <>
              <Check size={18} strokeWidth={3} />
              Kaydedildi!
            </>
          ) : saving ? (
            'Kaydediliyor...'
          ) : (
            <>
              <Sparkles size={18} />
              Kaydet
            </>
          )}
        </button>
      </motion.div>
    </div>
  )
}
