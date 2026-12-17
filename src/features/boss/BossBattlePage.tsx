import { useEffect, useState, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Home, RotateCcw, Swords, Copy, Users } from 'lucide-react'
import { useStudentStore } from '@app/stores/studentStore'
import { gamificationService } from '@engines/gamification/GamificationService'
import { awardSpecialBadge } from '@engines/gamification/BadgeEngine'
import { useNotificationStore } from '@app/stores/notificationStore'
import { supabase as _supabase } from '@storage/supabase/client'
import { XP_REWARDS } from '@core/config'
import type { Question } from '@core/types'
import { FullscreenLoader } from '@components/ui/FullscreenLoader'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const sb = _supabase as any

type Phase = 'intro' | 'battle' | 'victory' | 'defeat'

const BOSS_NAMES = ['Kara Büyücü', 'Ejderha', 'Demir Savaşçı', 'Gölge Patron', 'Ateş Canavar']
const BOSS_EMOJIS = ['🧙‍♂️', '🐉', '⚔️', '👤', '🔥']

export default function BossBattlePage() {
  const { topicId } = useParams<{ topicId: string }>()
  const navigate = useNavigate()
  const profile = useStudentStore((s) => s.profile)
  const { addNotification } = useNotificationStore()

  const [phase, setPhase] = useState<Phase>('intro')
  const [question, setQuestion] = useState<Question | null>(null)
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState<string | null>(null)
  const [bossHp, setBossHp] = useState(100)
  const [playerHp, setPlayerHp] = useState(100)
  const [shake, setShake] = useState(false)
  const [inviteCopied, setInviteCopied] = useState(false)
  const [joinCode, setJoinCode] = useState('')

  const bossIndex = topicId ? topicId.charCodeAt(topicId.length - 1) % BOSS_NAMES.length : 0
  const bossName = BOSS_NAMES[bossIndex]
  const bossEmoji = BOSS_EMOJIS[bossIndex]

  useEffect(() => {
    if (!profile || !topicId) return
    loadBossQuestion()
  }, [profile, topicId])

  async function loadBossQuestion() {
    if (!topicId) return
    setLoading(true)
    try {
      const { data } = await sb
        .from('questions')
        .select('*')
        .eq('topic_id', topicId)
        .in('difficulty', ['hard', 'very_hard'])
        .limit(10)

      if (!data || data.length === 0) {
        // Fallback: any question from this topic
        const { data: fallback } = await sb
          .from('questions')
          .select('*')
          .eq('topic_id', topicId)
          .limit(10)
        if (!fallback || fallback.length === 0) { navigate(-1); return }
        const raw = fallback[Math.floor(Math.random() * fallback.length)]
        setQuestion(mapQuestion(raw))
      } else {
        const raw = data[Math.floor(Math.random() * data.length)]
        setQuestion(mapQuestion(raw))
      }
    } catch {
      navigate(-1)
      return
    }
    setLoading(false)

    // Show intro for 2.5s then transition to battle
    setTimeout(() => setPhase('battle'), 2500)
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  function mapQuestion(raw: any): Question {
    return {
      id: raw.id,
      topicId: raw.topic_id,
      subjectCode: raw.subject_code,
      grade: raw.grade,
      type: raw.type ?? 'multiple_choice',
      content: { text: raw.content_text ?? '' },
      options: raw.options ?? [],
      correctAnswer: raw.correct_answer,
      difficulty: raw.difficulty,
      skills: [],
      tags: [],
      points: raw.difficulty === 'hard' ? 20 : 35,
      estimatedSeconds: 60,
      solution: raw.explanation ? { explanation: raw.explanation, whyCorrect: '', hints: [] } : undefined,
      metadata: {},
      reviewStatus: 'approved',
      version: 1,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    } as Question
  }

  const handleAnswer = useCallback(async (optionId: string) => {
    if (!question || selected || phase !== 'battle') return
    setSelected(optionId)

    const isCorrect = optionId === (Array.isArray(question.correctAnswer) ? question.correctAnswer[0] : question.correctAnswer)

    if (isCorrect) {
      // Boss takes 100% damage → victory
      setBossHp(0)
      setTimeout(async () => {
        setPhase('victory')
        if (profile) {
          try {
            await gamificationService.awardXP(profile.id, XP_REWARDS.boss_victory, 'bonus', 'Boss Savaşı kazanıldı!')
            const badge = await awardSpecialBadge(profile.id, 'patron-avcisi')
            addNotification({ type: 'xp_gain', title: `+${XP_REWARDS.boss_victory} XP Kazandın`, body: 'Boss Savaşı ödülü!', icon: '⚔️' })
            if (badge) {
              addNotification({ type: 'badge', title: 'Yeni Rozet!', body: badge.name, icon: badge.icon })
            }
          } catch { /* ignore */ }
        }
      }, 800)
    } else {
      // Player takes damage → defeat
      setPlayerHp(0)
      setShake(true)
      setTimeout(() => setShake(false), 600)
      setTimeout(() => setPhase('defeat'), 800)
    }
  }, [question, selected, phase, profile])

  if (loading || phase === 'intro') {
    return (
      <div className="fixed inset-0 flex flex-col items-center justify-center" style={{ background: 'linear-gradient(180deg, #0f0a2e 0%, #1a0a3e 50%, #2d0a0a 100%)', zIndex: 1040 }}>
        <AnimatePresence>
          {!loading && (
            <motion.div
              className="flex flex-col items-center gap-6 text-center px-6"
              initial={{ opacity: 0, scale: 0.5 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ type: 'spring', bounce: 0.5, duration: 0.8 }}
            >
              {/* Boss entrance */}
              <motion.div
                className="text-8xl"
                animate={{ y: [0, -12, 0], rotate: [-5, 5, -5] }}
                transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
              >
                {bossEmoji}
              </motion.div>

              {/* Dramatic title */}
              <div>
                <motion.p
                  className="text-xs font-bold tracking-widest uppercase mb-2"
                  style={{ color: 'rgba(251,146,60,0.8)' }}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.4 }}
                >
                  PATRON BÖLÜMÜ
                </motion.p>
                <motion.h1
                  className="text-4xl font-black text-white leading-tight"
                  style={{ fontFamily: 'var(--font-display)', textShadow: '0 0 40px rgba(251,146,60,0.6)' }}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.6 }}
                >
                  {bossName}
                </motion.h1>
                <motion.p
                  className="text-sm mt-2"
                  style={{ color: 'rgba(255,255,255,0.5)' }}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 1.0 }}
                >
                  Soruyu doğru yanıtla ve patronu yen!
                </motion.p>
              </div>

              {/* VS badge */}
              <motion.div
                className="flex items-center gap-4"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 1.4 }}
              >
                <div className="text-3xl">🧑‍🎓</div>
                <div className="px-3 py-1 rounded-full font-black text-sm" style={{ background: 'rgba(251,146,60,0.25)', color: '#fb923c', border: '1px solid rgba(251,146,60,0.4)' }}>VS</div>
                <div className="text-3xl">{bossEmoji}</div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
        {loading && <FullscreenLoader message="Patron hazırlanıyor..." />}
      </div>
    )
  }

  if (phase === 'victory') {
    return (
      <div className="fixed inset-0 flex flex-col items-center justify-center" style={{ background: 'linear-gradient(180deg, #0c1a05 0%, #1a3a08 50%, #0c1a05 100%)', zIndex: 1040 }}>
        <motion.div
          className="flex flex-col items-center gap-6 text-center px-6"
          initial={{ opacity: 0, scale: 0.7 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: 'spring', bounce: 0.6 }}
        >
          {/* Victory explosion */}
          <motion.div
            className="text-7xl"
            animate={{ scale: [1, 1.3, 1], rotate: [0, 10, -10, 0] }}
            transition={{ duration: 0.8, repeat: 2 }}
          >
            🏆
          </motion.div>
          <div>
            <p className="text-xs font-bold tracking-widest uppercase mb-2" style={{ color: 'rgba(250,204,21,0.8)' }}>ZAFERİN KUTLU OLSUN</p>
            <h1 className="text-4xl font-black text-white" style={{ fontFamily: 'var(--font-display)', textShadow: '0 0 40px rgba(250,204,21,0.6)' }}>
              Patronu Yendin!
            </h1>
            <p className="text-sm mt-2" style={{ color: 'rgba(255,255,255,0.6)' }}>
              +{XP_REWARDS.boss_victory} XP · Patron Avcısı rozeti
            </p>
          </div>

          {/* Reward chips */}
          <div className="flex gap-3">
            <div className="px-4 py-2 rounded-full font-bold text-sm" style={{ background: 'rgba(250,204,21,0.2)', color: '#facc15', border: '1px solid rgba(250,204,21,0.4)' }}>
              ⚡ +{XP_REWARDS.boss_victory} XP
            </div>
            <div className="px-4 py-2 rounded-full font-bold text-sm" style={{ background: 'rgba(167,139,250,0.2)', color: '#a78bfa', border: '1px solid rgba(167,139,250,0.4)' }}>
              ⚔️ Patron Avcısı
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-3 mt-2">
            <button
              onClick={() => navigate('/home', { replace: true })}
              className="flex items-center gap-2 px-5 py-3 rounded-2xl font-bold text-sm text-white transition-all"
              style={{ background: 'rgba(255,255,255,0.15)', border: '1px solid rgba(255,255,255,0.25)' }}
            >
              <Home size={15} />
              Ana Sayfa
            </button>
            <button
              onClick={() => navigate(-3)}
              className="flex items-center gap-2 px-5 py-3 rounded-2xl font-bold text-sm text-white transition-all"
              style={{ background: 'linear-gradient(135deg, #4f46e5, #7c3aed)', boxShadow: '0 4px 16px rgba(99,102,241,0.4)' }}
            >
              <Swords size={15} />
              Devam Et
            </button>
          </div>

          {/* Davetli Arkadaş Ligi / Düello Kodu */}
          {topicId && (
            <div
              className="w-full max-w-sm rounded-2xl p-4 text-left mt-2"
              style={{ background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.16)' }}
            >
              <div className="flex items-center gap-2 text-xs font-bold text-amber-300 mb-1.5">
                <Users size={13} />
                Arkadaş Ligi · Düello Daveti
              </div>
              <p className="text-[11px] text-white/70 mb-2.5">
                Güvenli davet koduyla arkadaşını aynı patrona meydan okumaya çağır:
              </p>
              <div className="flex items-center gap-2 mb-2.5">
                <code className="flex-1 px-3 py-2 rounded-xl bg-black/30 text-xs font-mono text-amber-200 truncate">
                  {`LGS-${topicId}`}
                </code>
                <button
                  onClick={() => {
                    navigator.clipboard?.writeText(`LGS-${topicId}`)
                    setInviteCopied(true)
                    setTimeout(() => setInviteCopied(false), 2000)
                  }}
                  className="flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-bold bg-amber-400/20 text-amber-200 hover:bg-amber-400/30 transition-colors shrink-0"
                >
                  <Copy size={12} />
                  {inviteCopied ? 'Kopyalandı' : 'Kopyala'}
                </button>
              </div>
              <div className="flex items-center gap-2">
                <input
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value)}
                  placeholder="Arkadaş kodu gir (LGS-...)"
                  className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-black/30 border border-white/15 text-xs text-white placeholder:text-white/40 focus:outline-none"
                />
                <button
                  onClick={() => {
                    const clean = joinCode.trim().replace(/^LGS-/i, '')
                    if (clean) {
                      setPhase('intro')
                      setSelected(null)
                      setBossHp(100)
                      setPlayerHp(100)
                      navigate(`/boss/${clean}`)
                    }
                  }}
                  className="px-3 py-2 rounded-xl text-xs font-bold bg-indigo-500/80 hover:bg-indigo-500 text-white shrink-0"
                >
                  Katıl
                </button>
              </div>
            </div>
          )}
        </motion.div>
      </div>
    )
  }

  if (phase === 'defeat') {
    return (
      <div className="fixed inset-0 flex flex-col items-center justify-center" style={{ background: 'linear-gradient(180deg, #1a0505 0%, #3a0808 50%, #1a0505 100%)', zIndex: 1040 }}>
        <motion.div
          className="flex flex-col items-center gap-6 text-center px-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          <motion.div
            className="text-7xl"
            animate={{ rotate: [0, -10, 10, 0] }}
            transition={{ duration: 0.5, repeat: 2 }}
          >
            💀
          </motion.div>
          <div>
            <p className="text-xs font-bold tracking-widest uppercase mb-2" style={{ color: 'rgba(248,113,113,0.8)' }}>BU SEFER OLMADI</p>
            <h1 className="text-4xl font-black text-white" style={{ fontFamily: 'var(--font-display)', textShadow: '0 0 40px rgba(248,113,113,0.5)' }}>
              Patron Kazandı
            </h1>
            <p className="text-sm mt-2" style={{ color: 'rgba(255,255,255,0.5)' }}>
              Konuyu biraz daha çalış ve tekrar dene!
            </p>
          </div>
          <div className="flex gap-3 mt-2">
            <button
              onClick={() => navigate('/home', { replace: true })}
              className="flex items-center gap-2 px-5 py-3 rounded-2xl font-bold text-sm text-white"
              style={{ background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.2)' }}
            >
              <Home size={15} />
              Ana Sayfa
            </button>
            <button
              onClick={() => { setPhase('intro'); setSelected(null); setBossHp(100); setPlayerHp(100); setTimeout(() => setPhase('battle'), 2000) }}
              className="flex items-center gap-2 px-5 py-3 rounded-2xl font-bold text-sm text-white"
              style={{ background: 'linear-gradient(135deg, #dc2626, #991b1b)', boxShadow: '0 4px 16px rgba(220,38,38,0.4)' }}
            >
              <RotateCcw size={15} />
              Tekrar Dene
            </button>
          </div>
        </motion.div>
      </div>
    )
  }

  // Battle phase
  if (!question) return null
  const opts = (question.options ?? []) as Array<{ id: string; label: string; text: string }>
  const correctId = Array.isArray(question.correctAnswer) ? question.correctAnswer[0] : question.correctAnswer

  return (
    <motion.div
      className="fixed inset-0 flex flex-col"
      style={{ background: 'linear-gradient(180deg, #0f0a2e 0%, #1e1039 60%, #2d0f0f 100%)', zIndex: 1040 }}
      animate={shake ? { x: [-6, 6, -6, 6, 0] } : { x: 0 }}
      transition={{ duration: 0.35 }}
    >
      {/* Header */}
      <div className="flex items-center justify-between px-5 pt-safe pt-4 pb-3">
        <button onClick={() => navigate(-1)} className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: 'rgba(255,255,255,0.1)' }}>
          <Home size={15} className="text-white" />
        </button>
        <div className="text-center">
          <p className="text-xs font-bold uppercase tracking-widest" style={{ color: 'rgba(251,146,60,0.8)' }}>Boss Savaşı</p>
        </div>
        <div className="w-9" />
      </div>

      {/* HP bars */}
      <div className="px-5 py-3 grid grid-cols-2 gap-4">
        {/* Player HP */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-bold text-white">🧑‍🎓 Sen</span>
            <span className="text-xs font-semibold" style={{ color: 'rgba(255,255,255,0.6)' }}>{playerHp}%</span>
          </div>
          <div className="h-3 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.1)' }}>
            <motion.div
              className="h-full rounded-full"
              style={{ background: 'linear-gradient(90deg, #22c55e, #86efac)' }}
              animate={{ width: `${playerHp}%` }}
              transition={{ duration: 0.5 }}
            />
          </div>
        </div>
        {/* Boss HP */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-bold text-white">{bossEmoji} {bossName}</span>
            <span className="text-xs font-semibold" style={{ color: 'rgba(255,255,255,0.6)' }}>{bossHp}%</span>
          </div>
          <div className="h-3 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.1)' }}>
            <motion.div
              className="h-full rounded-full"
              style={{ background: 'linear-gradient(90deg, #ef4444, #f97316)' }}
              animate={{ width: `${bossHp}%` }}
              transition={{ duration: 0.5 }}
            />
          </div>
        </div>
      </div>

      {/* Boss sprite */}
      <div className="flex-1 flex flex-col items-center justify-start px-5 overflow-y-auto">
        <motion.div
          className="text-6xl mb-5 mt-2"
          animate={{ y: [0, -8, 0] }}
          transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
        >
          {bossEmoji}
        </motion.div>

        {/* Question bubble */}
        <div className="w-full max-w-lg">
          <div
            className="rounded-2xl px-5 py-4 mb-4"
            style={{
              background: 'rgba(255,255,255,0.07)',
              border: '1px solid rgba(255,255,255,0.12)',
              backdropFilter: 'blur(8px)',
            }}
          >
            <p className="text-sm font-medium leading-relaxed text-white">
              {question.content.text}
            </p>
          </div>

          {/* Options */}
          <div className="space-y-2.5">
            {opts.map((opt) => {
              const isSelected = selected === opt.id
              const isCorrect = opt.id === correctId
              const showResult = selected !== null

              let bg = 'rgba(255,255,255,0.07)'
              let border = '1px solid rgba(255,255,255,0.15)'
              if (showResult && isCorrect) { bg = 'rgba(34,197,94,0.2)'; border = '1px solid rgba(34,197,94,0.5)' }
              else if (showResult && isSelected && !isCorrect) { bg = 'rgba(239,68,68,0.2)'; border = '1px solid rgba(239,68,68,0.5)' }

              return (
                <motion.button
                  key={opt.id}
                  onClick={() => handleAnswer(opt.id)}
                  disabled={!!selected}
                  whileHover={!selected ? { scale: 1.01 } : {}}
                  whileTap={!selected ? { scale: 0.98 } : {}}
                  className="w-full flex items-center gap-3 px-4 py-3.5 rounded-2xl text-left transition-all"
                  style={{ background: bg, border }}
                >
                  <div
                    className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 text-xs font-black"
                    style={{ background: 'rgba(255,255,255,0.1)', color: 'white' }}
                  >
                    {opt.label}
                  </div>
                  <span className="text-sm text-white leading-snug">{opt.text}</span>
                  {showResult && isCorrect && <span className="ml-auto text-green-400 text-lg">✓</span>}
                  {showResult && isSelected && !isCorrect && <span className="ml-auto text-red-400 text-lg">✗</span>}
                </motion.button>
              )
            })}
          </div>

          {/* Solution */}
          {selected && question.solution?.explanation && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-4 px-4 py-3 rounded-xl"
              style={{ background: 'rgba(99,102,241,0.15)', border: '1px solid rgba(99,102,241,0.3)' }}
            >
              <p className="text-xs font-bold text-indigo-300 mb-1">Çözüm</p>
              <p className="text-sm text-white opacity-80">{question.solution.explanation}</p>
            </motion.div>
          )}
        </div>
      </div>
    </motion.div>
  )
}
