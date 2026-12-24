import type { AssignmentSummary, ClassReportRow, StudentDetailData, WeakTopic } from './schoolApi'
import { isNativeAndroid, printOrShareHtml } from '@platform/index'
import { downloadCsv, formatDate, num, percent, subjectName } from './schoolUtils'

/** Excel ve PDF çıktılarının ortak biçimi: başlıklı tablolar. İlk satır sütun adlarıdır. */
export interface ReportTable { heading: string; rows: string[][] }
export interface Report { title: string; subtitle: string; note?: string | null; tables: ReportTable[] }

export function classReport(schoolName: string, className: string, date: string, data: {
  students: ClassReportRow[]; weak_topics: WeakTopic[]; assignments: AssignmentSummary[]; note?: string | null
}): Report {
  return {
    title: `${className} sınıf raporu`,
    subtitle: `${schoolName} · ${formatDate(date)}`,
    note: data.note,
    tables: [
      {
        heading: 'Öğrenciler',
        rows: [
          ['Ad soyad', 'Son giriş', 'Test (30 gün)', 'Deneme', 'Ort. net', 'Son net', 'Hakimiyet'],
          ...data.students.map((s) => s.joined
            ? [s.full_name, formatDate(s.last_active_at), num(s.quizzes_30d), num(s.exam_count), num(s.avg_net), num(s.last_net), percent(s.mastery_avg)]
            : [s.full_name, 'Katılmadı', '—', '—', '—', '—', '—']),
        ],
      },
      {
        heading: 'En zayıf konular',
        rows: [['Konu', 'Ders', 'Hakimiyet', 'Öğrenci'], ...data.weak_topics.map((t) => [t.topic_name, subjectName(t.subject_code), percent(t.avg_score), num(t.student_count)])],
      },
      {
        heading: 'Ödevler',
        rows: [['Ödev', 'Son tarih', 'Tamamlayan'], ...data.assignments.map((a) => [a.title, formatDate(a.due_at), `${a.done_count} / ${a.student_count}`])],
      },
    ],
  }
}

export function studentReport(schoolName: string, className: string, d: StudentDetailData): Report {
  return {
    title: d.full_name,
    subtitle: `${schoolName} · ${className} · ${formatDate(new Date().toISOString())}`,
    tables: [
      {
        heading: 'Genel durum',
        rows: [
          ['Çözülen soru', 'Doğru', 'Başarı', 'Test', 'Seri (gün)', 'Son giriş'],
          [num(d.totals.answered), num(d.totals.correct), successRate(d.totals.correct, d.totals.answered), num(d.totals.quizzes), num(d.streak), formatDate(d.last_active_at)],
        ],
      },
      { heading: 'Denemeler', rows: [['Deneme', 'Tarih', 'Doğru', 'Yanlış', 'Boş', 'Net'], ...d.exams.map((e) => [e.title, formatDate(e.created_at), num(e.correct), num(e.wrong), num(e.empty), num(e.net_score)])] },
      { heading: 'Konu hakimiyeti', rows: [['Konu', 'Ders', 'Hakimiyet', 'Doğru / Deneme'], ...d.topics.map((t) => [t.topic_name, subjectName(t.subject_code), percent(t.score), `${t.correct_attempts} / ${t.total_attempts}`])] },
      { heading: 'Ödevler', rows: [['Ödev', 'Son tarih', 'Durum'], ...d.assignments.map((a) => [a.title, formatDate(a.due_at), a.done_at ? `Tamamladı (${formatDate(a.done_at)})` : `${a.answered} / ${a.target} soru`])] },
    ],
  }
}

export function successRate(correct: number, answered: number): string {
  return answered > 0 ? percent(Math.round((100 * correct) / answered)) : '—'
}

export function downloadReport(report: Report): void {
  const rows = [[report.title], [report.subtitle], ...(report.note ? [[report.note]] : [])]
  for (const t of report.tables) rows.push([''], [t.heading], ...t.rows)
  downloadCsv(`${safeFileName(report.title)}.csv`, rows)
}

function safeFileName(title: string): string {
  return title.replace(/[\\/:*?"<>|]/g, '-')
}

/** Raporu temiz bir sayfada yazdırma penceresine gönderir; kullanıcı "PDF olarak kaydet"i seçebilir. */
export function printReport(report: Report): void {
  const frame = document.createElement('iframe')
  frame.style.cssText = 'position:fixed;width:0;height:0;border:0'
  document.body.appendChild(frame)
  const doc = frame.contentDocument!
  // Metinler textContent ile eklenir; isim ve notlar HTML olarak yorumlanmaz.
  const add = (parent: Node, tag: string, text = '') => {
    const el = doc.createElement(tag)
    el.textContent = text
    parent.appendChild(el)
    return el
  }
  add(doc.head, 'title', report.title)
  add(doc.head, 'style', `body{font:12px system-ui,sans-serif;color:#111;margin:24px}h1{font-size:20px;margin:0}h2{font-size:14px;margin:20px 0 6px}
p{margin:4px 0;white-space:pre-wrap}table{width:100%;border-collapse:collapse}th,td{text-align:left;padding:5px 6px;border-bottom:1px solid #ccc}tr{break-inside:avoid}h2{break-after:avoid}`)
  add(doc.body, 'h1', report.title)
  add(doc.body, 'p', report.subtitle)
  if (report.note) add(doc.body, 'p', report.note)
  for (const t of report.tables) {
    add(doc.body, 'h2', t.heading)
    if (t.rows.length < 2) { add(doc.body, 'p', 'Kayıt yok'); continue }
    const table = add(doc.body, 'table')
    t.rows.forEach((row, i) => {
      const tr = add(add(table, i === 0 ? 'thead' : 'tbody'), 'tr')
      row.forEach((c) => add(tr, i === 0 ? 'th' : 'td', c))
    })
  }
  if (isNativeAndroid()) {
    // WebView yazdırma penceresi açamaz; rapor dosya olarak paylaşılır
    add(doc.head, 'meta').setAttribute('charset', 'utf-8')
    const html = `<!doctype html>${doc.documentElement.outerHTML}`
    frame.remove()
    void printOrShareHtml({ title: report.title, html, fileName: `${safeFileName(report.title)}.html` })
    return
  }
  const win = frame.contentWindow!
  win.addEventListener('afterprint', () => setTimeout(() => frame.remove(), 0))
  win.focus()
  win.print()
}
