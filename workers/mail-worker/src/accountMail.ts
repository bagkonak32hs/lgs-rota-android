const SITE = 'https://lgsrota.com.tr'

export interface Mail { to: string; subject: string; text: string; html: string }

export function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
}

function layout(p: { title: string; paragraphs: string[]; code: string; url?: string; button?: string; note: string }): { text: string; html: string } {
  const link = p.url && p.button
    ? `<p style="margin:24px 0"><a href="${escapeHtml(p.url)}" style="background:#4f46e5;color:#fff;padding:12px 22px;border-radius:10px;text-decoration:none;font-weight:700;display:inline-block">${escapeHtml(p.button)}</a></p>`
    : ''
  return {
    text: [p.title, ...p.paragraphs, `Kod: ${p.code}`, ...(p.url ? [`${p.button}: ${p.url}`] : []), p.note].join('\n\n'),
    html: `<div style="font-family:system-ui,-apple-system,sans-serif;max-width:520px;margin:0 auto;padding:24px;color:#0f172a;line-height:1.6">
<h2 style="margin:0 0 12px;color:#312e81">${escapeHtml(p.title)}</h2>
${p.paragraphs.map((x) => `<p style="margin:0 0 12px">${escapeHtml(x)}</p>`).join('')}
<p style="margin:16px 0;padding:14px;background:#eef2ff;border-radius:10px;font-size:22px;font-weight:700;text-align:center;letter-spacing:1px">${escapeHtml(p.code)}</p>
${link}<p style="margin:16px 0 0;font-size:12px;color:#64748b">${escapeHtml(p.note)}<br>LGS Rota · ${SITE}</p></div>`,
  }
}

export function inviteMail(i: { email: string; name: string; role: string; code: string; school: string }): Mail {
  const role = i.role === 'manager' ? 'okul yöneticisi' : 'öğretmen'
  return {
    to: i.email,
    subject: `${i.school} — LGS Rota okul daveti`,
    ...layout({
      title: `Merhaba ${i.name}`,
      paragraphs: [
        `${i.school} okuluna ${role} olarak davet edildiniz.`,
        'Aşağıdaki düğmeye basın, hesabınızı oluşturun veya giriş yapın. Davet kodunuz sayfada hazır gelir.',
      ],
      code: i.code,
      url: `${SITE}/okul?davet=${encodeURIComponent(i.code)}`,
      button: 'Okul paneline gir',
      note: 'Davet 7 gün geçerlidir ve bir kez kullanılır. Bu daveti beklemiyorsanız e-postayı silebilirsiniz.',
    }),
  }
}

/** Standard Webhooks imzası: Supabase'den gelmeyen istekleri eler. */
export async function verifyHook(headers: Headers, body: string, secret: string): Promise<boolean> {
  const id = headers.get('webhook-id')
  const timestamp = headers.get('webhook-timestamp')
  const signatures = headers.get('webhook-signature')
  if (!id || !timestamp || !signatures || !(Math.abs(Date.now() / 1000 - Number(timestamp)) < 300)) return false
  const bytes = (b64: string) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))
  try {
    const key = await crypto.subtle.importKey('raw', bytes(secret.trim().replace(/^v1,/, '').replace(/^whsec_/, '')),
      { name: 'HMAC', hash: 'SHA-256' }, false, ['verify'])
    const content = new TextEncoder().encode(`${id}.${timestamp}.${body}`)
    for (const s of signatures.split(' ')) {
      if (s.startsWith('v1,') && await crypto.subtle.verify('HMAC', key, bytes(s.slice(3)), content)) return true
    }
  } catch { /* bozuk imza veya anahtar */ }
  return false
}

interface HookPayload {
  user: { email: string; new_email?: string }
  email_data: { token: string; token_hash: string; token_new?: string; token_hash_new?: string; redirect_to: string; email_action_type: string }
}

const ACTIONS: Record<string, { subject: string; text: string; button?: string }> = {
  signup: { subject: 'Hesabınızı onaylayın', text: 'LGS Rota hesabınızı onaylamak için kodu açık olan sayfaya girin veya düğmeye basın.', button: 'Hesabımı onayla' },
  invite: { subject: 'LGS Rota daveti', text: 'LGS Rota hesabınızı açmak için düğmeye basın.', button: 'Hesabımı aç' },
  magiclink: { subject: 'Giriş kodunuz', text: 'LGS Rota\'ya girmek için kodu açık olan sayfaya girin veya düğmeye basın.', button: 'Giriş yap' },
  email: { subject: 'Giriş kodunuz', text: 'LGS Rota\'ya girmek için kodu açık olan sayfaya girin veya düğmeye basın.', button: 'Giriş yap' },
  recovery: { subject: 'Şifre yenileme', text: 'Şifrenizi yenilemek için kodu girin veya düğmeye basın.', button: 'Şifremi yenile' },
  email_change: { subject: 'E-posta değişikliğini onaylayın', text: 'E-posta adresinizi değiştirmek için onaylayın.', button: 'Değişikliği onayla' },
  reauthentication: { subject: 'Doğrulama kodunuz', text: 'İşlemi tamamlamak için kodu girin.' },
}

export function authMails(p: HookPayload, supabaseUrl: string): Mail[] {
  const { user, email_data: d } = p
  const action = ACTIONS[d.email_action_type]
  if (!action) return [] // bilgilendirme bildirimleri
  const mail = (to: string, code: string, hash: string): Mail => ({
    to,
    subject: `${action.subject} — LGS Rota`,
    ...layout({
      title: action.subject,
      paragraphs: [action.text],
      code,
      button: action.button,
      url: action.button && `${supabaseUrl}/auth/v1/verify?token=${encodeURIComponent(hash)}&type=${d.email_action_type}&redirect_to=${encodeURIComponent(d.redirect_to)}`,
      note: 'Kodu kimseyle paylaşmayın. Bu işlemi siz yapmadıysanız e-postayı silebilirsiniz.',
    }),
  })
  if (d.email_action_type === 'email_change' && user.new_email) {
    // Alan adları Supabase'de ters: token + token_hash_new eski adrese aittir
    return d.token_hash_new && d.token_new
      ? [mail(user.email, d.token, d.token_hash_new), mail(user.new_email, d.token_new, d.token_hash)]
      : [mail(user.new_email, d.token || d.token_new || '', d.token_hash)]
  }
  return [mail(user.email, d.token, d.token_hash)]
}
