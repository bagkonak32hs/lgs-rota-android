import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Play, Heart, Trash2 } from 'lucide-react'
import { useStudentStore } from '@app/stores/studentStore'
import { supabase as _supabase } from '@storage/supabase/client'
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const sb = _supabase as any
import { questionRepository } from '@storage/supabase/SupabaseQuestionRepository'
import { FullscreenLoader } from '@components/ui/FullscreenLoader'
import type { FavoriteQuestion, Question } from '@core/types'
import { cn } from '@utils/cn'

const SUBJECT_COLORS: Record<string, string> = {
  matematik: '#6366F1',
  turkce: '#EC4899',
  fen: '#22C55E',
  tarih: '#F59E0B',
  din: '#8B5CF6',
  ingilizce: '#14B8A6',
  sosyal: '#F97316',
  diger: '#6B7280',
}

const SUBJECT_LABELS: Record<string, string> = {
  matematik: 'Matematik',
  turkce: 'Türkçe',
  fen: 'Fen',
  tarih: 'Tarih',
  din: 'Din K.',
  ingilizce: 'İngilizce',
  sosyal: 'Sosyal',
  diger: 'Diğer',
}

interface FavoriteWithQuestion {
  fav: FavoriteQuestion
  question: Question | undefined
}

export default function FavoritesPage() {
  const navigate = useNavigate()
  const profile = useStudentStore((s) => s.profile)
  const [items, setItems] = useState<FavoriteWithQuestion[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!profile) return
    loadFavorites(profile.id).then((data) => {
      setItems(data)
      setLoading(false)
    })
  }, [profile])

  if (!profile || loading) return <FullscreenLoader message="Favoriler yükleniyor..." />

  async function handleRemove(favId: string) {
    await sb.from('favorite_questions').delete().eq('id', favId)
    setItems((prev) => prev.filter((i) => i.fav.id !== favId))
  }

  function startPractice() {
    const ids = items
      .filter((i) => i.question)
      .map((i) => i.fav.questionId)
      .slice(0, 20)
    if (ids.length === 0) return
    navigate(`/quiz/favorites?questionIds=${ids.join(',')}`)
  }

  return (
    <div className="px-4 md:px-6 pt-5 pb-24 lg:pb-8 max-w-2xl lg:max-w-none mx-auto">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mb-6">
        <div className="flex items-center gap-2.5 mb-1">
          <div className="w-9 h-9 rounded-xl bg-rose-500/10 flex items-center justify-center shrink-0">
            <Heart size={18} className="text-rose-500" fill="currentColor" />
          </div>
          <h1
            className="text-2xl font-black text-[var(--text-primary)]"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Favorilerim
          </h1>
        </div>
        <p className="text-[var(--text-muted)] text-sm pl-0.5">
          {items.length > 0 ? `${items.length} favori soru kaydedildi` : 'Henüz favori eklenmedi'}
        </p>
      </motion.div>

      {/* Practice CTA */}
      {items.length > 0 && (
        <motion.button
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.08 }}
          onClick={startPractice}
          className="w-full flex items-center justify-center gap-2.5 py-3.5 rounded-2xl
                     bg-gradient-to-r from-[var(--color-primary-500)] to-[var(--color-secondary-500)]
                     text-white font-bold text-sm shadow-[var(--shadow-md)] mb-6
                     active:scale-95 transition-transform duration-150
                     hover:shadow-[var(--glow-primary)]"
        >
          <Play size={16} fill="white" />
          Favori Soruları Çöz ({Math.min(items.length, 20)})
        </motion.button>
      )}

      {/* Empty state */}
      {items.length === 0 && (
        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.1 }}
          className="flex flex-col items-center justify-center py-16 px-6 text-center"
        >
          <div className="relative mb-6">
            <div className="w-24 h-24 rounded-3xl bg-gradient-to-br from-rose-500/20 to-pink-500/10
                            flex items-center justify-center shadow-sm border border-rose-200/30">
              <Heart size={40} className="text-rose-400" />
            </div>
            <div className="absolute -top-1 -right-1 w-7 h-7 rounded-full bg-[var(--bg-surface)]
                            border-2 border-[var(--border-default)] flex items-center justify-center text-sm">
              💫
            </div>
          </div>
          <h2
            className="text-xl font-black text-[var(--text-primary)] mb-2"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Henüz favori yok
          </h2>
          <p className="text-sm text-[var(--text-muted)] leading-relaxed max-w-xs">
            Soru çözerken kalp ikonuna dokunarak soruları buraya ekleyebilirsin
          </p>
          <button
            onClick={() => navigate('/subjects')}
            className="mt-6 px-5 py-2.5 rounded-xl bg-[var(--bg-subtle)] text-[var(--text-secondary)]
                       text-sm font-semibold hover:bg-[var(--bg-muted)] transition-colors active:scale-95"
          >
            Derslere Git
          </button>
        </motion.div>
      )}

      {/* Question list */}
      {items.length > 0 && (
        <div className="space-y-3">
          {items.map((item, i) => (
            <FavoriteCard
              key={item.fav.id}
              item={item}
              index={i}
              onRemove={() => handleRemove(item.fav.id)}
              onPractice={() =>
                item.question && navigate(item.question.topicId ? `/quiz/topic?topicId=${item.question.topicId}` : `/quiz/favorites?questionIds=${item.question.id}`)
              }
            />
          ))}
        </div>
      )}
    </div>
  )
}

function FavoriteCard({
  item,
  index,
  onRemove,
  onPractice,
}: {
  item: FavoriteWithQuestion
  index: number
  onRemove: () => void
  onPractice: () => void
}) {
  const { fav, question } = item
  const subjectCode = question?.subjectCode ?? 'diger'
  const subjectColor = SUBJECT_COLORS[subjectCode] ?? '#6B7280'
  const subjectLabel = SUBJECT_LABELS[subjectCode] ?? subjectCode
  const addedDate = new Date(fav.addedAt).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' })

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.04 }}
    >
      <div
        className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] overflow-hidden
                   hover:shadow-[var(--shadow-sm)] transition-all duration-200"
        style={{ borderLeftColor: subjectColor, borderLeftWidth: '3px' }}
      >
        <div className="p-4">
          {/* Subject + date row */}
          <div className="flex items-center justify-between mb-2.5">
            <span
              className="text-[10px] font-black px-2 py-0.5 rounded-md tracking-wide"
              style={{ backgroundColor: `${subjectColor}18`, color: subjectColor }}
            >
              {subjectLabel}
            </span>
            <span className="text-[10px] text-[var(--text-faint)]">{addedDate}</span>
          </div>

          {/* Question text */}
          <p className="text-sm font-medium text-[var(--text-primary)] leading-relaxed mb-3">
            {question?.content.text ?? 'Soru bulunamadı'}
          </p>

          {/* Note + actions row */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex-1 min-w-0">
              {fav.note && (
                <p className="text-[10px] text-[var(--text-muted)] italic leading-snug">
                  "{fav.note}"
                </p>
              )}
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                onClick={onPractice}
                className={cn(
                  'flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all active:scale-95',
                  question
                    ? 'bg-[var(--color-primary-500)]/10 text-[var(--color-primary-500)] hover:bg-[var(--color-primary-500)]/20'
                    : 'opacity-30 cursor-not-allowed bg-[var(--bg-subtle)] text-[var(--text-faint)]'
                )}
              >
                <Play size={11} fill="currentColor" />
                Çöz
              </button>
              <button
                onClick={onRemove}
                className="w-8 h-8 rounded-xl bg-rose-500/10 text-rose-500 flex items-center justify-center
                           hover:bg-rose-500/20 transition-colors active:scale-95"
              >
                <Trash2 size={13} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  )
}

async function loadFavorites(studentId: string): Promise<FavoriteWithQuestion[]> {
  const { data: rows } = await sb
    .from('favorite_questions')
    .select('*')
    .eq('student_id', studentId)
    .order('created_at', { ascending: false })

  if (!rows?.length) return []

  const favs: FavoriteQuestion[] = (rows as Record<string, unknown>[]).map((r) => ({
    id:         r.id as string,
    studentId:  r.student_id as string,
    questionId: r.question_id as string,
    addedAt:    new Date(r.created_at as string).getTime(),
    note:       r.note as string | undefined,
  }))

  const questionIds = favs.map((f) => f.questionId)
  const questions = await questionRepository.getByIds(questionIds)
  const qMap = new Map(questions.map((q) => [q.id, q]))

  return favs.map((fav) => ({ fav, question: qMap.get(fav.questionId) }))
}

export async function addFavorite(studentId: string, questionId: string): Promise<string> {
  const id = crypto.randomUUID()
  await sb.from('favorite_questions').upsert({
    id,
    student_id:  studentId,
    question_id: questionId,
  }, { onConflict: 'student_id,question_id' })
  return id
}

export async function removeFavorite(studentId: string, questionId: string): Promise<void> {
  await sb.from('favorite_questions').delete()
    .eq('student_id', studentId)
    .eq('question_id', questionId)
}

export async function isFavorite(studentId: string, questionId: string): Promise<boolean> {
  const { count } = await sb
    .from('favorite_questions')
    .select('*', { count: 'exact', head: true })
    .eq('student_id', studentId)
    .eq('question_id', questionId)
  return (count ?? 0) > 0
}
