import { getSetting, setSetting } from '@storage/supabase'
import { supabase as _supabase } from '@storage/supabase/client'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const sb = _supabase as any

export interface BankAccountInfo {
  bankName: string
  accountHolder: string
  iban: string
  note?: string
  updatedAt?: string
}

export interface PaymentReceipt {
  id: string
  studentId?: string
  studentName: string
  senderName: string
  senderEmail: string
  phone?: string
  plan: 'pro' | 'premium'
  billingCycle: 'monthly' | 'yearly'
  amountText: string
  receiptNote: string
  receiptImageDataUrl?: string
  status: 'pending' | 'approved' | 'rejected'
  createdAt: string
}

const BANK_KEY = 'bank_account_info'
const RECEIPTS_KEY = 'payment_receipts'

export async function fetchBankAccountInfo(): Promise<BankAccountInfo | null> {
  try {
    const info = await getSetting<BankAccountInfo | null>(BANK_KEY, null)
    if (!info || !info.iban) return null
    return info
  } catch {
    return null
  }
}

export async function saveBankAccountInfo(info: BankAccountInfo): Promise<void> {
  await setSetting(BANK_KEY, {
    ...info,
    updatedAt: new Date().toISOString(),
  })
}

export async function fetchPaymentReceipts(): Promise<PaymentReceipt[]> {
  try {
    const list = await getSetting<PaymentReceipt[]>(RECEIPTS_KEY, [])
    return Array.isArray(list) ? list : []
  } catch {
    return []
  }
}

/** Dekontu yöneticiye iletir; gönderen listeyi göremez. */
export async function submitPaymentReceipt(
  input: Omit<PaymentReceipt, 'id' | 'status' | 'createdAt'>
): Promise<void> {
  const { error } = await sb.rpc('submit_payment_receipt', { p_receipt: input })
  if (error) throw new Error(error.code === 'P0001' ? error.message : 'Dekont gönderilemedi, lütfen tekrar deneyin.')
}

export async function updatePaymentReceiptStatus(
  id: string,
  status: PaymentReceipt['status']
): Promise<PaymentReceipt[]> {
  const existing = await fetchPaymentReceipts()
  const next = existing.map((r) => (r.id === id ? { ...r, status } : r))
  await setSetting(RECEIPTS_KEY, next)
  return next
}

export async function deletePaymentReceipt(id: string): Promise<PaymentReceipt[]> {
  const existing = await fetchPaymentReceipts()
  const next = existing.filter((r) => r.id !== id)
  await setSetting(RECEIPTS_KEY, next)
  return next
}
