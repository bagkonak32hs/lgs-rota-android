import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const native = vi.hoisted(() => ({ on: true }))
const writeFile = vi.hoisted(() => vi.fn(async (o: { path: string; data: string }) => ({ uri: `file:///cache/${o.path}` })))
const share = vi.hoisted(() => vi.fn(async (_o: { url?: string }) => ({})))
vi.mock('@capacitor/core', async (original) => ({
  ...(await original<typeof import('@capacitor/core')>()),
  Capacitor: { isNativePlatform: () => native.on, getPlatform: () => (native.on ? 'android' : 'web') },
}))
vi.mock('@capacitor/filesystem', () => ({ Filesystem: { writeFile }, Directory: { Cache: 'CACHE' }, Encoding: { UTF8: 'utf8' } }))
vi.mock('@capacitor/share', () => ({ Share: { share } }))

import { downloadFile, publicUrl } from '@platform/index'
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

  describe('mesaj eki indirme', () => {
    const bytes = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x00, 0xff, 0x80])
    const fetchMock = vi.fn(async () => ({ ok: true, blob: async () => new Blob([bytes]) }) as Response)
    beforeEach(() => { fetchMock.mockClear(); vi.stubGlobal('fetch', fetchMock) })
    afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks() })

    it('ikili dosya bozulmadan, Türkçe adıyla paylaşılır; vazgeçmek hata sayılmaz', async () => {
      share.mockRejectedValueOnce(new Error('Share canceled'))
      await downloadFile({ url: 'https://ornek.test/a', fileName: 'Karne Listesi ğü.pdf' })
      const file = writeFile.mock.calls[0]![0]
      expect(file).toEqual({ path: 'Karne Listesi ğü.pdf', data: btoa(String.fromCharCode(...bytes)), directory: 'CACHE' })
      expect(share.mock.calls[0]![0].url).toBe('file:///cache/Karne Listesi ğü.pdf')
    })

    it('yasak karakterler ve aşırı uzun ad düzeltilir, uzantı kalır', async () => {
      await downloadFile({ url: 'https://ornek.test/a', fileName: `8/A: ${'ş'.repeat(200)}.docx` })
      const { path } = writeFile.mock.calls[0]![0]
      expect(path).toMatch(/^8-A- ş+\.docx$/)
      expect(new TextEncoder().encode(path).length).toBeLessThan(255)
    })

    it('dosya inmezse Türkçe hata verir, paylaşım açılmaz', async () => {
      fetchMock.mockResolvedValueOnce({ ok: false, status: 404 } as Response)
      await expect(downloadFile({ url: 'https://ornek.test/a', fileName: 'a.pdf' })).rejects.toThrow('Dosya indirilemedi')
      expect(share).not.toHaveBeenCalled()
    })

    it("web'de eskisi gibi bağlantıyla iner", async () => {
      native.on = false
      const clicked: string[] = []
      vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) { clicked.push(this.href, this.download) })
      await downloadFile({ url: 'https://ornek.test/a', fileName: 'ğ.pdf' })
      expect(clicked).toEqual(['https://ornek.test/a', 'ğ.pdf'])
      expect(fetchMock).not.toHaveBeenCalled()
    })
  })
})
