import { beforeEach, describe, expect, it, vi } from 'vitest'

const native = vi.hoisted(() => ({ on: true }))
const writeFile = vi.hoisted(() => vi.fn(async (o: { path: string; data: string }) => ({ uri: `file:///cache/${o.path}` })))
const share = vi.hoisted(() => vi.fn(async (_o: { url?: string }) => ({})))
vi.mock('@capacitor/core', async (original) => ({
  ...(await original<typeof import('@capacitor/core')>()),
  Capacitor: { isNativePlatform: () => native.on, getPlatform: () => (native.on ? 'android' : 'web') },
}))
vi.mock('@capacitor/filesystem', () => ({ Filesystem: { writeFile }, Directory: { Cache: 'CACHE' }, Encoding: { UTF8: 'utf8' } }))
vi.mock('@capacitor/share', () => ({ Share: { share } }))

import { publicUrl } from '@platform/index'
import { downloadCsv } from '@features/school/schoolUtils'
import { printReport } from '@features/school/report'

describe('okul modülünün Android uyarlamaları', () => {
  beforeEach(() => { native.on = true; writeFile.mockClear(); share.mockClear() })

  it('e-posta dönüş adresi uygulamada siteyi, web\'de açık adresi gösterir', () => {
    expect(publicUrl('/okul')).toBe('https://lgsrota.com.tr/okul')
    native.on = false
    expect(publicUrl('/okul')).toBe(`${window.location.origin}/okul`)
  })

  it('CSV dosyası paylaşım penceresiyle verilir; vazgeçmek hata sayılmaz', async () => {
    share.mockRejectedValueOnce(new Error('Share canceled'))
    downloadCsv('kodlar.csv', [['Ad'], ['Şule']])
    await vi.waitFor(() => expect(share).toHaveBeenCalled())
    expect(share.mock.calls[0]![0].url).toBe('file:///cache/kodlar.csv')
    expect(writeFile.mock.calls[0]![0].data).toContain('Şule')
  })

  it('rapor HTML dosyası olarak paylaşılır, isimler HTML olarak yorumlanmaz', async () => {
    printReport({ title: '8/A raporu', subtitle: 'Okul', tables: [{ heading: 'Öğrenciler', rows: [['Ad'], ['<b>Ali</b>']] }] })
    await vi.waitFor(() => expect(share).toHaveBeenCalled())
    const file = writeFile.mock.calls[0]![0]
    expect(file.path).toBe('8-A raporu.html')
    expect(file.data).toContain('charset="utf-8"')
    expect(file.data).toContain('&lt;b&gt;Ali&lt;/b&gt;')
    expect(document.querySelector('iframe')).toBeNull()
  })
})
