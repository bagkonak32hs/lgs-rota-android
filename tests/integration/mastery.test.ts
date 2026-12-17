import { describe, it, expect, beforeEach } from 'vitest'
import { updateTopicMastery, recordMistake } from '@engines/question/MasteryService'
import { db } from '@storage/indexeddb/db'
const STUDENT_ID = 'mastery-test-student'
const TOPIC_ID = 'test-topic-1'
const SUBJECT = 'matematik' as const

beforeEach(async () => {
  await db.topicMastery.where('studentId').equals(STUDENT_ID).delete()
  await db.mistakeRecords.where('studentId').equals(STUDENT_ID).delete()
})

describe('updateTopicMastery — yeni kayıt', () => {
  it('doğru cevapta başlangıç skoru 15 olur', async () => {
    const mastery = await updateTopicMastery(STUDENT_ID, TOPIC_ID, SUBJECT, true)
    expect(mastery.score).toBe(15)
    expect(mastery.totalAttempts).toBe(1)
    expect(mastery.correctAttempts).toBe(1)
  })

  it('yanlış cevapta başlangıç skoru 0 olur', async () => {
    const mastery = await updateTopicMastery(STUDENT_ID, TOPIC_ID, SUBJECT, false)
    expect(mastery.score).toBe(0)
    expect(mastery.totalAttempts).toBe(1)
    expect(mastery.correctAttempts).toBe(0)
  })

  it('ilk kayıtta seviye beginner olur', async () => {
    const mastery = await updateTopicMastery(STUDENT_ID, TOPIC_ID, SUBJECT, true)
    expect(mastery.level).toBe('beginner')
  })

  it('nextReviewAt gelecekte olur', async () => {
    const before = Date.now()
    const mastery = await updateTopicMastery(STUDENT_ID, TOPIC_ID, SUBJECT, true)
    expect(mastery.nextReviewAt).toBeGreaterThan(before)
  })

  it('DB\'ye kaydedilir', async () => {
    await updateTopicMastery(STUDENT_ID, TOPIC_ID, SUBJECT, true)
    const saved = await db.topicMastery.filter(
      (m) => m.studentId === STUDENT_ID && m.topicId === TOPIC_ID
    ).first()
    expect(saved).toBeDefined()
    expect(saved?.subjectCode).toBe(SUBJECT)
  })
})

describe('updateTopicMastery — mevcut kayıt güncelleme', () => {
  it('art arda doğrular skoru artırır', async () => {
    const first = await updateTopicMastery(STUDENT_ID, TOPIC_ID, SUBJECT, true)
    const second = await updateTopicMastery(STUDENT_ID, TOPIC_ID, SUBJECT, true)
    expect(second.score).toBeGreaterThan(first.score)
    expect(second.totalAttempts).toBe(2)
    expect(second.correctAttempts).toBe(2)
  })

  it('yanlış cevap skoru düşürür', async () => {
    await updateTopicMastery(STUDENT_ID, TOPIC_ID, SUBJECT, true)
    await updateTopicMastery(STUDENT_ID, TOPIC_ID, SUBJECT, true)
    const before = await db.topicMastery
      .filter((m) => m.studentId === STUDENT_ID && m.topicId === TOPIC_ID)
      .first()
    await updateTopicMastery(STUDENT_ID, TOPIC_ID, SUBJECT, false)
    const after = await db.topicMastery
      .filter((m) => m.studentId === STUDENT_ID && m.topicId === TOPIC_ID)
      .first()
    expect(after!.score).toBeLessThan(before!.score)
  })

  it('skor 0-100 arasında kalır', async () => {
    // 20 art arda doğru
    for (let i = 0; i < 20; i++) {
      await updateTopicMastery(STUDENT_ID, TOPIC_ID, SUBJECT, true)
    }
    const mastery = await db.topicMastery
      .filter((m) => m.studentId === STUDENT_ID && m.topicId === TOPIC_ID)
      .first()
    expect(mastery!.score).toBeLessThanOrEqual(100)
    expect(mastery!.score).toBeGreaterThanOrEqual(0)
  })

  it('çok doğru sonrası seviye yükselir', async () => {
    for (let i = 0; i < 15; i++) {
      await updateTopicMastery(STUDENT_ID, TOPIC_ID, SUBJECT, true)
    }
    const mastery = await db.topicMastery
      .filter((m) => m.studentId === STUDENT_ID && m.topicId === TOPIC_ID)
      .first()
    expect(['developing', 'intermediate', 'good', 'master']).toContain(mastery!.level)
  })
})

describe('recordMistake', () => {
  const QUESTION_ID = 'test-question-1'

  it('yeni hata kaydı oluşturur', async () => {
    await recordMistake(STUDENT_ID, QUESTION_ID, TOPIC_ID, SUBJECT, 'careless')
    const record = await db.mistakeRecords
      .filter((m) => m.studentId === STUDENT_ID && m.questionId === QUESTION_ID)
      .first()
    expect(record).toBeDefined()
    expect(record?.type).toBe('careless')
    expect(record?.isSolved).toBe(false)
  })

  it('aynı soru için ikinci hata mevcut kaydı günceller', async () => {
    await recordMistake(STUDENT_ID, QUESTION_ID, TOPIC_ID, SUBJECT, 'careless')
    await recordMistake(STUDENT_ID, QUESTION_ID, TOPIC_ID, SUBJECT, 'knowledge_gap')

    const records = await db.mistakeRecords
      .filter((m) => m.studentId === STUDENT_ID && m.questionId === QUESTION_ID)
      .toArray()

    expect(records).toHaveLength(1)
    expect(records[0].type).toBe('knowledge_gap')
  })

  it('hata nextReviewAt gelecekte olur', async () => {
    const before = Date.now()
    await recordMistake(STUDENT_ID, QUESTION_ID, TOPIC_ID, SUBJECT, 'careless')
    const record = await db.mistakeRecords
      .filter((m) => m.studentId === STUDENT_ID && m.questionId === QUESTION_ID)
      .first()
    expect(record!.nextReviewAt).toBeGreaterThan(before)
  })
})
