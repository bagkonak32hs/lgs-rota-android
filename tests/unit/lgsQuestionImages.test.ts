import { existsSync, readdirSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { LGS_ARCHIVE_2018_2021 } from '@data/lgsArchive2018_2021'
import sizes from '@data/lgsQuestionImages.json'
import { LGS_REAL_QUESTIONS } from '@data/lgsRealQuestions'
import schoolPages from '@features/school/lgsPages.json'
import { getPageCrop, getQuestionCrop, shownOptions } from '@utils/lgsPageMap'

const SUBJECTS: Record<string, string> = { tur: 'turkce', tar: 'tarih', din: 'din', ing: 'ingilizce', mat: 'matematik', fen: 'fen' }

describe('çıkmış soru görselleri', () => {
  it('bankadaki her çıkmış sorunun kendi görseli var', () => {
    const ids = [...LGS_REAL_QUESTIONS, ...LGS_ARCHIVE_2018_2021].map((q) => q.id).filter((id) => /^lgs\d{4}-/.test(id))
    expect(ids.length).toBeGreaterThan(400)
    const missing = ids.filter((id) => { const c = getQuestionCrop(id); return !c || !existsSync(`public${c.url}`) })
    expect(missing).toEqual([])
  })

  it('dosyalar ile ölçü tablosu birebir aynı', () => {
    expect(readdirSync('public/lgs-questions').map((f) => f.replace('.webp', '')).sort()).toEqual(Object.keys(sizes).sort())
  })

  it('soru numarası ve bölüm doğru dosyaya gider, başka sorular görsel almaz', () => {
    expect(getQuestionCrop('lgs2018-say-mat-q04')?.url).toBe('/lgs-questions/2018-sayisal-mat-q4.webp')
    expect(getQuestionCrop('lgs2024-soz-din-q09')?.url).toBe('/lgs-questions/2024-sozel-din-q9.webp')
    expect(getQuestionCrop('q-mat-001')).toBeNull()
    expect(getQuestionCrop('lgs2017-say-mat-q01')).toBeNull()
  })

  it('okul canlı sınavındaki her soru da kendi görselini bulur', () => {
    for (const [id, page] of Object.entries(schoolPages)) {
      const [, year, code, no] = id.match(/^lgs(\d{4})-(?:say|soz)-(\w+)-q(\d+)$/)!
      const crop = getPageCrop({ image_path: page, subject_code: SUBJECTS[code], body: `LGS ${year}, ${Number(no)}. soru` })
      expect(crop, id).toEqual(getQuestionCrop(id))
      expect(crop, id).not.toBeNull()
    }
    expect(getPageCrop({ image_path: 'okul/abc.png', subject_code: 'fen', body: '3. soru' })).toBeNull()
  })

  it('yazısı karışık soruda şık metni yerine harf gösterilir, düzgün soruda metin kalır', () => {
    const options = [{ id: 'A', label: 'A', text: 'yanlış metin' }]
    const crop = getQuestionCrop('lgs2018-say-mat-q04')!
    expect(shownOptions(options, { ...crop, textOk: false })).toEqual([{ id: 'A', label: 'A', text: 'A şıkkı' }])
    expect(shownOptions(options, { ...crop, textOk: true })).toBe(options)
    expect(shownOptions(options, null)).toBe(options)
  })
})
