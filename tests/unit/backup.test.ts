import { describe, it, expect, beforeEach, vi } from 'vitest'
import { BackupService } from '@engines/backup/BackupService'
import { db } from '@storage/indexeddb/db'
import { createDefaultStudentProfile } from '@engines/gamification/levels'

const STUDENT_ID = 'backup-test-student'

beforeEach(async () => {
  await db.studentProfiles.where('id').equals(STUDENT_ID).delete()
  await db.quizAttempts.where('studentId').equals(STUDENT_ID).delete()
  await db.mistakeRecords.where('studentId').equals(STUDENT_ID).delete()
})

describe('BackupService.exportBackup', () => {
  it('var olmayan profil için hata fırlatır', async () => {
    const service = new BackupService()
    await expect(service.exportBackup('nonexistent-id')).rejects.toThrow('Profil bulunamadı')
  })

  it('geçerli profil için JSON string döner', async () => {
    const profile = createDefaultStudentProfile('Test', 8)
    profile.id = STUDENT_ID
    await db.studentProfiles.put(profile)

    const service = new BackupService()
    const json = await service.exportBackup(STUDENT_ID)

    expect(typeof json).toBe('string')
    const parsed = JSON.parse(json)
    expect(parsed.manifest.version).toBe('1.0')
    expect(parsed.manifest.studentId).toBe(STUDENT_ID)
    expect(parsed.manifest.studentName).toBe('Test')
  })

  it('profil verisini içerir', async () => {
    const profile = createDefaultStudentProfile('Ahmet', 7)
    profile.id = STUDENT_ID
    await db.studentProfiles.put(profile)

    const service = new BackupService()
    const json = await service.exportBackup(STUDENT_ID)
    const parsed = JSON.parse(json)

    expect(parsed.profiles).toHaveLength(1)
    expect(parsed.profiles[0].name).toBe('Ahmet')
    expect(parsed.profiles[0].grade).toBe(7)
  })
})

describe('BackupService.importBackup', () => {
  it('geçersiz JSON için hata fırlatır', async () => {
    const service = new BackupService()
    await expect(service.importBackup('bu geçerli json değil')).rejects.toThrow()
  })

  it('yanlış versiyon için hata fırlatır', async () => {
    const service = new BackupService()
    const badBundle = JSON.stringify({ manifest: { version: '2.0' } })
    await expect(service.importBackup(badBundle)).rejects.toThrow('Desteklenmeyen yedek formatı')
  })

  it('geçerli yedeği geri yükler', async () => {
    const profile = createDefaultStudentProfile('Geri Yükleme', 8)
    profile.id = STUDENT_ID
    await db.studentProfiles.put(profile)

    const service = new BackupService()
    const json = await service.exportBackup(STUDENT_ID)

    // Profili sil
    await db.studentProfiles.delete(STUDENT_ID)

    // Geri yükle
    const result = await service.importBackup(json)
    expect(result.studentId).toBe(STUDENT_ID)
    expect(result.studentName).toBe('Geri Yükleme')

    // DB'de var mı?
    const restored = await db.studentProfiles.get(STUDENT_ID)
    expect(restored?.name).toBe('Geri Yükleme')
  })
})

describe('BackupService.downloadFile', () => {
  it('tarayıcı download linkini tetikler', () => {
    const mockClick = vi.fn()
    const mockCreateObjectURL = vi.fn(() => 'blob:test')
    const mockRevokeObjectURL = vi.fn()

    vi.stubGlobal('URL', {
      createObjectURL: mockCreateObjectURL,
      revokeObjectURL: mockRevokeObjectURL,
    })

    const mockAnchor = { href: '', download: '', click: mockClick }
    vi.spyOn(document, 'createElement').mockReturnValueOnce(mockAnchor as unknown as HTMLElement)

    const service = new BackupService()
    service.downloadFile('{"test": 1}', 'yedek.json')

    expect(mockCreateObjectURL).toHaveBeenCalled()
    expect(mockClick).toHaveBeenCalled()
    expect(mockAnchor.download).toBe('yedek.json')
    expect(mockRevokeObjectURL).toHaveBeenCalledWith('blob:test')

    vi.restoreAllMocks()
  })
})
