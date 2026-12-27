import { percent, num, formatDate } from './schoolUtils'

/** Veritabanının ürettiği ölçümler (school_study_facts). Aksi yazılmadıkça son 30 gün. */
export interface StudyFacts {
  last_study_at: string | null
  answered: number
  correct: number
  answered_14: number
  correct_14: number
  answered_prev14: number
  correct_prev14: number
  days_14: number
  days_prev14: number
  fast: number
  fast_correct: number
  normal: number
  normal_correct: number
  slow: number
  slow_correct: number
  hinted: number
  first_half: number
  first_half_correct: number
  last_half: number
  last_half_correct: number
  /** Son 60 gün, en az 5 cevap verilen konular */
  topics: Array<{ topic_id: string; topic_name: string; unit_id: string; topic_order: number; subject_code: string; answered: number; correct: number }>
  repeat_mistakes: number
  /** En yeni başta, en çok 4 */
  exams: Array<{ net: number; correct: number; wrong: number; empty: number; total: number; created_at: string }>
  homework: { due: number; missed: number }
}

export type FindingKind =
  | 'inactive' | 'homework' | 'decline' | 'exam_drop' | 'fast' | 'fatigue' | 'slow' | 'topic' | 'exam_empty' | 'hints' | 'repeat' | 'improving' | 'regular'

export interface Finding {
  kind: FindingKind
  level: 'high' | 'mid' | 'good'
  title: string
  /** Olası sebep; kesin hüküm değildir */
  cause: string
  /** Yorumun dayandığı ölçüm */
  evidence: string
  advice: string
  /** Kişisel görev verilebilecek konu */
  topic?: { id: string; name: string }
}

/** Bu sayının altında cevapla hız, eğilim gibi yorumlar yapılmaz. */
export const MIN_ANSWERS = 20
const GAP = 15
const DAY = 86_400_000

const rate = (correct: number, total: number) => (total > 0 ? Math.round((100 * correct) / total) : 0)

export const FINDING_LABEL: Record<FindingKind, string> = {
  inactive: 'Çalışmaya ara verenler', homework: 'Ödevini aksatanlar', decline: 'Başarısı düşenler', exam_drop: 'Deneme sonucu düşenler',
  fast: 'Çok hızlı cevaplayanlar', fatigue: 'Test sonunda düşenler', slow: 'Uzun sorularda zorlananlar', topic: 'Konu eksiği olanlar',
  exam_empty: 'Denemede çok boş bırakanlar', hints: 'İpucuna çok başvuranlar', repeat: 'Aynı yanlışı tekrarlayanlar',
  improving: 'Yükselenler', regular: 'Düzenli çalışanlar',
}

export const hasEnoughData = (f: StudyFacts) => f.answered >= MIN_ANSWERS

/** Ölçümlerden olası sebepleri çıkarır; önemli olan başta. */
export function findings(f: StudyFacts, now = new Date()): Finding[] {
  const out: Finding[] = []
  const idleDays = f.last_study_at ? Math.floor((now.getTime() - new Date(f.last_study_at).getTime()) / DAY) : null
  const isLessActive = f.days_prev14 >= 4 && f.days_14 <= f.days_prev14 / 2

  if (idleDays === null || idleDays >= 7) {
    out.push({
      kind: 'inactive', level: idleDays === null || idleDays >= 14 ? 'high' : 'mid',
      title: idleDays === null ? 'Henüz test çözülmemiş' : `${idleDays} gündür test çözülmüyor`,
      cause: 'Motivasyon, zaman ya da erişim sorunu olabilir; uygulama bunun nedenini bilemez.',
      evidence: idleDays === null ? 'Kayıtlı test yok.' : `Son test: ${formatDate(f.last_study_at)}. Önceki iki haftada ${f.days_prev14} gün çalışılmış.`,
      advice: 'Öğrenciyle kısa bir görüşme yapın; küçük ve yakın tarihli bir hedefle başlatın.',
    })
  }

  if (f.homework.missed >= 2) {
    out.push({
      kind: 'homework', level: f.homework.missed >= 3 && f.homework.missed > f.homework.due / 2 ? 'high' : 'mid',
      title: 'Ödevler aksıyor',
      cause: f.answered >= MIN_ANSWERS ? 'Bireysel çalışma sürüyor; ödevler unutuluyor ya da öncelik verilmiyor olabilir.' : 'Genel çalışma da az; sorun yalnızca ödevle ilgili olmayabilir.',
      evidence: `Süresi dolan ${f.homework.due} ödev ve testin ${f.homework.missed} tanesi yapılmamış.`,
      advice: 'Ödevin zorluğunu ve süresini öğrenciyle konuşun.',
    })
  }

  // Deneme biçimleri farklı uzunlukta olduğundan netler soru sayısına oranlanır
  const [last, ...older] = f.exams.map((e) => ({ ...e, pct: (100 * Number(e.net)) / e.total }))
  if (last && older.length > 0) {
    const before = older.reduce((s, e) => s + e.pct, 0) / older.length
    if (before - last.pct >= 10) {
      out.push({
        kind: 'exam_drop', level: 'high',
        title: 'Son deneme öncekilerden düşük',
        cause: isLessActive || (idleDays ?? 99) >= 7
          ? 'Düşüş, çalışmanın azaldığı döneme denk geliyor.'
          : last.empty / last.total >= 0.25 ? 'Boş bırakılan soru çok; süre yetmemiş ya da konular tamamlanmamış olabilir.'
            : 'Çalışma sürerken düşmüş; tek bir kötü sınav da olabilir, sonraki denemeyle birlikte değerlendirin.',
        evidence: `Net oranı ${percent(Math.round(before))} iken son denemede ${percent(Math.round(last.pct))} (${num(last.net)} net, ${last.empty} boş).`,
        advice: 'Yanlış ve boş soruları birlikte inceleyin.',
      })
    }
  }
  if (last && last.empty / last.total >= 0.25 && !out.some((x) => x.kind === 'exam_drop')) {
    out.push({
      kind: 'exam_empty', level: 'mid', title: 'Denemede çok soru boş kalıyor',
      cause: 'Süre yönetimi ya da henüz işlenmemiş konular neden olabilir.',
      evidence: `Son denemede ${last.total} sorunun ${last.empty} tanesi boş.`,
      advice: 'Süreli kısa testlerle başlayın; zor soruyu atlayıp geri dönmeyi çalışın.',
    })
  }

  if (hasEnoughData(f)) {
    const fast = rate(f.fast_correct, f.fast), normal = rate(f.normal_correct, f.normal), slow = rate(f.slow_correct, f.slow)
    if (f.fast >= 10 && f.normal >= 10 && f.fast / f.answered >= 0.2 && normal - fast >= GAP) {
      out.push({
        kind: 'fast', level: f.fast / f.answered >= 0.4 ? 'high' : 'mid', title: 'Cevaplar çok hızlı veriliyor',
        cause: 'Soru okunmadan işaretleniyor ya da tahmin ediliyor olabilir. Bilgi eksiğinden çok acelecilik düşündürüyor.',
        evidence: `${f.fast} soru 8 saniyeden kısa sürmüş, başarı ${percent(fast)}. Normal sürede çözülenlerde ${percent(normal)}.`,
        advice: 'Soru kökünün altını çizdirin; az soruyla yavaş çözüm deneyin.',
      })
    }
    const first = rate(f.first_half_correct, f.first_half), end = rate(f.last_half_correct, f.last_half)
    if (f.first_half >= 20 && f.last_half >= 20 && first - end >= GAP) {
      out.push({
        kind: 'fatigue', level: 'mid', title: 'Testin sonuna doğru başarı düşüyor',
        cause: 'Dikkat dağılıyor ya da yoruluyor olabilir.',
        evidence: `Testlerin ilk yarısında başarı ${percent(first)}, ikinci yarısında ${percent(end)}.`,
        advice: 'Kısa ve aralıklı testler verin, süreyi yavaş yavaş uzatın.',
      })
    }
    if (f.slow >= 10 && f.normal >= 10 && normal - slow >= GAP) {
      out.push({
        kind: 'slow', level: 'mid', title: 'Uzun düşünülen sorularda zorlanıyor',
        cause: 'Çok adımlı sorularda yol bulmakta zorlanıyor ya da konu tam oturmamış olabilir.',
        evidence: `${f.slow} soru 90 saniyeden uzun sürmüş, başarı ${percent(slow)}. Normal sürede ${percent(normal)}.`,
        advice: 'Çözüm adımlarını yazdırarak birkaç soruyu birlikte çözün.',
      })
    }
    if (f.hinted / f.answered >= 0.3) {
      out.push({
        kind: 'hints', level: 'mid', title: 'İpucuna sık başvuruluyor',
        cause: 'Kendine güven eksikliği ya da konu tekrarı ihtiyacı olabilir.',
        evidence: `${f.answered} sorunun ${f.hinted} tanesinde ipucu açılmış.`,
        advice: 'Önce ipucusuz denemesini isteyin.',
      })
    }
    if (f.answered_14 >= MIN_ANSWERS && f.answered_prev14 >= MIN_ANSWERS) {
      const now14 = rate(f.correct_14, f.answered_14), prev14 = rate(f.correct_prev14, f.answered_prev14)
      const evidence = `Başarı önceki iki haftada ${percent(prev14)}, son iki haftada ${percent(now14)}.`
      if (prev14 - now14 >= 10) {
        out.push({
          kind: 'decline', level: prev14 - now14 >= 20 ? 'high' : 'mid', title: 'Başarı düşüyor',
          cause: isLessActive ? 'Düşüş, çalışılan gün sayısının azalmasıyla aynı döneme denk geliyor.' : 'Yeni ya da daha zor konulara geçilmiş olabilir.',
          evidence: `${evidence} Çalışılan gün: ${f.days_prev14} → ${f.days_14}.`,
          advice: 'Aşağıdaki zayıf konulardan başlayın.',
        })
      } else if (now14 - prev14 >= 10) {
        out.push({ kind: 'improving', level: 'good', title: 'Başarı yükseliyor', cause: 'Son dönemdeki çalışma karşılığını veriyor görünüyor.', evidence, advice: 'İlerlemeyi öğrenciye söyleyin.' })
      }
    }
  }

  out.push(...topicFindings(f))

  if (f.repeat_mistakes >= 5) {
    out.push({
      kind: 'repeat', level: 'mid', title: 'Aynı sorular tekrar yanlış yapılıyor',
      cause: 'Yanlışların çözümü incelenmeden geçiliyor olabilir.',
      evidence: `${f.repeat_mistakes} soru en az iki kez yanlış yapılmış ve hâlâ çözülmemiş.`,
      advice: 'Yanlış defterindeki soruları açıklamasıyla birlikte tekrar ettirin.',
    })
  }
  if (f.days_14 >= 8) {
    out.push({ kind: 'regular', level: 'good', title: 'Düzenli çalışıyor', cause: 'Çalışma alışkanlığı oturmuş görünüyor.', evidence: `Son iki haftanın ${f.days_14} gününde test çözülmüş.`, advice: 'Bu düzeni takdir edin.' })
  }

  const weight = { high: 0, mid: 1, good: 2 }
  return out.sort((a, b) => weight[a.level] - weight[b.level])
}

/** Zayıf konular; aynı ünitenin önceki konusu da zayıfsa önce ondan başlanması önerilir. */
function topicFindings(f: StudyFacts): Finding[] {
  const isWeak = (t: StudyFacts['topics'][number]) => rate(t.correct, t.answered) < 50
  const weak = f.topics.filter((t) => t.answered >= 8 && isWeak(t))
  const seen = new Set<string>()
  const out: Finding[] = []
  for (const t of weak) {
    const base = f.topics.filter((x) => x.unit_id === t.unit_id && x.topic_order < t.topic_order && isWeak(x)).sort((a, b) => a.topic_order - b.topic_order)[0]
    const start = base ?? t
    if (seen.has(start.topic_id) || seen.has(t.topic_id)) continue
    seen.add(start.topic_id).add(t.topic_id)
    const line = (x: typeof t) => `${x.topic_name}: ${x.answered} soruda ${percent(rate(x.correct, x.answered))}`
    out.push({
      kind: 'topic', level: 'mid', title: `Zayıf konu: ${t.topic_name}`,
      cause: base ? `Aynı ünitenin önceki konusu ${base.topic_name} de zayıf; eksik oradan başlıyor olabilir.` : 'Konu tam oturmamış görünüyor.',
      evidence: `${base ? `${line(base)}. ` : ''}${line(t)} başarı.`,
      advice: `Önce ${start.topic_name} konusundan kısa bir çalışma verin.`,
      topic: { id: start.topic_id, name: start.topic_name },
    })
    if (out.length === 3) break
  }
  return out
}

export type Attention = 'high' | 'mid' | 'ok' | 'nodata' | 'closed'
export const ATTENTION_LABEL: Record<Attention, string> = {
  high: 'Öncelikli', mid: 'Takip edilmeli', ok: 'Yolunda', nodata: 'Az veri', closed: 'Paylaşım kapalı',
}

export function attention(facts: StudyFacts | null | undefined, list: Finding[]): Attention {
  if (!facts) return 'closed'
  if (list.some((x) => x.level === 'high')) return 'high'
  if (list.some((x) => x.level === 'mid')) return 'mid'
  return hasEnoughData(facts) ? 'ok' : 'nodata'
}

export interface AnalysedStudent { record_id: string; full_name: string; facts: StudyFacts | null; list: Finding[]; attention: Attention }

const ORDER: Attention[] = ['high', 'mid', 'nodata', 'ok', 'closed']

export function analyse(rows: Array<{ record_id: string; full_name: string; facts?: StudyFacts | null }>, now = new Date()): AnalysedStudent[] {
  return rows.map((r) => {
    const facts = r.facts ?? null
    const list = facts ? findings(facts, now) : []
    return { record_id: r.record_id, full_name: r.full_name, facts, list, attention: attention(facts, list) }
  }).sort((a, b) => ORDER.indexOf(a.attention) - ORDER.indexOf(b.attention) || a.full_name.localeCompare(b.full_name, 'tr'))
}

/** Sınıfta en az iki öğrencide görülen ortak durumlar. */
export function commonFindings(students: AnalysedStudent[]): Array<{ kind: FindingKind; label: string; count: number }> {
  const counts = new Map<FindingKind, number>()
  for (const s of students) {
    for (const kind of new Set(s.list.filter((x) => x.level !== 'good').map((x) => x.kind))) counts.set(kind, (counts.get(kind) ?? 0) + 1)
  }
  return [...counts].filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1]).map(([kind, count]) => ({ kind, label: FINDING_LABEL[kind], count }))
}

/** Görev işe yaradı mı: önce ve sonra yeterli cevap yoksa karar verilmez. */
export function taskEffect(t: { answered: number; correct: number; before_answered: number; before_correct: number }): string {
  if (t.answered < 5) return 'Henüz yeterli cevap yok'
  const after = rate(t.correct, t.answered)
  if (t.before_answered < 5) return `Görev sonrası başarı ${percent(after)}`
  const before = rate(t.before_correct, t.before_answered)
  const change = after - before
  return `${percent(before)} → ${percent(after)}: ${change >= 10 ? 'işe yaradı görünüyor' : change <= -10 ? 'geriledi, farklı bir yol deneyin' : 'belirgin değişim yok'}`
}
