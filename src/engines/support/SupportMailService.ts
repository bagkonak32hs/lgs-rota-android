export const MAIL_WORKER_URL = 'https://lgs-rota-mail.wwwgreendevcodecom.workers.dev'
const ADMIN_HEADER_TOKEN = 'lgsrota-admin-mail-v1'

export interface SupportMessage {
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

export async function sendSupportMessage(payload: {
  category: string
  senderName: string
  senderEmail?: string
  subject: string
  body: string
}): Promise<{ ok: boolean; id?: string; error?: string }> {
  try {
    const res = await fetch(`${MAIL_WORKER_URL}/contact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    return (await res.json()) as { ok: boolean; id?: string; error?: string }
  } catch {
    return { ok: false, error: 'Sunucuya ulaşılamadı' }
  }
}

export async function fetchSupportInbox(): Promise<SupportMessage[]> {
  const res = await fetch(`${MAIL_WORKER_URL}/inbox`, {
    headers: { 'x-lgsrota-admin': ADMIN_HEADER_TOKEN },
  })
  if (!res.ok) return []
  const data = (await res.json()) as { items?: SupportMessage[] }
  return data.items ?? []
}

export async function sendAdminEmailReply(payload: {
  id?: string
  toEmail: string
  toName?: string
  subject: string
  message: string
}): Promise<{ ok: boolean; messageId?: string; error?: string }> {
  const res = await fetch(`${MAIL_WORKER_URL}/reply`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-lgsrota-admin': ADMIN_HEADER_TOKEN,
    },
    body: JSON.stringify(payload),
  })
  return (await res.json()) as { ok: boolean; messageId?: string; error?: string }
}

export async function updateSupportMessageStatus(
  id: string,
  status: SupportMessage['status']
): Promise<boolean> {
  const res = await fetch(`${MAIL_WORKER_URL}/status`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      'x-lgsrota-admin': ADMIN_HEADER_TOKEN,
    },
    body: JSON.stringify({ id, status }),
  })
  return res.ok
}

export async function deleteSupportMessage(id: string): Promise<boolean> {
  const res = await fetch(`${MAIL_WORKER_URL}/delete?id=${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: {
      'x-lgsrota-admin': ADMIN_HEADER_TOKEN,
    },
  })
  return res.ok
}
