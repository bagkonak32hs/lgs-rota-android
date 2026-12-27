import { describe, expect, it } from 'vitest'
import { arrange, clock, livePhase } from '@features/school/live'
import lgsPages from '@features/school/lgsPages.json'
import type { LiveQuestion } from '@features/school/liveApi'

const q = (pos: number, subject_code: string, extra: Partial<LiveQuestion> = {}): LiveQuestion => ({
  pos, subject_code, body: `Soru ${pos}`, image_path: null, image_width: 100, image_position: 'bottom', table_data: null, options: ['a', 'b', 'c', 'd'], ...extra,
})

describe('livePhase', () => {
  const s = { starts_at: 1000, ends_at: 5000, submitted: false, over: false }
  it('sunucu zamanına göre evreyi bulur', () => {
    expect(livePhase({ ...s, starts_at: null, ends_at: null }, 9)).toBe('waiting')
    expect(livePhase(s, 999)).toBe('countdown')
    expect(livePhase(s, 1000)).toBe('running')
    expect(livePhase(s, 5000)).toBe('closed')
    expect(livePhase({ ...s, submitted: true }, 2000)).toBe('submitted')
    expect(livePhase({ ...s, submitted: true, over: true }, 2000)).toBe('over')
  })
  it('ek süre gelince yeniden açılır', () => expect(livePhase({ ...s, ends_at: 9000 }, 6000)).toBe('running'))
})

it('clock', () => {
  expect([clock(65_000), clock(3_665_000), clock(-5), clock(400)]).toEqual(['01:05', '1:01:05', '00:00', '00:01'])
})

it('doğrulanmış sayfa listesi tam LGS sınavına yeter ve kendi yılının kitapçığını gösterir', () => {
  const need = { mat: 20, fen: 20, tur: 20, tar: 10, din: 10, ing: 10 }
  for (const [code, n] of Object.entries(need)) expect(Object.keys(lgsPages).filter((id) => id.includes(`-${code}-`)).length).toBeGreaterThanOrEqual(n)
  for (const [id, page] of Object.entries(lgsPages)) {
    const [, year, part] = id.match(/^lgs(\d{4})-(say|soz)-\w{3}-q\d{2}$/)!
    expect(page).toMatch(new RegExp(`^/lgs-pages/${year}-${part === 'say' ? 'sayisal' : 'sozel'}-page-\\d+\\.jpg$`))
  }
})

describe('arrange', () => {
  const list = [...Array.from({ length: 10 }, (_, i) => q(i + 1, 'turkce')), ...Array.from({ length: 10 }, (_, i) => q(i + 11, 'fen'))]
  it('karıştırma kapalıysa sıra aynıdır', () => {
    expect(arrange(list, false, 'x').map((s) => [s.question.pos, s.order])).toEqual(list.map((x) => [x.pos, [0, 1, 2, 3]]))
  })
  it('aynı öğrencide sabit, farklı öğrencide farklıdır; soru ve şık kaybolmaz, dersler karışmaz', () => {
    const a = arrange(list, true, 'ogrenci-1')
    expect(arrange(list, true, 'ogrenci-1')).toEqual(a)
    expect(arrange(list, true, 'ogrenci-2')).not.toEqual(a)
    expect(a.map((s) => s.question.pos).sort((x, y) => x - y)).toEqual(list.map((x) => x.pos))
    expect(a.slice(0, 10).every((s) => s.question.subject_code === 'turkce')).toBe(true)
    expect(a.every((s) => [...s.order].sort().join() === '0,1,2,3')).toBe(true)
    expect(a.some((s) => s.order.join() !== '0,1,2,3')).toBe(true)
  })
  it('şık harfine dayanan soruda şıklar yerinde kalır', () => {
    expect(arrange([q(1, 'fen', { keep_order: true })], true, 'ogrenci-1')[0].order).toEqual([0, 1, 2, 3])
  })
})
