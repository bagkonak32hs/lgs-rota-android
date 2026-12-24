// Merkezi Supabase katmanı — tüm servisler buradan import eder
export { supabase } from './client'
export { questionRepository } from './SupabaseQuestionRepository'
export { studentRepository } from './SupabaseStudentRepository'

import { supabase as _supabase } from './client'
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const _sb = _supabase as any

export async function getSetting<T>(key: string, defaultValue: T): Promise<T> {
  const { data } = await _sb.from('app_settings').select('value').eq('key', key).maybeSingle()
  return data ? (data.value as T) : defaultValue
}

export async function setSetting(key: string, value: unknown): Promise<void> {
  const { error } = await _sb.from('app_settings').upsert({ key, value, updated_at: new Date().toISOString() })
  if (error) throw new Error('Ayar kaydedilemedi')
}
