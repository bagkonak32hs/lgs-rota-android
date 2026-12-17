import { getSetting, setSetting } from '@storage/supabase'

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

export async function submitPaymentReceipt(
  input: Omit<PaymentReceipt, 'id' | 'status' | 'createdAt'>
): Promise<PaymentReceipt> {
  const existing = await fetchPaymentReceipts()
  const receipt: PaymentReceipt = {
    ...input,
    id: crypto.randomUUID(),
    status: 'pending',
    createdAt: new Date().toISOString(),
  }
  const next = [receipt, ...existing].slice(0, 150)
  await setSetting(RECEIPTS_KEY, next)
  return receipt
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
