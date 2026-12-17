import { describe, it, expect, beforeEach } from 'vitest'
import { StudentService } from '@engines/student/StudentService'
import { db } from '@storage/indexeddb/db'

const service = new StudentService()

beforeEach(async () => {
  // Temiz slate: test profillerini temizle
  const profiles = await db.studentProfiles.toArray()
  const testIds = profiles
    .filter((p) => p.name.startsWith('Test') || p.name.startsWith('Silinecek'))
    .map((p) => p.id)
  for (const id of testIds) {
    await db.studentProfiles.delete(id)
    await db.studentStats.delete(id)
    await db.streakData.where('studentId').equals(id).delete()
    await db.dailyTasks.where('studentId').equals(id).delete()
  }
})

describe('StudentService.createStudent', () => {
  it('yeni profil oluşturur', async () => {
    const profile = await service.createStudent('Test Ahmet', 8)
    expect(profile.name).toBe('Test Ahmet')
    expect(profile.grade).toBe(8)
    expect(profile.id).toBeTruthy()
  })

  it('oluşturulan profil DB\'de bulunur', async () => {
    const profile = await service.createStudent('Test Fatma', 7)
    const saved = await db.studentProfiles.get(profile.id)
    expect(saved?.name).toBe('Test Fatma')
    expect(saved?.grade).toBe(7)
  })

  it('profil ile birlikte varsayılan stats oluşturur', async () => {
    const profile = await service.createStudent('Test Can', 8)
    const stats = await db.studentStats.get(profile.id)
    expect(stats).toBeDefined()
    expect(stats?.totalQuestions).toBe(0)
    expect(stats?.currentLevel).toBe(1)
  })

  it('7. sınıf için goal = school olur', async () => {
    const profile = await service.createStudent('Test Ali', 7)
    expect(profile.goal).toBe('school')
  })

  it('8. sınıf için goal = lgs olur', async () => {
    const profile = await service.createStudent('Test Zeynep', 8)
    expect(profile.goal).toBe('lgs')
  })
})

describe('StudentService.getAllProfiles', () => {
  it('boş DB için boş dizi döner', async () => {
    await db.studentProfiles.clear()
    const profiles = await service.getAllProfiles()
    expect(profiles).toHaveLength(0)
  })

  it('oluşturulan profiller listede görünür', async () => {
    await db.studentProfiles.clear()
    await service.createStudent('Test A', 8)
    await service.createStudent('Test B', 7)
    const profiles = await service.getAllProfiles()
    expect(profiles).toHaveLength(2)
    const names = profiles.map((p) => p.name)
    expect(names).toContain('Test A')
    expect(names).toContain('Test B')
  })
})

describe('StudentService.getProfile', () => {
  it('var olan profili döner', async () => {
    const created = await service.createStudent('Test Get', 8)
    const found = await service.getProfile(created.id)
    expect(found?.name).toBe('Test Get')
  })

  it('olmayan ID için undefined döner', async () => {
    const found = await service.getProfile('nonexistent-id-xyz')
    expect(found).toBeUndefined()
  })
})

describe('StudentService.updateProfile', () => {
  it('isim güncellemesi çalışır', async () => {
    const profile = await service.createStudent('Test Eski İsim', 8)
    await service.updateProfile(profile.id, { name: 'Test Yeni İsim' })
    const updated = await service.getProfile(profile.id)
    expect(updated?.name).toBe('Test Yeni İsim')
  })

  it('kısmi güncelleme diğer alanları korur', async () => {
    const profile = await service.createStudent('Test Kısmi', 8)
    await service.updateProfile(profile.id, { name: 'Test Değişti' })
    const updated = await service.getProfile(profile.id)
    expect(updated?.grade).toBe(8) // grade değişmemiş olmalı
    expect(updated?.goal).toBe('lgs')
  })
})

describe('StudentService.deleteStudent', () => {
  it('profili DB\'den siler', async () => {
    const profile = await service.createStudent('Silinecek Test', 8)
    await service.deleteStudent(profile.id)
    const found = await service.getProfile(profile.id)
    expect(found).toBeUndefined()
  })

  it('profil silindikten sonra listede görünmez', async () => {
    await db.studentProfiles.clear()
    const p1 = await service.createStudent('Test Kalacak', 8)
    const p2 = await service.createStudent('Silinecek B', 7)
    await service.deleteStudent(p2.id)
    const profiles = await service.getAllProfiles()
    expect(profiles.some((p) => p.id === p1.id)).toBe(true)
    expect(profiles.some((p) => p.id === p2.id)).toBe(false)
  })
})
