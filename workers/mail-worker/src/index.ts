import { authMails, escapeHtml, inviteMail, verifyHook, type Mail } from './accountMail'

export interface Env {
  SUPPORT_INBOX: KVNamespace
  AUTH_SUPABASE_URL: string
  AUTH_SUPABASE_ANON_KEY: string
  /** Supabase > Authentication > Hooks > Send Email anahtarı (gizli) */
  SEND_EMAIL_HOOK_SECRET?: string
  SUPABASE_URL?: string
  SUPABASE_SERVICE_ROLE_KEY?: string
  EMAIL: {
    send(payload: {
      from: string | { email: string; name?: string }
      to: string | { email: string; name?: string } | Array<string | { email: string; name?: string }>
      replyTo?: string | { email: string; name?: string }
      subject: string
      html?: string
      text?: string
    }): Promise<{ messageId: string }>
  }
}

interface ForwardableEmailMessage {
  readonly from: string
  readonly to: string
  readonly headers: Headers
  readonly raw: ReadableStream<Uint8Array>
  forward(rcptTo: string, headers?: Headers): Promise<void>
}

interface SupportMessageRecord {
  id: string
  source: 'app' | 'email'
  category: string
  senderName: string
  senderEmail?: string
  subject: string
  body: string
  status: 'open' | 'replied' | 'archived'
  createdAt: string
  replyText?: string
  repliedAt?: string
}

const ADMIN_FORWARD_EMAIL = 'bagkonak32hs@gmail.com'
const FROM_EMAIL = 'info@lgsrota.com.tr'

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
}

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', ...CORS_HEADERS },
  })
}

/** İsteği yapanın oturumunu Supabase'e doğrulatır; yalnızca platform yöneticileri geçer. */
async function isAuthorizedAdmin(req: Request, env: Env): Promise<boolean> {
  const authorization = req.headers.get('Authorization') ?? ''
  if (!/^Bearer \S+$/.test(authorization)) return false
  try {
    const res = await fetch(`${env.AUTH_SUPABASE_URL}/rest/v1/rpc/school_is_platform_admin`, {
      method: 'POST',
      headers: { apikey: env.AUTH_SUPABASE_ANON_KEY, Authorization: authorization, 'Content-Type': 'application/json' },
      body: '{}',
    })
    return res.ok && (await res.json()) === true
  } catch {
    return false
  }
}

async function sendMail(env: Env, mail: Mail): Promise<void> {
  await env.EMAIL.send({ from: { email: FROM_EMAIL, name: 'LGS Rota' }, replyTo: FROM_EMAIL, ...mail })
}

function extractReadableBody(rawText: string): string {
  // Basit MIME/text gövdesi ayıklayıcı (harici bağımlılık olmadan)
  const splitIdx = rawText.indexOf('\r\n\r\n')
  const bodyPart = splitIdx >= 0 ? rawText.slice(splitIdx + 4) : rawText
  return bodyPart
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 1500)
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS })
    }

    const url = new URL(request.url)

    // 1. Öğrenci / Veli İletişim Formu (App -> Admin)
    if (url.pathname === '/contact' && request.method === 'POST') {
      try {
        const body = (await request.json()) as Partial<SupportMessageRecord>
        const id = `msg-${Date.now()}-${crypto.randomUUID().slice(0, 8)}`
        const record: SupportMessageRecord = {
          id,
          source: 'app',
          category: String(body.category || 'Genel Destek'),
          senderName: String(body.senderName || 'Öğrenci').slice(0, 80),
          senderEmail: body.senderEmail ? String(body.senderEmail).trim().slice(0, 120) : undefined,
          subject: String(body.subject || 'Uygulama Bildirimi').slice(0, 160),
          body: String(body.body || '').slice(0, 3000),
          status: 'open',
          createdAt: new Date().toISOString(),
        }
        await env.SUPPORT_INBOX.put(id, JSON.stringify(record))

        // Yönetici e-postasına anlık bildirim gönder
        try {
          await env.EMAIL.send({
            from: { email: FROM_EMAIL, name: 'LGS Rota Destek' },
            to: { email: ADMIN_FORWARD_EMAIL, name: 'LGS Rota Yönetici' },
            ...(record.senderEmail ? { replyTo: record.senderEmail } : {}),
            subject: `[LGS Rota · ${record.category}] ${record.subject}`,
            text: `Gönderen: ${record.senderName} (${record.senderEmail || 'e-posta belirtilmedi'})\nKategori: ${record.category}\n\n${record.body}`,
            html: `<p><strong>Gönderen:</strong> ${escapeHtml(record.senderName)} (${escapeHtml(record.senderEmail || 'e-posta belirtilmedi')})</p><p><strong>Kategori:</strong> ${escapeHtml(record.category)}</p><hr/><p>${escapeHtml(record.body).replace(/\n/g, '<br/>')}</p>`,
          })
        } catch {
          // E-posta gönderimi başarısız olsa da kayıt KV'de saklanır
        }

        return json({ ok: true, id })
      } catch {
        return json({ ok: false, error: 'Geçersiz istek' }, 400)
      }
    }

    // 2. Admin Gelen Kutusu Listeleme
    if (url.pathname === '/inbox' && request.method === 'GET') {
      if (!(await isAuthorizedAdmin(request, env))) return json({ error: 'Yetkisiz' }, 401)
      const list = await env.SUPPORT_INBOX.list({ limit: 100 })
      const items = await Promise.all(
        list.keys.map(async (k) => {
          const val = await env.SUPPORT_INBOX.get(k.name)
          return val ? (JSON.parse(val) as SupportMessageRecord) : null
        })
      )
      const sorted = items
        .filter((x): x is SupportMessageRecord => Boolean(x))
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      return json({ items: sorted })
    }

    // 3. Admin Panelinden Yanıt / Yeni E-posta Gönderme
    if ((url.pathname === '/reply' || url.pathname === '/send') && request.method === 'POST') {
      if (!(await isAuthorizedAdmin(request, env))) return json({ error: 'Yetkisiz' }, 401)
      try {
        const body = (await request.json()) as {
          id?: string
          toEmail: string
          toName?: string
          subject: string
          message: string
        }
        if (!body.toEmail || !body.message) {
          return json({ ok: false, error: 'Alıcı e-posta ve mesaj zorunludur' }, 400)
        }

        const toAddr = body.toName?.trim()
          ? { email: body.toEmail.trim(), name: body.toName.trim() }
          : body.toEmail.trim()

        const sendRes = await env.EMAIL.send({
          from: { email: FROM_EMAIL, name: 'LGS Rota Destek' },
          to: toAddr,
          replyTo: FROM_EMAIL,
          subject: body.subject || 'LGS Rota Destek Yanıtı',
          text: body.message,
          html: `<div style="font-family:sans-serif;line-height:1.6;"><p>${body.message.replace(/\n/g, '<br/>')}</p><hr/><p style="font-size:12px;color:#64748b;">LGS Rota · https://lgsrota.com.tr</p></div>`,
        })

        if (body.id) {
          const raw = await env.SUPPORT_INBOX.get(body.id)
          if (raw) {
            const existing = JSON.parse(raw) as SupportMessageRecord
            existing.status = 'replied'
            existing.replyText = body.message
            existing.repliedAt = new Date().toISOString()
            await env.SUPPORT_INBOX.put(body.id, JSON.stringify(existing))
          }
        }

        return json({ ok: true, messageId: sendRes.messageId })
      } catch (err) {
        return json({ ok: false, error: err instanceof Error ? err.message : 'E-posta gönderilemedi' }, 500)
      }
    }

    // 4. Durum Güncelleme (Arşivle / Açık)
    if (url.pathname === '/status' && request.method === 'PATCH') {
      if (!(await isAuthorizedAdmin(request, env))) return json({ error: 'Yetkisiz' }, 401)
      const body = (await request.json()) as { id: string; status: SupportMessageRecord['status'] }
      const raw = await env.SUPPORT_INBOX.get(body.id)
      if (!raw) return json({ ok: false, error: 'Bulunamadı' }, 404)
      const existing = JSON.parse(raw) as SupportMessageRecord
      existing.status = body.status
      await env.SUPPORT_INBOX.put(body.id, JSON.stringify(existing))
      return json({ ok: true })
    }

    // 5. Mesaj Silme
    if (url.pathname === '/delete' && request.method === 'DELETE') {
      if (!(await isAuthorizedAdmin(request, env))) return json({ error: 'Yetkisiz' }, 401)
      const id = url.searchParams.get('id')
      if (!id) return json({ ok: false, error: 'id zorunludur' }, 400)
      await env.SUPPORT_INBOX.delete(id)
      return json({ ok: true })
    }

    // 6. Haftalık Veli Özeti Manuel Tetikleme (Admin)
    if (url.pathname === '/weekly-summary' && request.method === 'POST') {
      if (!(await isAuthorizedAdmin(request, env))) return json({ error: 'Yetkisiz' }, 401)
      const result = await sendWeeklyParentSummaries(env)
      return json(result, result.ok ? 200 : 500)
    }

    // 7. Okul daveti: yetkiyi, alıcıyı ve gönderim sınırını veritabanı belirler
    if (url.pathname === '/school-invite' && request.method === 'POST') {
      const authorization = request.headers.get('Authorization') ?? ''
      if (!/^Bearer \S+$/.test(authorization)) return json({ ok: false, error: 'Yetkisiz' }, 401)
      try {
        const { code } = (await request.json()) as { code: string }
        const res = await fetch(`${env.AUTH_SUPABASE_URL}/rest/v1/rpc/school_invite_mail`, {
          method: 'POST',
          headers: { apikey: env.AUTH_SUPABASE_ANON_KEY, Authorization: authorization, 'Content-Type': 'application/json' },
          body: JSON.stringify({ p_code: String(code) }),
        })
        const data = (await res.json()) as Parameters<typeof inviteMail>[0] & { code: string; message?: string }
        if (!res.ok) return json({ ok: false, error: data.code === 'P0001' ? data.message : 'Davet gönderilemedi' }, 403)
        await sendMail(env, inviteMail(data))
        return json({ ok: true })
      } catch (err) {
        console.error('school-invite', err)
        return json({ ok: false, error: 'E-posta gönderilemedi' }, 500)
      }
    }

    // 8. Supabase hesap postaları (onay, giriş kodu, şifre yenileme)
    if (url.pathname === '/auth-email' && request.method === 'POST') {
      const body = await request.text()
      if (!env.SEND_EMAIL_HOOK_SECRET || !(await verifyHook(request.headers, body, env.SEND_EMAIL_HOOK_SECRET))) {
        return json({ error: { http_code: 401, message: 'Geçersiz imza' } }, 401)
      }
      try {
        await Promise.all(authMails(JSON.parse(body), env.AUTH_SUPABASE_URL).map((m) => sendMail(env, m)))
        return json({})
      } catch (err) {
        console.error('auth-email', err)
        return json({ error: { http_code: 500, message: 'E-posta gönderilemedi' } }, 500)
      }
    }

    return json({ ok: true, service: 'lgs-rota-mail' })
  },

  // Haftalık Cron Trigger (Her Pazar 17:00 UTC = 20:00 TRT)
  async scheduled(_event: unknown, env: Env): Promise<void> {
    await sendWeeklyParentSummaries(env)
  },

  // Gelen e-postaları yakala -> hem Gmail'e ilet hem Admin Gelen Kutusuna kaydet
  async email(message: ForwardableEmailMessage, env: Env): Promise<void> {
    const rawBuf = await new Response(message.raw).arrayBuffer()
    const rawText = new TextDecoder().decode(rawBuf)
    const subject = message.headers.get('subject') || '(Konusuz E-posta)'
    const id = `mail-${Date.now()}-${crypto.randomUUID().slice(0, 8)}`
    const record: SupportMessageRecord = {
      id,
      source: 'email',
      category: 'Gelen E-posta',
      senderName: message.from,
      senderEmail: message.from,
      subject,
      body: extractReadableBody(rawText) || `Alıcı: ${message.to}`,
      status: 'open',
      createdAt: new Date().toISOString(),
    }
    await env.SUPPORT_INBOX.put(id, JSON.stringify(record))
    await message.forward(ADMIN_FORWARD_EMAIL)
  },
}

async function sendWeeklyParentSummaries(env: Env): Promise<{ ok: boolean; sent: number; error?: string }> {
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
    return { ok: false, sent: 0, error: 'SUPABASE_URL veya SUPABASE_SERVICE_ROLE_KEY tanımlı değil' }
  }

  const headers = {
    apikey: env.SUPABASE_SERVICE_ROLE_KEY,
    Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
    'Content-Type': 'application/json',
  }
  const base = env.SUPABASE_URL.replace(/\/$/, '')
  const studentsRes = await fetch(`${base}/rest/v1/students?select=*`, { headers })
  if (!studentsRes.ok) {
    return { ok: false, sent: 0, error: `Students sorgusu başarısız (${studentsRes.status})` }
  }

  const students = (await studentsRes.json()) as Array<Record<string, unknown>>
  const weekAgoIso = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()
  let sent = 0

  for (const r of students) {
    const settings = (r.settings as Record<string, unknown>) ?? {}
    const parentEmail = typeof settings.parentEmail === 'string' ? settings.parentEmail.trim().toLowerCase() : ''
    const privacy = (settings.parentPrivacy as { showMistakes?: boolean; showStudyTime?: boolean; weeklyEmailSummary?: boolean }) ?? {}
    if (!parentEmail || !parentEmail.includes('@') || privacy.weeklyEmailSummary === false) continue

    const studentId = String(r.id)
    const name = String(r.name || 'Öğrenci')
    const grade = Number(r.grade || 8)
    const streakDays = Number(r.streak || 0)

    const [statsRes, sessionsRes] = await Promise.all([
      fetch(`${base}/rest/v1/student_stats?student_id=eq.${encodeURIComponent(studentId)}&select=*`, { headers }),
      fetch(`${base}/rest/v1/quiz_sessions?student_id=eq.${encodeURIComponent(studentId)}&started_at=gte.${encodeURIComponent(weekAgoIso)}&select=question_ids`, { headers }),
    ])

    const statsRows = statsRes.ok ? ((await statsRes.json()) as Array<Record<string, unknown>>) : []
    const sessionsRows = sessionsRes.ok ? ((await sessionsRes.json()) as Array<Record<string, unknown>>) : []

    const stats = statsRows[0] ?? {}
    const totalQuestions = Number(stats.total_questions || 0)
    const accuracy = Math.round(Number(stats.accuracy || 0))
    const level = Number(stats.current_level || 1)
    const weeklyQuestions = sessionsRows.reduce(
      (sum, s) => sum + (Array.isArray(s.question_ids) ? s.question_ids.length : 0),
      0
    )
    const weeklyGoal = Number(settings.weeklyQuestionGoal || 100)
    const weeklyGoalPct = Math.min(100, Math.round((weeklyQuestions / Math.max(1, weeklyGoal)) * 100))
    const rewardContract = (settings.rewardContract as { rewardTitle?: string; approved?: boolean }) ?? {}
    const rewardTitle = rewardContract.rewardTitle || 'Haftalık motivasyon ödülü'

    const coachNote =
      accuracy >= 80 && weeklyQuestions >= weeklyGoal
        ? `${name} bu hafta hem doğruluk (%${accuracy}) hem soru hedefinde çok güçlü ilerliyor. Çabasını takdir edip denge için kısa bir dinlenme önerebilirsiniz.`
        : accuracy < 60
          ? `Doğruluk oranı (%${accuracy}) biraz zorlandığını gösteriyor. Yeni konu yerine "Yanlışlarım" ekranından geçmiş hataları birlikte tekrar etmesi çok faydalı olur.`
          : streakDays >= 3
            ? `${streakDays} günlük düzenli çalışma serisi harika! Bu tempoyu korumak için günde 10 dakikalık pratik yapması önerilir.`
            : `Bu hafta ${weeklyQuestions} soru çözüldü. Günlük küçük ama düzenli hedefler (15-20 dk) motivasyonu hızla artıracaktır.`

    const wins = [
      weeklyQuestions > 0 ? `Bu hafta ${weeklyQuestions} yeni soru çözerek pratik yaptı.` : `Toplam ${totalQuestions} soruluk birikime ulaştı.`,
      streakDays >= 2 ? `${streakDays} günlük düzenli çalışma serisiyle istikrarını korudu.` : `Seviye ${level} aşamasına ulaşarak gelişimini sürdürdü.`,
      accuracy >= 70 ? `%${accuracy} doğruluk oranıyla güçlü bir kavrama sergiledi.` : `Hatalarını görerek öğrenme sürecini aktif tuttu.`,
    ]
    const supportArea =
      accuracy < 65
        ? 'Destek Alanı: Yeni konular yerine "Yanlışlarım" ekranından 10 soruluk tekrar yapmak özgüveni hızla artıracaktır.'
        : weeklyQuestions < weeklyGoal
          ? `Destek Alanı: Haftalık ${weeklyGoal} soru hedefini tamamlamak için günde 15 dakikalık kısa oturumlar planlanabilir.`
          : 'Destek Alanı: Haftalık hedef tamamlandı; sınav temposunu korumak için haftada 1 tam LGS denemesi önerilir.'

    const mistakeNote = privacy.showMistakes === false ? 'Öğrenci tercihi gereği hata detayları gizlendi.' : 'Hata analizi veli raporuna dahil ediliyor.'
    const studyTimeNote = privacy.showStudyTime === false ? 'Gizli' : `${Math.round(Number(stats.total_study_seconds || 0) / 3600)} saat toplam`

    const html = `
      <div style="font-family:system-ui,-apple-system,sans-serif;max-width:600px;margin:0 auto;padding:24px;background:#f8fafc;color:#0f172a;border-radius:16px;">
        <h2 style="margin:0 0 4px;color:#312e81;">LGS Rota — Haftalık Veli Özeti</h2>
        <p style="margin:0 0 18px;color:#475569;font-size:13px;">${name} (${grade}. Sınıf)</p>
        <table style="width:100%;border-collapse:separate;border-spacing:8px;margin-bottom:16px;">
          <tr>
            <td style="background:#eef2ff;padding:12px;border-radius:10px;"><strong>Toplam Soru:</strong> ${totalQuestions}</td>
            <td style="background:#f0fdf4;padding:12px;border-radius:10px;"><strong>Seviye:</strong> ${level}</td>
          </tr>
          <tr>
            <td style="background:#fffbeb;padding:12px;border-radius:10px;"><strong>Çalışma Süresi:</strong> ${studyTimeNote}</td>
            <td style="background:#faf5ff;padding:12px;border-radius:10px;"><strong>Seri:</strong> ${streakDays} gün</td>
          </tr>
        </table>
        <div style="background:#ffffff;border:1px solid #e2e8f0;padding:14px;border-radius:12px;margin-bottom:12px;">
          <strong>Haftalık Rapor (%${weeklyGoalPct}):</strong> Son 7 günde <strong>${weeklyQuestions} / ${weeklyGoal} soru</strong> çözüldü, ortalama doğruluk <strong>%${accuracy}</strong>. <br/>
          <span style="font-size:12px;color:#64748b;">${mistakeNote}</span>
        </div>
        <div style="background:#ecfdf5;border:1px solid #a7f3d0;padding:14px;border-radius:12px;margin-bottom:12px;">
          <strong>Haftalık Veli Koçluk Notu:</strong><br/>${coachNote}
        </div>
        <div style="background:#eef2ff;border:1px solid #c7d2fe;padding:14px;border-radius:12px;margin-bottom:12px;">
          <strong>Bu Hafta Öne Çıkan 3 Başarı:</strong>
          <ul style="margin:6px 0 8px;padding-left:18px;">
            <li>${wins[0]}</li>
            <li>${wins[1]}</li>
            <li>${wins[2]}</li>
          </ul>
          <strong>${supportArea}</strong>
        </div>
        <div style="background:#fffbeb;border:1px solid #fde68a;padding:14px;border-radius:12px;font-size:13px;">
          <strong>Veli–Öğrenci Ödül Sözleşmesi:</strong> ${rewardTitle} (${weeklyQuestions >= weeklyGoal ? 'Hedef Tamamlandı!' : `${weeklyQuestions}/${weeklyGoal} soru`})
        </div>
      </div>
    `
    const text = `${name} (${grade}. Sınıf) — Haftalık Veli Özeti\nToplam Soru: ${totalQuestions} | Seviye: ${level} | Seri: ${streakDays} gün | Doğruluk: %${accuracy}\nHaftalık Hedef: ${weeklyQuestions}/${weeklyGoal} (%${weeklyGoalPct})\nKoçluk Notu: ${coachNote}\nBaşarılar:\n- ${wins.join('\n- ')}\n${supportArea}\nÖdül Sözleşmesi: ${rewardTitle}`

    try {
      await env.EMAIL.send({
        from: { email: FROM_EMAIL, name: 'LGS Rota Veli Raporu' },
        to: parentEmail,
        replyTo: FROM_EMAIL,
        subject: `[LGS Rota] ${name} — Haftalık Çalışma Özeti`,
        text,
        html,
      })
      sent++
    } catch {
      // Tekil e-posta hatası diğer öğrencileri durdurmasın
    }
  }

  return { ok: true, sent }
}
