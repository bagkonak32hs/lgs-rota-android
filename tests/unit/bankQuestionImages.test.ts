import { readFileSync, readdirSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import sizes from '@data/bankQuestionImages.json'
import { getBankFigure, getQuestionCrop } from '@utils/lgsPageMap'

describe('7. sınıf soru bankası çizimleri', () => {
  it('dosyalar ile ölçü tablosu birebir aynı ve hepsi webp', () => {
    const files = readdirSync('public/bank-questions')
    expect(files.map((f) => f.replace('.webp', '')).sort()).toEqual(Object.keys(sizes).sort())
    for (const f of files) expect(readFileSync(`public/bank-questions/${f}`).subarray(8, 12).toString(), f).toBe('WEBP')
  })

  it('çizimi olan soru kendi dosyasını, olmayan hiçbir şey almaz', () => {
    const [id, [w, h]] = Object.entries(sizes)[0]
    expect(getQuestionCrop(id)).toEqual({ url: `/bank-questions/${id}.webp`, width: w / 2, height: h / 2, textOk: true })
    expect(getBankFigure('b7-000-mat')).toBeNull()
    expect(getBankFigure('lgs2018-say-mat-q04')).toBeNull()
    expect(getQuestionCrop('q-mat-7-001')).toBeNull()
  })
})
