import { LGS_RULES } from '@core/config/examRules'
import { supabase as _supabase } from '@storage/supabase/client'
import { getIstanbulNowParts } from '@engines/exam/WeeklyRehearsalService'
import type { Question, SubjectCode } from '@core/types'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const sb = _supabase as any

export type RoomFormat = 'tam_lgs' | 'sayisal' | 'sozel' | 'mini_karma'
export type RoomVisibility = 'public' | 'code'

export interface StudentRoom {
  id: string
  title: string
  format: RoomFormat
  visibility: RoomVisibility
  inviteCode: string
  scheduledAt: string // ISO string
  durationMinutes: number
  questionCount: number
  creatorId: string
  creatorName: string
  createdAt: string
  participantCount: number
  alreadyCompleted?: boolean
  myAttemptId?: string
}

export interface RoomLeaderboardEntry {
  studentId: string
  displayName: string
  netScore: number
  correct: number
  wrong: number
  empty: number
  accuracyPercent: number
  rank: number
}

export const ROOM_FORMAT_META: Record<
  RoomFormat,
  { label: string; questionCount: number; durationMinutes: number; desc: string }
> = {
  tam_lgs: {
    label: 'Tam LGS (90 Soru)',
    questionCount: 90,
    durationMinutes: 155,
    desc: '50 Sözel + 40 Sayısal',
  },
  sayisal: {
    label: 'Sayısal Deneme (40 Soru)',
    questionCount: 40,
    durationMinutes: 80,
    desc: '20 Matematik + 20 Fen',
  },
  sozel: {
    label: 'Sözel Deneme (50 Soru)',
    questionCount: 50,
    durationMinutes: 75,
    desc: '20 Türkçe + 10 İnkılap + 10 Din + 10 İng',
  },
  mini_karma: {
    label: 'Mini Karma (20 Soru)',
    questionCount: 20,
    durationMinutes: 35,
    desc: 'Tüm derslerden hızlı kapışma',
  },
}

/**
 * Keskin kural: Pazar günü İstanbul saatiyle 09:30 – 13:30 arasında
 * sistem canlı denemesi yapıldığı için öğrenci deneme odası açılamaz.
 */
export function isSundaySystemExamBlackout(date = new Date()): boolean {
  const ist = getIstanbulNowParts(date)
  if (ist.dayOfWeek !== 0) return false
  const secOfDay = ist.hour * 3600 + ist.minute * 60 + ist.second
  const start = 9 * 3600 + 30 * 60 // 09:30:00
  const end = 13 * 3600 + 30 * 60 // 13:30:00
  return secOfDay >= start && secOfDay <= end
}

export function validateRoomCreationTime(
  nowDate: Date,
  scheduledAtIso: string
): { ok: boolean; error?: string } {
  if (isSundaySystemExamBlackout(nowDate)) {
    return {
      ok: false,
      error:
        'Pazar günleri 09:30 – 13:30 saatleri arasında sistem canlı deneme sınavı yapıldığı için yeni deneme odası açılamaz.',
    }
  }

  const scheduledDate = new Date(scheduledAtIso)
  if (Number.isNaN(scheduledDate.getTime())) {
    return { ok: false, error: 'Geçerli bir tarih ve saat seçin.' }
  }

  if (scheduledDate.getTime() < nowDate.getTime() - 5 * 60 * 1000) {
    return { ok: false, error: 'Geçmiş bir tarih veya saat için deneme odası açılamaz.' }
  }

  if (isSundaySystemExamBlackout(scheduledDate)) {
    return {
      ok: false,
      error:
        'Pazar 09:30 – 13:30 saatleri sistem canlı denemesine ayrılmıştır. Lütfen bu aralık dışında bir saat seçin.',
    }
  }

  return { ok: true }
}

function fnv1aHash(str: string): number {
  let h = 2166136261
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0
  return function () {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function seededShuffle<T>(items: T[], seedStr: string): T[] {
  const arr = [...items]
  const rand = mulberry32(fnv1aHash(seedStr))
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

export function selectRoomQuestions(
  allPool: Question[],
  roomId: string,
  format: RoomFormat
): Question[][] {
  const pick = (sc: SubjectCode, count: number) => {
    const subPool = allPool.filter((q) => q.subjectCode === sc)
    return seededShuffle(subPool, `${roomId}:${sc}`).slice(0, count)
  }

  if (format === 'sayisal') {
    return [
      [
        ...pick('matematik', LGS_RULES.QUESTION_COUNTS.matematik),
        ...pick('fen', LGS_RULES.QUESTION_COUNTS.fen),
      ],
    ]
  }

  if (format === 'sozel') {
    return [
      [
        ...pick('turkce', LGS_RULES.QUESTION_COUNTS.turkce),
        ...pick('tarih', LGS_RULES.QUESTION_COUNTS.tarih),
        ...pick('din', LGS_RULES.QUESTION_COUNTS.din),
        ...pick('ingilizce', LGS_RULES.QUESTION_COUNTS.ingilizce),
      ],
    ]
  }

  if (format === 'mini_karma') {
    return [
      [
        ...pick('turkce', 5),
        ...pick('tarih', 2),
        ...pick('din', 1),
        ...pick('ingilizce', 2),
        ...pick('matematik', 5),
        ...pick('fen', 5),
      ],
    ]
  }

  // tam_lgs
  const sozel = [
    ...pick('turkce', LGS_RULES.QUESTION_COUNTS.turkce),
    ...pick('tarih', LGS_RULES.QUESTION_COUNTS.tarih),
    ...pick('din', LGS_RULES.QUESTION_COUNTS.din),
    ...pick('ingilizce', LGS_RULES.QUESTION_COUNTS.ingilizce),
  ]
  const sayisal = [
    ...pick('matematik', LGS_RULES.QUESTION_COUNTS.matematik),
    ...pick('fen', LGS_RULES.QUESTION_COUNTS.fen),
  ]
  return [sozel, sayisal]
}

function mapRowToRoom(
  row: Record<string, unknown>,
  counts: Record<string, number>,
  myAttempts?: Record<string, string>
): StudentRoom | null {
  const meta = (row.metadata as Record<string, unknown>) ?? {}
  if (!meta.isStudentRoom) return null
  const id = String(row.id)
  const format = (meta.format as RoomFormat) ?? 'tam_lgs'
  const formatMeta = ROOM_FORMAT_META[format] ?? ROOM_FORMAT_META.tam_lgs
  const attemptId = myAttempts?.[id]
  return {
    id,
    title: String(row.title || 'Öğrenci Deneme Odası'),
    format,
    visibility: (meta.visibility as RoomVisibility) ?? 'public',
    inviteCode: String(meta.inviteCode || ''),
    scheduledAt: String(meta.scheduledAt || row.created_at || new Date().toISOString()),
    durationMinutes: formatMeta.durationMinutes,
    questionCount: Number(row.question_count ?? formatMeta.questionCount),
    creatorId: String(meta.creatorId || ''),
    creatorName: String(meta.creatorName || 'Öğrenci'),
    createdAt: String(row.created_at || new Date().toISOString()),
    participantCount: counts[id] ?? 0,
    alreadyCompleted: Boolean(attemptId),
    myAttemptId: attemptId,
  }
}

export async function publishRoomResult(params: {
  attemptId: string
  roomId: string
  studentId: string
  displayName: string
  netScore: number
  correct: number
  wrong: number
  empty: number
  accuracyPercent: number
}): Promise<void> {
  try {
    const safeName = params.displayName.trim().split(' ')[0] || 'Öğrenci'
    await sb.from('exam_definitions').upsert({
      id: params.attemptId,
      type: 'student_room_result',
      title: params.roomId,
      description: null,
      subjects: [],
      question_count: 0,
      time_limit_seconds: 0,
      sessions: [],
      is_active: false,
      metadata: {
        isRoomResult: true,
        roomId: params.roomId,
        studentId: params.studentId,
        attemptId: params.attemptId,
        displayName: safeName,
        netScore: params.netScore,
        correct: params.correct,
        wrong: params.wrong,
        empty: params.empty,
        accuracyPercent: params.accuracyPercent,
        completedAt: new Date().toISOString(),
      },
    })
  } catch {
    /* non-critical */
  }
}

export async function fetchStudentRooms(studentId?: string): Promise<StudentRoom[]> {
  try {
    const { data, error } = await sb
      .from('exam_definitions')
      .select('*')
      .eq('type', 'student_room')
      .eq('is_active', true)
      .order('created_at', { ascending: false })
      .limit(40)

    if (error || !data) return []
    const rows = data as Record<string, unknown>[]
    const ids = rows.map((r) => String(r.id))
    const participantsByRoom: Record<string, Set<string>> = {}
    const myAttempts: Record<string, string> = {}

    if (ids.length > 0) {
      const [{ data: pubRows }, { data: resRows }] = await Promise.all([
        sb
          .from('exam_definitions')
          .select('id, title, metadata')
          .eq('type', 'student_room_result')
          .in('title', ids),
        sb
          .from('exam_results')
          .select('exam_definition_id, student_id, attempt_id')
          .in('exam_definition_id', ids),
      ])

      for (const p of (pubRows ?? []) as Array<{
        id?: string
        title?: string
        metadata?: Record<string, unknown>
      }>) {
        const roomId = p.title || String(p.metadata?.roomId ?? '')
        const stuId = String(p.metadata?.studentId ?? '')
        const attId = String(p.metadata?.attemptId ?? p.id ?? '')
        if (!roomId || !stuId) continue
        if (!participantsByRoom[roomId]) participantsByRoom[roomId] = new Set()
        participantsByRoom[roomId].add(stuId)
        if (studentId && stuId === studentId && attId) {
          myAttempts[roomId] = attId
        }
      }

      for (const r of (resRows ?? []) as Array<{
        exam_definition_id?: string
        student_id?: string
        attempt_id?: string
      }>) {
        if (r.exam_definition_id) {
          if (r.student_id) {
            if (!participantsByRoom[r.exam_definition_id]) {
              participantsByRoom[r.exam_definition_id] = new Set()
            }
            participantsByRoom[r.exam_definition_id].add(r.student_id)
          }
          if (studentId && r.student_id === studentId && r.attempt_id) {
            myAttempts[r.exam_definition_id] = r.attempt_id
          }
        }
      }
    }

    const counts: Record<string, number> = {}
    for (const [roomId, set] of Object.entries(participantsByRoom)) {
      counts[roomId] = set.size
    }

    const cutoff = Date.now() - 3 * 60 * 60 * 1000 // show rooms up to 3h after start
    return rows
      .map((r) => mapRowToRoom(r, counts, myAttempts))
      .filter((r): r is StudentRoom => Boolean(r) && new Date(r!.scheduledAt).getTime() >= cutoff)
      .sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime())
  } catch {
    return []
  }
}

export async function fetchRoomLeaderboard(roomId: string): Promise<RoomLeaderboardEntry[]> {
  try {
    const [{ data: pubRows }, { data: resRows }] = await Promise.all([
      sb
        .from('exam_definitions')
        .select('id, metadata')
        .eq('type', 'student_room_result')
        .eq('title', roomId),
      sb
        .from('exam_results')
        .select('student_id, net_score, correct, wrong, empty, accuracy_percent')
        .eq('exam_definition_id', roomId)
        .order('net_score', { ascending: false }),
    ])

    const byStudent = new Map<
      string,
      {
        studentId: string
        displayName?: string
        netScore: number
        correct: number
        wrong: number
        empty: number
        accuracyPercent: number
      }
    >()

    for (const p of (pubRows ?? []) as Array<{ metadata?: Record<string, unknown> }>) {
      const m = p.metadata ?? {}
      const stuId = String(m.studentId ?? '')
      if (!stuId) continue
      byStudent.set(stuId, {
        studentId: stuId,
        displayName: m.displayName ? String(m.displayName) : undefined,
        netScore: Number(m.netScore ?? 0),
        correct: Number(m.correct ?? 0),
        wrong: Number(m.wrong ?? 0),
        empty: Number(m.empty ?? 0),
        accuracyPercent: Number(m.accuracyPercent ?? 0),
      })
    }

    const missingNameIds: string[] = []
    for (const r of (resRows ?? []) as Array<{
      student_id: string
      net_score?: number
      correct?: number
      wrong?: number
      empty?: number
      accuracy_percent?: number
    }>) {
      if (!r.student_id || byStudent.has(r.student_id)) continue
      missingNameIds.push(r.student_id)
      byStudent.set(r.student_id, {
        studentId: r.student_id,
        netScore: Number(r.net_score ?? 0),
        correct: Number(r.correct ?? 0),
        wrong: Number(r.wrong ?? 0),
        empty: Number(r.empty ?? 0),
        accuracyPercent: Number(r.accuracy_percent ?? 0),
      })
    }

    if (byStudent.size === 0) return []

    const nameMap: Record<string, string> = {}
    if (missingNameIds.length > 0) {
      try {
        const { data: stuRows } = await sb
          .from('students')
          .select('id, name')
          .in('id', [...new Set(missingNameIds)])
        for (const s of (stuRows ?? []) as Array<{ id: string; name?: string }>) {
          if (s.id && s.name) {
            nameMap[s.id] = s.name.trim().split(' ')[0] || 'Öğrenci'
          }
        }
      } catch {
        /* RLS fallback */
      }
    }

    const sorted = Array.from(byStudent.values()).sort(
      (a, b) => b.netScore - a.netScore || b.correct - a.correct || a.wrong - b.wrong
    )

    return sorted.map((entry, idx) => ({
      studentId: entry.studentId,
      displayName: entry.displayName || nameMap[entry.studentId] || `Katılımcı #${idx + 1}`,
      netScore: entry.netScore,
      correct: entry.correct,
      wrong: entry.wrong,
      empty: entry.empty,
      accuracyPercent: entry.accuracyPercent,
      rank: idx + 1,
    }))
  } catch {
    return []
  }
}

export async function hasStudentCompletedRoom(roomId: string, studentId: string): Promise<boolean> {
  try {
    const { data } = await sb
      .from('exam_results')
      .select('id')
      .eq('exam_definition_id', roomId)
      .eq('student_id', studentId)
      .limit(1)
    return Array.isArray(data) && data.length > 0
  } catch {
    return false
  }
}

export async function createStudentRoom(params: {
  title: string
  format: RoomFormat
  visibility: RoomVisibility
  scheduledAt: string
  creatorId: string
  creatorName: string
}): Promise<{ ok: boolean; room?: StudentRoom; error?: string }> {
  const check = validateRoomCreationTime(new Date(), params.scheduledAt)
  if (!check.ok) return { ok: false, error: check.error }

  const cleanTitle = params.title.trim().slice(0, 60)
  if (cleanTitle.length < 3) {
    return { ok: false, error: 'Oda başlığı en az 3 karakter olmalıdır.' }
  }

  try {
    const existing = await fetchStudentRooms()
    const nowMs = Date.now()
    const hasOwnActive = existing.some(
      (r) =>
        r.creatorId === params.creatorId &&
        new Date(r.scheduledAt).getTime() + r.durationMinutes * 60 * 1000 > nowMs
    )
    if (hasOwnActive) {
      return {
        ok: false,
        error: 'Aynı anda yalnızca 1 aktif veya yaklaşan deneme odan olabilir.',
      }
    }

    const id = crypto.randomUUID()
    const inviteCode = Math.random().toString(36).slice(2, 8).toUpperCase()
    const meta = ROOM_FORMAT_META[params.format]
    const safeCreatorName = params.creatorName.trim().split(' ')[0] || 'Öğrenci'

    const subjects: SubjectCode[] =
      params.format === 'sayisal'
        ? ['matematik', 'fen']
        : params.format === 'sozel'
          ? ['turkce', 'tarih', 'din', 'ingilizce']
          : ['turkce', 'tarih', 'din', 'ingilizce', 'matematik', 'fen']

    const payload = {
      id,
      type: 'student_room',
      title: cleanTitle,
      description: `${safeCreatorName} tarafından açılan ${meta.label}`,
      subjects,
      question_count: meta.questionCount,
      time_limit_seconds: meta.durationMinutes * 60,
      sessions: [],
      is_active: true,
      metadata: {
        isStudentRoom: true,
        format: params.format,
        visibility: params.visibility,
        inviteCode,
        scheduledAt: new Date(params.scheduledAt).toISOString(),
        creatorId: params.creatorId,
        creatorName: safeCreatorName,
      },
    }

    const { error } = await sb.from('exam_definitions').insert(payload)
    if (error) {
      return { ok: false, error: 'Oda oluşturulamadı. Lütfen tekrar dene.' }
    }

    const room = mapRowToRoom({ ...payload, created_at: new Date().toISOString() }, {})
    return { ok: true, room: room ?? undefined }
  } catch {
    return { ok: false, error: 'Bağlantı hatası. Lütfen tekrar dene.' }
  }
}

export async function findRoomByInviteCode(
  code: string,
  studentId?: string
): Promise<StudentRoom | null> {
  const clean = code.trim().toUpperCase()
  if (!clean) return null
  const rooms = await fetchStudentRooms(studentId)
  return rooms.find((r) => r.inviteCode.toUpperCase() === clean) ?? null
}
