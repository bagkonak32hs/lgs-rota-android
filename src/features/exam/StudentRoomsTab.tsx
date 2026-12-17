import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CalendarClock, KeyRound, Lock, Plus, RefreshCw, ShieldAlert, Users, Play, Trophy, X } from 'lucide-react'
import {
  createStudentRoom,
  fetchRoomLeaderboard,
  fetchStudentRooms,
  findRoomByInviteCode,
  hasStudentCompletedRoom,
  isSundaySystemExamBlackout,
  ROOM_FORMAT_META,
  type RoomFormat,
  type RoomLeaderboardEntry,
  type RoomVisibility,
  type StudentRoom,
} from '@engines/exam/StudentRoomService'

interface StudentRoomsTabProps {
  studentId: string
  studentName: string
  onJoinRoom: (room: StudentRoom) => void
}

function getDefaultLocalDateTime(): string {
  const d = new Date(Date.now() + 15 * 60 * 1000)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export function StudentRoomsTab({ studentId, studentName, onJoinRoom }: StudentRoomsTabProps) {
  const navigate = useNavigate()
  const [rooms, setRooms] = useState<StudentRoom[]>([])
  const [loading, setLoading] = useState(true)
  const [createOpen, setCreateOpen] = useState(false)
  const [title, setTitle] = useState('')
  const [format, setFormat] = useState<RoomFormat>('mini_karma')
  const [visibility, setVisibility] = useState<RoomVisibility>('public')
  const [scheduledAt, setScheduledAt] = useState(getDefaultLocalDateTime)
  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)
  const [inviteInput, setInviteInput] = useState('')
  const [nowMs, setNowMs] = useState(() => Date.now())
  const [boardRoom, setBoardRoom] = useState<StudentRoom | null>(null)
  const [boardRows, setBoardRows] = useState<RoomLeaderboardEntry[]>([])
  const [boardLoading, setBoardLoading] = useState(false)

  async function openLeaderboard(room: StudentRoom) {
    setBoardRoom(room)
    setBoardLoading(true)
    const list = await fetchRoomLeaderboard(room.id)
    setBoardRows(list)
    setBoardLoading(false)
  }

  const isBlackoutNow = isSundaySystemExamBlackout(new Date(nowMs))

  async function loadRooms() {
    setLoading(true)
    const list = await fetchStudentRooms(studentId)
    setRooms(list)
    setLoading(false)
  }

  useEffect(() => {
    void loadRooms()
    const id = window.setInterval(() => setNowMs(Date.now()), 15_000)
    return () => window.clearInterval(id)
  }, [])

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    setErrorMsg(null)
    setSuccessMsg(null)
    setSubmitting(true)
    const res = await createStudentRoom({
      title,
      format,
      visibility,
      scheduledAt: new Date(scheduledAt).toISOString(),
      creatorId: studentId,
      creatorName: studentName,
    })
    setSubmitting(false)
    if (!res.ok) {
      setErrorMsg(res.error ?? 'Oda oluşturulamadı.')
      return
    }
    setTitle('')
    setCreateOpen(false)
    setSuccessMsg(
      res.room?.visibility === 'code'
        ? `Oda açıldı! Davet kodu: ${res.room.inviteCode}`
        : 'Deneme odan açıldı ve diğer öğrencilerin katılımına sunuldu!'
    )
    await loadRooms()
  }

  async function handleJoinByCode(e: React.FormEvent) {
    e.preventDefault()
    setErrorMsg(null)
    const found = await findRoomByInviteCode(inviteInput, studentId)
    if (!found) {
      setErrorMsg('Bu davet koduna ait aktif bir deneme odası bulunamadı.')
      return
    }
    if (found.alreadyCompleted || (await hasStudentCompletedRoom(found.id, studentId))) {
      setErrorMsg('Bu deneme odasını zaten tamamladın; aynı odaya tekrar girilemez.')
      return
    }
    onJoinRoom(found)
  }

  const publicRooms = rooms.filter((r) => r.visibility === 'public' || r.creatorId === studentId)

  return (
    <div className="px-4 lg:px-8 py-5 pb-28 w-full space-y-4">
      {/* Strict Sunday 09:30-13:30 System Exam Blackout Notice */}
      <div
        className={`rounded-2xl border p-4 flex items-start gap-3 ${
          isBlackoutNow
            ? 'border-rose-500/35 bg-rose-500/10 text-rose-600 dark:text-rose-300'
            : 'border-amber-500/25 bg-amber-500/8 text-amber-700 dark:text-amber-300'
        }`}
      >
        <ShieldAlert size={18} className="shrink-0 mt-0.5" />
        <div className="text-xs leading-relaxed">
          <strong>Sistem Kuralı:</strong> Pazar günleri <strong>09:30 – 13:30</strong> saatleri
          arasında Türkiye geneli canlı deneme yapıldığı için bu aralıkta yeni öğrenci deneme odası
          açılamaz.
        </div>
      </div>

      {/* Action Header: Open Room + Join via Invite Code */}
      <div className="flex flex-col sm:flex-row gap-2.5">
        <button
          type="button"
          disabled={isBlackoutNow}
          onClick={() => {
            setCreateOpen((v) => !v)
            setErrorMsg(null)
          }}
          className="flex-1 py-3 px-4 rounded-2xl bg-gradient-to-r from-indigo-500 to-violet-600 text-white text-sm font-bold flex items-center justify-center gap-2 shadow-md shadow-indigo-500/20 disabled:opacity-45 disabled:cursor-not-allowed hover:brightness-105 transition"
        >
          {isBlackoutNow ? <Lock size={15} /> : <Plus size={16} />}
          {isBlackoutNow ? 'Pazar 09:30–13:30 Kilitli' : 'Yeni Deneme Odası Aç'}
        </button>

        <form onSubmit={handleJoinByCode} className="flex gap-2">
          <div className="relative flex-1 sm:w-40">
            <KeyRound size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-faint)]" />
            <input
              type="text"
              value={inviteInput}
              onChange={(e) => setInviteInput(e.target.value.toUpperCase())}
              placeholder="Davet kodu"
              maxLength={8}
              className="w-full pl-8 pr-3 py-3 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] text-xs font-bold uppercase text-[var(--text-primary)]"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-3 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] hover:border-indigo-400/50 text-xs font-bold text-[var(--text-primary)] transition"
          >
            Kodla Katıl
          </button>
        </form>
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs font-semibold text-rose-500">
          {errorMsg}
        </div>
      )}
      {successMsg && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs font-semibold text-emerald-500">
          {successMsg}
        </div>
      )}

      {/* Create Room Form */}
      {createOpen && !isBlackoutNow && (
        <form
          onSubmit={handleCreate}
          className="rounded-2xl border border-indigo-400/30 bg-[var(--bg-surface)] p-4 space-y-3 shadow-sm"
        >
          <p className="text-sm font-black text-[var(--text-primary)]">Deneme Odası Oluştur</p>

          <div>
            <label className="block text-[11px] font-bold text-[var(--text-muted)] mb-1">
              Oda Başlığı
            </label>
            <input
              type="text"
              required
              minLength={3}
              maxLength={60}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Örn: Akşam 20:00 Sayısal Kapışma"
              className="w-full px-3 py-2 rounded-xl border border-[var(--border-default)] bg-[var(--bg-subtle)] text-xs text-[var(--text-primary)]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-[var(--text-muted)] mb-1">
                Tarih ve Saat
              </label>
              <input
                type="datetime-local"
                required
                value={scheduledAt}
                onChange={(e) => setScheduledAt(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[var(--border-default)] bg-[var(--bg-subtle)] text-xs text-[var(--text-primary)]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-[var(--text-muted)] mb-1">
                Sınav Formatı
              </label>
              <select
                value={format}
                onChange={(e) => setFormat(e.target.value as RoomFormat)}
                className="w-full px-3 py-2 rounded-xl border border-[var(--border-default)] bg-[var(--bg-subtle)] text-xs text-[var(--text-primary)]"
              >
                {Object.entries(ROOM_FORMAT_META).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v.label} ({v.durationMinutes} dk)
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: 'public', label: 'Herkese Açık (Listede Görünsün)' },
                { id: 'code', label: 'Sadece Davet Kodlu (Arkadaşlara Özel)' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setVisibility(opt.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                  visibility === opt.id
                    ? 'border-indigo-500 bg-indigo-500/15 text-indigo-500'
                    : 'border-[var(--border-default)] text-[var(--text-muted)]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold disabled:opacity-50 transition"
          >
            {submitting ? 'Oda Açılıyor...' : 'Deneme Odasını Yayınla'}
          </button>
        </form>
      )}

      {/* Rooms List */}
      <div className="flex items-center justify-between pt-2">
        <span className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider">
          Aktif &amp; Yaklaşan Deneme Odaları ({publicRooms.length})
        </span>
        <button
          type="button"
          onClick={() => void loadRooms()}
          className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-500 hover:underline"
        >
          <RefreshCw size={12} />
          Yenile
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-10">
          <div className="w-7 h-7 rounded-full border-2 border-indigo-500 border-t-transparent animate-spin" />
        </div>
      ) : publicRooms.length === 0 ? (
        <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-8 text-center">
          <Users size={28} className="mx-auto text-[var(--text-faint)] mb-2" />
          <p className="text-sm font-bold text-[var(--text-primary)]">Henüz açık deneme odası yok</p>
          <p className="text-xs text-[var(--text-muted)] mt-1">
            İlk odayı sen açabilir veya arkadaşının davet koduyla katılabilirsin.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {publicRooms.map((room) => {
            const schedMs = new Date(room.scheduledAt).getTime()
            const diffMin = Math.round((schedMs - nowMs) / 60_000)
            const completed = Boolean(room.alreadyCompleted)
            const canJoinNow = !completed && nowMs >= schedMs - 5 * 60_000
            const dateStr = new Date(room.scheduledAt).toLocaleString('tr-TR', {
              day: 'numeric',
              month: 'short',
              hour: '2-digit',
              minute: '2-digit',
            })

            return (
              <div
                key={room.id}
                className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="text-sm font-extrabold text-[var(--text-primary)]">
                      {room.title}
                    </h4>
                    {room.visibility === 'code' && (
                      <span className="rounded-md bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-500">
                        Kod: {room.inviteCode}
                      </span>
                    )}
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-[var(--text-muted)]">
                    <span className="inline-flex items-center gap-1">
                      <CalendarClock size={12} />
                      {dateStr}
                    </span>
                    <span>{ROOM_FORMAT_META[room.format]?.label}</span>
                    <span>Açan: {room.creatorName}</span>
                    <span>{room.participantCount} tamamlayan</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {room.participantCount > 0 && (
                    <button
                      type="button"
                      onClick={() => void openLeaderboard(room)}
                      className="px-3 py-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-500 text-xs font-bold inline-flex items-center gap-1.5 hover:bg-amber-500/20 transition"
                    >
                      <Trophy size={13} />
                      Sıralama ({room.participantCount})
                    </button>
                  )}

                  {completed && room.myAttemptId ? (
                    <button
                      type="button"
                      onClick={() => navigate(`/exam/result/${room.myAttemptId}`)}
                      className="px-4 py-2.5 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white text-xs font-bold inline-flex items-center gap-1.5 transition"
                    >
                      Sonucum
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={!canJoinNow}
                      onClick={() => onJoinRoom(room)}
                      className={`px-4 py-2.5 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 transition ${
                        completed
                          ? 'bg-emerald-500/15 text-emerald-500 border border-emerald-500/30 cursor-not-allowed'
                          : canJoinNow
                            ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-sm'
                            : 'bg-[var(--bg-subtle)] text-[var(--text-muted)] cursor-not-allowed'
                      }`}
                    >
                      <Play size={13} />
                      {completed
                        ? 'Tamamlandı ✓'
                        : canJoinNow
                          ? 'Katıl'
                          : diffMin > 60
                            ? `${Math.floor(diffMin / 60)} sa kaldı`
                            : `${Math.max(1, diffMin)} dk kaldı`}
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Room Leaderboard Modal */}
      {boardRoom && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          onClick={() => setBoardRoom(null)}
        >
          <div
            className="w-full max-w-md rounded-3xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2">
                <Trophy size={16} className="text-amber-500" />
                <div>
                  <h4 className="text-sm font-black text-[var(--text-primary)]">{boardRoom.title}</h4>
                  <p className="text-[11px] text-[var(--text-muted)]">Katılımcı Sıralaması</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setBoardRoom(null)}
                className="p-1.5 rounded-xl text-[var(--text-muted)] hover:bg-[var(--bg-subtle)]"
              >
                <X size={16} />
              </button>
            </div>

            {boardLoading ? (
              <div className="flex justify-center py-8">
                <div className="w-6 h-6 rounded-full border-2 border-indigo-500 border-t-transparent animate-spin" />
              </div>
            ) : boardRows.length === 0 ? (
              <p className="text-xs text-center text-[var(--text-muted)] py-6">
                Henüz tamamlayan katılımcı yok.
              </p>
            ) : (
              <div className="space-y-2 max-h-80 overflow-y-auto">
                {boardRows.map((row) => {
                  const isMe = row.studentId === studentId
                  return (
                    <div
                      key={`${row.studentId}-${row.rank}`}
                      className={`flex items-center justify-between gap-2 rounded-xl border p-3 text-xs ${
                        isMe
                          ? 'border-indigo-500/40 bg-indigo-500/10'
                          : 'border-[var(--border-default)] bg-[var(--bg-subtle)]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`w-6 h-6 rounded-lg flex items-center justify-center font-black text-[11px] shrink-0 ${
                            row.rank === 1
                              ? 'bg-amber-400 text-slate-950'
                              : row.rank === 2
                                ? 'bg-slate-300 text-slate-900'
                                : row.rank === 3
                                  ? 'bg-orange-400 text-slate-950'
                                  : 'bg-[var(--bg-surface)] text-[var(--text-muted)]'
                          }`}
                        >
                          {row.rank}
                        </span>
                        <span className="font-bold text-[var(--text-primary)] truncate">
                          {row.displayName} {isMe && '(Sen)'}
                        </span>
                      </div>
                      <div className="text-right shrink-0 tabular-nums">
                        <span className="font-black text-indigo-500">{row.netScore.toFixed(2)} net</span>
                        <span className="text-[10px] text-[var(--text-muted)] ml-2">
                          ({row.correct}D / {row.wrong}Y)
                        </span>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
