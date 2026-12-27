import { seededShuffle } from '@engines/exam/StudentRoomService'
import type { LiveQuestion, LiveState } from './liveApi'

export const isPage = (path: string | null) => path?.startsWith('/lgs-pages/') ?? false

export type LivePhase = 'waiting' | 'countdown' | 'running' | 'closed' | 'submitted' | 'over'

/** now: sunucu saatine göre şimdi */
export function livePhase(s: Pick<LiveState, 'starts_at' | 'ends_at' | 'submitted' | 'over'>, now: number): LivePhase {
  if (s.over) return 'over'
  if (s.submitted) return 'submitted'
  if (s.starts_at === null) return 'waiting'
  if (now < s.starts_at) return 'countdown'
  return s.ends_at !== null && now < s.ends_at ? 'running' : 'closed'
}

/** 65000 → 01:05; bir saati geçince 1:01:05 */
export function clock(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000))
  const two = (n: number) => String(n).padStart(2, '0')
  const h = Math.floor(s / 3600)
  return `${h > 0 ? `${h}:` : ''}${two(Math.floor((s % 3600) / 60))}:${two(s % 60)}`
}

export interface ShownQuestion {
  question: LiveQuestion
  /** ekrandaki şık → asıl şık */
  order: number[]
}

/** Öğrenciye özel, her açılışta aynı kalan sıra. Dersler bir arada durur; cevaplar hep asıl sırayla saklanır. */
export function arrange(questions: LiveQuestion[], shuffle: boolean, seed: string): ShownQuestion[] {
  const plain = (q: LiveQuestion) => q.options.map((_, i) => i)
  if (!shuffle) return questions.map((question) => ({ question, order: plain(question) }))
  const subjects = [...new Set(questions.map((q) => q.subject_code))]
  return subjects.flatMap((s) => seededShuffle(questions.filter((q) => q.subject_code === s), `${seed}:${s}`))
    .map((question) => ({ question, order: question.keep_order ? plain(question) : seededShuffle(plain(question), `${seed}:${question.pos}`) }))
}
