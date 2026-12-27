import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowLeft, Download, FileText, MessageSquare, Paperclip, Send, UsersRound, X } from 'lucide-react'
import { Button } from '@components/ui/Button'
import { cn } from '@utils/cn'
import { Avatar } from './Avatar'
import type { SchoolSummary } from './schoolApi'
import { useFileUrls } from './QuestionView'
import { FILE_ACCEPT, isImageName, staffApi, type ChatMessage, type ChatPeer } from './staffApi'
import { errorText, formatDateTime } from './schoolUtils'
import { ConfirmButton, CountPill, EmptyState, Notice, inputClass } from './ui'
import { useAction, usePolling } from './useAsync'

const ROLE_LABEL = { manager: 'Okul yöneticisi', teacher: 'Öğretmen' } as const
const PAGE = 50

const peerKey = (p: ChatPeer) => p.peer_id ?? 'all'
const fileSize = (bytes: number) => (bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1).replace('.', ',')} MB`)

/** Okul yöneticisi ve öğretmenlerin kendi aralarındaki mesajları. */
export function MessagesSection({ school, peers, error, onChanged }: {
  school: SchoolSummary
  peers: ChatPeer[] | undefined
  error: string | undefined
  onChanged: () => void
}) {
  const [openKey, setOpenKey] = useState<string | null>(null)
  const open = peers?.find((p) => peerKey(p) === openKey)
  return (
    <div className="space-y-4">
      {error && !peers && <Notice kind="error">{error}</Notice>}
      {!peers && !error && <p className="text-sm text-(--text-muted)">Yükleniyor…</p>}
      {peers && (
        <div className="grid h-[70dvh] min-h-96 overflow-hidden rounded-2xl border border-(--border-default) bg-(--bg-surface) md:grid-cols-[18rem_1fr]">
          <ul className={cn('min-h-0 overflow-y-auto border-(--border-subtle) p-2 md:border-r', open && 'max-md:hidden')}>
            {peers.map((p) => (
              <li key={peerKey(p)}>
                <button type="button" aria-pressed={open === p} onClick={() => setOpenKey(peerKey(p))}
                  className={cn('flex w-full items-center gap-3 rounded-xl p-2.5 text-left', open === p ? 'bg-indigo-500/15' : 'hover:bg-(--bg-subtle)')}>
                  {p.peer_id ? <Avatar name={p.name} src={p.avatar} />
                    : <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-500"><UsersRound size={19} /></span>}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-bold text-(--text-primary)">{p.name}</span>
                    <span className="block truncate text-xs text-(--text-muted)">{p.last_body ?? (p.role ? p.title ?? ROLE_LABEL[p.role] : 'Herkese açık sohbet')}</span>
                  </span>
                  <CountPill count={p.unread} label={`${p.unread} okunmamış mesaj`} />
                </button>
              </li>
            ))}
            {peers.length === 1 && <li className="p-3 text-xs text-(--text-muted)">Okula başka personel katılınca burada görünür.</li>}
          </ul>
          {open
            ? <Thread key={peerKey(open)} school={school} peer={open} onBack={() => setOpenKey(null)} onChanged={onChanged} />
            : <div className="hidden items-center justify-center md:flex"><EmptyState icon={MessageSquare}>Yazışmak için soldan bir kişi seçin.</EmptyState></div>}
        </div>
      )}
    </div>
  )
}

function Thread({ school, peer, onBack, onChanged }: { school: SchoolSummary; peer: ChatPeer; onBack: () => void; onChanged: () => void }) {
  /** En yeni başta */
  const [messages, setMessages] = useState<ChatMessage[] | null>(null)
  const [hasOlder, setHasOlder] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [body, setBody] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const { busy, error, run } = useAction()
  const list = useRef<HTMLDivElement>(null)
  const urls = useFileUrls((messages ?? []).map((m) => (isImageName(m.file_name) ? m.file_path : null)))
  const peerId = peer.peer_id

  const load = useCallback(async () => {
    try {
      const latest = await staffApi.chatMessages(school.id, peerId)
      const oldest = latest.at(-1)?.created_at
      setMessages((old) => {
        // Sunucu son 50 mesajı verir; daha önce açılmış eski mesajlar listede kalır
        const kept = latest.length === PAGE && oldest ? (old ?? []).filter((m) => m.created_at < oldest) : []
        return [...latest, ...kept]
      })
      setHasOlder((old) => old || latest.length === PAGE)
      setLoadError(null)
    } catch (e) {
      setLoadError(errorText(e))
    }
  }, [school.id, peerId])

  // eslint-disable-next-line react-hooks/set-state-in-effect -- sunucudan ilk yükleme; durum yalnızca yanıt gelince değişir
  useEffect(() => { void load() }, [load])
  usePolling(() => void load(), 8000)

  const newest = messages?.[0]
  const newestId = newest?.id
  const incoming = newest && !newest.is_mine
  useEffect(() => {
    if (list.current) list.current.scrollTop = list.current.scrollHeight
    if (newestId && incoming) staffApi.chatRead(school.id, peerId).then(onChanged, () => null)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- yalnızca yeni mesaj gelince
  }, [newestId])

  // Görsel sonradan yüklenip sohbeti uzatınca en alttaki okuyucu altta kalsın
  function keepAtBottom(e: React.SyntheticEvent<HTMLImageElement>) {
    const el = list.current
    if (el && el.scrollHeight - el.scrollTop - el.clientHeight <= e.currentTarget.height + 24) el.scrollTop = el.scrollHeight
  }

  async function loadOlder() {
    await run(async () => {
      const older = await staffApi.chatMessages(school.id, peerId, messages!.at(-1)!.created_at)
      setMessages((old) => [...(old ?? []), ...older])
      setHasOlder(older.length === PAGE)
    })
  }

  async function send(e: React.FormEvent) {
    e.preventDefault()
    if (busy || (!body.trim() && !file)) return
    if (!await run(() => staffApi.chatSend(school.id, peerId, body, file))) return
    setBody('')
    setFile(null)
    await load()
    onChanged()
  }

  return (
    <section aria-label={`${peer.name} ile yazışma`} className="flex min-h-0 min-w-0 flex-col">
      <header className="flex items-center gap-2.5 border-b border-(--border-subtle) p-3">
        <button type="button" aria-label="Kişilere dön" onClick={onBack} className="rounded-lg p-2 text-(--text-secondary) hover:bg-(--bg-subtle) md:hidden"><ArrowLeft size={18} /></button>
        <div className="min-w-0">
          <h3 className="truncate font-black text-(--text-primary)">{peer.name}</h3>
          <p className="truncate text-xs text-(--text-muted)">{peer.role ? [ROLE_LABEL[peer.role], peer.title].filter(Boolean).join(' · ') : 'Bu sohbeti okulun tüm personeli görür'}</p>
        </div>
      </header>

      <div ref={list} className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto p-3 sm:p-4">
        {hasOlder && <Button size="xs" variant="secondary" className="self-center" disabled={busy} onClick={() => void loadOlder()}>Eski mesajları göster</Button>}
        {loadError && !messages && <Notice kind="error">{loadError}</Notice>}
        {!messages && !loadError && <p className="text-sm text-(--text-muted)">Yükleniyor…</p>}
        {messages?.length === 0 && <EmptyState icon={MessageSquare}>Henüz mesaj yok.</EmptyState>}
        {messages && [...messages].reverse().map((m) => (
          <article key={m.id} className={cn('max-w-[85%] rounded-2xl px-3.5 py-2.5 sm:max-w-[70%]', m.is_mine ? 'self-end bg-indigo-500/15' : 'self-start bg-(--bg-subtle)')}>
            {!m.is_mine && !peerId && <p className="mb-0.5 text-xs font-bold text-indigo-500">{m.sender_name}</p>}
            {m.body && <p className="text-sm break-words whitespace-pre-wrap text-(--text-primary)">{m.body}</p>}
            {m.file_path && m.file_name && (
              <>
                {urls[m.file_path] && <img src={urls[m.file_path]} alt={m.file_name} onLoad={keepAtBottom} className="mt-1.5 max-h-60 max-w-full rounded-xl" />}
                <button type="button" onClick={() => void run(() => staffApi.download(m.file_path!, m.file_name!))}
                  className="mt-1.5 flex w-full items-center gap-2.5 rounded-xl border border-(--border-default) bg-(--bg-surface) px-3 py-2 text-left hover:border-indigo-400">
                  <FileText size={18} className="shrink-0 text-indigo-500" />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold break-all text-(--text-primary)">{m.file_name}</span>
                    {m.file_size !== null && <span className="block text-xs text-(--text-muted)">{fileSize(m.file_size)}</span>}
                  </span>
                  <Download size={16} className="shrink-0 text-(--text-muted)" aria-label="İndir" />
                </button>
              </>
            )}
            <div className="mt-1 flex items-center justify-end gap-1">
              <time className="text-[11px] text-(--text-muted)">{formatDateTime(m.created_at)}</time>
              {m.is_mine && <ConfirmButton label="Sil" confirmLabel="Herkesten silinsin mi?" disabled={busy}
                onConfirm={() => void run(() => staffApi.chatDelete(m.id)).then(async (ok) => {
                  if (!ok) return
                  setMessages((old) => old?.filter((x) => x.id !== m.id) ?? null)
                  onChanged()
                })} />}
            </div>
          </article>
        ))}
      </div>

      {school.is_writable && (
        <form onSubmit={send} className="space-y-2 border-t border-(--border-subtle) p-3">
          {error && <Notice kind="error">{error}</Notice>}
          {file && (
            <p className="flex items-center gap-2 rounded-xl bg-(--bg-subtle) px-3 py-1.5 text-sm text-(--text-primary)">
              <Paperclip size={15} className="shrink-0" /><span className="min-w-0 flex-1 truncate">{file.name} ({fileSize(file.size)})</span>
              <button type="button" aria-label="Eki kaldır" onClick={() => setFile(null)} className="rounded-lg p-1.5 hover:bg-(--bg-muted)"><X size={15} /></button>
            </p>
          )}
          <div className="flex items-end gap-2">
            <label title="Belge veya görsel ekle (en fazla 10 MB)" className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl text-(--text-secondary) hover:bg-(--bg-subtle) focus-within:outline-2 focus-within:outline-indigo-500">
              <Paperclip size={19} />
              <input type="file" aria-label="Belge veya görsel ekle" accept={FILE_ACCEPT} className="sr-only" onChange={(e) => { setFile(e.target.files?.[0] ?? null); e.target.value = '' }} />
            </label>
            <textarea aria-label="Mesaj" rows={1} maxLength={4000} placeholder="Mesaj yazın" className={cn(inputClass, 'max-h-32 min-w-0 flex-1 resize-none [field-sizing:content]')}
              value={body} onChange={(e) => setBody(e.target.value)} />
            <Button type="submit" className="w-11 shrink-0 px-0 sm:px-0" loading={busy} disabled={!body.trim() && !file} leftIcon={<Send size={18} />} aria-label="Gönder" />
          </div>
        </form>
      )}
      {!school.is_writable && error && <div className="p-3"><Notice kind="error">{error}</Notice></div>}
    </section>
  )
}
