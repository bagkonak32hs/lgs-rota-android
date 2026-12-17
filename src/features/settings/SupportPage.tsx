import { useState } from 'react'
import { motion } from 'framer-motion'
import { Mail, Send, CheckCircle2, MessageSquarePlus, AlertCircle } from 'lucide-react'
import { Card } from '@components/ui/Card'
import { useStudentStore } from '@app/stores/studentStore'
import { sendSupportMessage } from '@engines/support/SupportMailService'

const CATEGORIES = [
  'Soru / Cevap Hatası',
  'Görsel / Video Sorunu',
  'Öneri & Geliştirme',
  'Hesap / Teknik Destek',
]

export default function SupportPage() {
  const profile = useStudentStore((s) => s.profile)
  const [category, setCategory] = useState(CATEGORIES[0])
  const [senderName, setSenderName] = useState(profile?.name ?? '')
  const [senderEmail, setSenderEmail] = useState('')
  const [subject, setSubject] = useState('')
  const [body, setBody] = useState('')
  const [sending, setSending] = useState(false)
  const [statusMsg, setStatusMsg] = useState<{ ok: boolean; text: string } | null>(null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!body.trim() || sending) return
    setSending(true)
    setStatusMsg(null)
    const res = await sendSupportMessage({
      category,
      senderName: senderName.trim() || profile?.name || 'Öğrenci',
      senderEmail: senderEmail.trim() || undefined,
      subject: subject.trim() || category,
      body: body.trim(),
    })
    setSending(false)
    if (res.ok) {
      setStatusMsg({
        ok: true,
        text: 'Mesajın başarıyla iletildi! E-posta adresini yazdıysan destek@lgsrota.com.tr üzerinden yanıt alacaksın.',
      })
      setSubject('')
      setBody('')
    } else {
      setStatusMsg({
        ok: false,
        text: res.error || 'Mesaj gönderilemedi. Lütfen destek@lgsrota.com.tr adresine e-posta gönder.',
      })
    }
  }

  return (
    <div className="p-4 md:p-6 max-w-2xl mx-auto pb-24 lg:pb-8">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <h1
          className="text-2xl sm:text-3xl font-black text-(--text-primary) tracking-tight"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          İletişim &amp; Destek
        </h1>
        <p className="text-(--text-muted) text-sm mt-1">
          Soru hatalarını, eksik içerikleri veya önerilerini doğrudan ekibimize ilet.
        </p>
      </motion.div>

      <Card variant="bordered" className="mt-5">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-(--text-muted) mb-2">Konu Türü</label>
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
                    category === cat
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-(--bg-subtle) text-(--text-secondary) border-(--border-default) hover:border-indigo-400'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-(--text-muted) mb-1.5">Adın</label>
              <input
                type="text"
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
                placeholder="Adın"
                className="w-full px-3.5 py-2.5 rounded-xl bg-(--bg-subtle) border border-(--border-default) text-sm text-(--text-primary) outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-(--text-muted) mb-1.5">
                E-posta (Yanıt için isteğe bağlı)
              </label>
              <input
                type="email"
                value={senderEmail}
                onChange={(e) => setSenderEmail(e.target.value)}
                placeholder="ornek@mail.com"
                className="w-full px-3.5 py-2.5 rounded-xl bg-(--bg-subtle) border border-(--border-default) text-sm text-(--text-primary) outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-(--text-muted) mb-1.5">Başlık</label>
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Örn: Matematik Karekök 5. soru görseli"
              className="w-full px-3.5 py-2.5 rounded-xl bg-(--bg-subtle) border border-(--border-default) text-sm text-(--text-primary) outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-(--text-muted) mb-1.5">Mesajın</label>
            <textarea
              rows={4}
              required
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Karşılaştığın durumu veya önerini kısaca yaz..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-(--bg-subtle) border border-(--border-default) text-sm text-(--text-primary) outline-none focus:border-indigo-500 resize-y"
            />
          </div>

          {statusMsg && (
            <div
              className={`flex items-start gap-2 p-3 rounded-xl text-xs font-semibold ${
                statusMsg.ok
                  ? 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-300'
                  : 'bg-rose-500/12 text-rose-600 dark:text-rose-300'
              }`}
            >
              {statusMsg.ok ? <CheckCircle2 size={15} className="shrink-0 mt-0.5" /> : <AlertCircle size={15} className="shrink-0 mt-0.5" />}
              <span>{statusMsg.text}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={sending || !body.trim()}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-sm font-bold transition-colors"
          >
            <Send size={15} />
            {sending ? 'Gönderiliyor...' : 'Mesajı Gönder'}
          </button>
        </form>
      </Card>

      <Card variant="bordered" className="mt-4">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-500/12 text-indigo-500 flex items-center justify-center shrink-0">
              <Mail size={16} />
            </div>
            <div>
              <p className="text-xs font-bold text-(--text-primary)">Doğrudan E-posta</p>
              <p className="text-xs text-(--text-muted)">destek@lgsrota.com.tr · info@lgsrota.com.tr</p>
            </div>
          </div>
          <a
            href="mailto:destek@lgsrota.com.tr"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-(--bg-subtle) hover:bg-(--border-default) text-xs font-bold text-(--text-primary)"
          >
            <MessageSquarePlus size={13} />
            E-posta Uygulaması Aç
          </a>
        </div>
      </Card>
    </div>
  )
}
