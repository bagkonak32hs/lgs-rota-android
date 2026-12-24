import { beforeEach, describe, expect, it, vi } from 'vitest'

const db = vi.hoisted(() => ({
  settings: {} as Record<string, unknown>,
  granted: { found: false, license: null } as { found: boolean; license: unknown },
  enrollment: [] as unknown[],
  rpcError: null as unknown,
}))

vi.mock('@storage/supabase/client', () => ({
  supabase: {
    rpc: async (fn: string) => fn === 'my_license' ? { data: db.granted, error: null } : { data: db.enrollment, error: db.rpcError },
    from: (table: string) => ({
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({ data: table === 'students' ? { settings: db.settings } : null }),
        }),
      }),
    }),
  },
}))

import { FREE_FEATURES, FULL_FEATURES, PRO_FEATURES, licenseEngine } from '../../src/engines/license/LicenseEngine'
import { clearSchoolLicenseCache } from '../../src/engines/license/schoolLicense'
import { dateInputValue, endOfDayIso, parseStudentNames, toCsv } from '../../src/features/school/schoolUtils'
import { toSchoolError } from '../../src/features/school/schoolApi'

const DAY = 86_400_000
const school = (edition: string, is_licensed = true) => [{
  school_name: 'Okul', class_name: '8-A', edition, is_licensed, expires_at: new Date(Date.now() + 90 * DAY).toISOString(),
}]
const own = (edition: string, days: number) => ({
  found: true,
  license: { id: 'x', raw: 'LGS-X', activationId: 'x', activatedAt: Date.now(), edition, expiresAt: Date.now() + days * DAY },
})

describe('okul lisansı', () => {
  beforeEach(() => {
    clearSchoolLicenseCache()
    db.settings = {}
    db.granted = { found: false, license: null }
    db.enrollment = []
    db.rpcError = null
  })

  it('okulu ve lisansı olmayan öğrenci ücretsiz kalır', async () => {
    expect((await licenseEngine.getStatus('s')).features).toEqual(FREE_FEATURES)
  })

  it('okul paketi özellikleri açar', async () => {
    db.enrollment = school('pro')
    const status = await licenseEngine.getStatus('s')
    expect(status.valid).toBe(true)
    expect(status.features).toEqual(PRO_FEATURES)
  })

  it('okul lisansı bitince ücretsize döner', async () => {
    db.enrollment = school('premium', false)
    expect((await licenseEngine.getStatus('s')).valid).toBe(false)
  })

  it('bireysel premium, okul pro paketiyle daralmaz', async () => {
    db.granted = own('premium', 30)
    db.enrollment = school('pro')
    expect((await licenseEngine.getStatus('s')).features).toEqual(FULL_FEATURES)
  })

  it('okul premium, bireysel pro paketi genişletir', async () => {
    db.granted = own('pro', 30)
    db.enrollment = school('premium')
    expect((await licenseEngine.getStatus('s')).features).toEqual(FULL_FEATURES)
  })

  it('öğrencinin kendi ayarına yazdığı imzasız lisans geçmez', async () => {
    db.settings = { license: own('premium', 30).license }
    expect((await licenseEngine.getStatus('s')).features).toEqual(FREE_FEATURES)
  })

  it('yöneticinin kaldırdığı lisans geçersizdir', async () => {
    db.granted = { found: true, license: null }
    expect((await licenseEngine.getStatus('s')).valid).toBe(false)
  })

  it('okul sorgusu hata verirse bireysel lisans etkilenmez', async () => {
    db.granted = own('pro', 30)
    db.rpcError = { message: 'function not found' }
    expect((await licenseEngine.getStatus('s')).features).toEqual(PRO_FEATURES)
  })
})

describe('okul yardımcıları', () => {
  it('isim listesini temizler', () => {
    expect(parseStudentNames('1. Ayşe  Yılmaz\r\n\n 2) Mehmet Demir \n')).toEqual(['Ayşe Yılmaz', 'Mehmet Demir'])
  })

  it('CSV hücresini formül olarak çalıştırmaz', () => {
    expect(toCsv([['=1+1', 'a"b']])).toBe('\uFEFF"\'=1+1";"a""b"')
  })

  it('lisans bitiş günü gidiş dönüşte değişmez', () => {
    expect(dateInputValue(endOfDayIso('2027-06-30'))).toBe('2027-06-30')
  })

  it('veritabanı hatalarını Türkçeye çevirir', () => {
    expect(toSchoolError({ code: 'P0001', message: 'Öğrenci kotası yetersiz' }).message).toBe('Öğrenci kotası yetersiz')
    expect(toSchoolError({ code: '42501', message: 'permission denied for table x' }).message).toBe('Bu işlem için yetkiniz yok')
  })
})
