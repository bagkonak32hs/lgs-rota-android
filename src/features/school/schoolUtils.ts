import { saveTextFile } from '@platform/index'
import { SUBJECTS } from '@core/constants/subjects'
import type { SubjectCode } from '@core/types'

/** Yapıştırılan listeyi isimlere ayırır: her satır bir öğrenci, boş satırlar atlanır. */
export function parseStudentNames(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.replace(/^\s*\d+\s*[.)-]\s*/, '').replace(/\s+/g, ' ').trim())
    .filter(Boolean)
}

/** Excel uyumlu CSV; formül gibi başlayan hücreler metne çevrilir. */
export function toCsv(rows: string[][]): string {
  const cell = (v: string) => `"${(/^[=+\-@\t\r]/.test(v) ? `'${v}` : v).replace(/"/g, '""')}"`
  return '\uFEFF' + rows.map((r) => r.map(cell).join(';')).join('\r\n')
}

export function downloadCsv(filename: string, rows: string[][]): void {
  void saveTextFile({ fileName: filename, data: toCsv(rows), mimeType: 'text/csv;charset=utf-8;' })
}

export function formatDate(iso: string | null): string {
  return iso ? new Date(iso).toLocaleDateString('tr-TR') : '—'
}

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}

/** Boş değerler için tire, sayılar için Türkçe biçim. */
export function num(v: number | null | undefined): string {
  return v === null || v === undefined ? '—' : Number(v).toLocaleString('tr-TR')
}

export function percent(v: number | null | undefined): string {
  return v === null || v === undefined ? '—' : `%${num(v)}`
}

export function subjectName(code: string | null): string {
  return code ? SUBJECTS[code as SubjectCode]?.name ?? code : 'Karma'
}

/** Tarih kutusundaki günü, o günün sonuna kadar geçerli olacak şekilde (Türkiye saati) çevirir. */
export function endOfDayIso(date: string): string {
  return new Date(`${date}T23:59:59+03:00`).toISOString()
}

export function dateInputValue(iso: string): string {
  return new Date(iso).toLocaleDateString('en-CA', { timeZone: 'Europe/Istanbul' })
}

export function errorText(e: unknown): string {
  return e instanceof Error ? e.message : 'Beklenmeyen bir hata oluştu'
}
