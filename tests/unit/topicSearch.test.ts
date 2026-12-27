import { describe, expect, it } from 'vitest'
import { buildTopicHits } from '@engines/curriculum/topicSearch'

const units = [{ id: '8-fen-u5', name: 'Basit Elektrik Devreleri', order: 5 }, { id: '8-fen-u8', name: 'Basit Makineler', order: 8 }]
const topics = [
  { id: '8-fen-u8-t1', unit_id: '8-fen-u8', name: 'Basit Makineler', order: 1 },
  { id: '8-fen-u5-t1', unit_id: '8-fen-u5', name: 'Elektrik Akımı ve Gerilim', order: 1 },
]
const find = (hits: ReturnType<typeof buildTopicHits>, q: string) => hits.filter((h) => h.outcomeMatch.includes(q) || h.topicName.includes(q)).map((h) => h.topicId)

describe('konu araması', () => {
  it('8. sınıfta resmî ad ve kazanım kodu doğru konuyu buldurur', () => {
    const hits = buildTopicHits(8, topics, units)
    expect(hits.map((h) => h.topicId)).toEqual(['8-fen-u5-t1', '8-fen-u8-t1'])
    expect([find(hits, 'Makaralar'), find(hits, 'F.8.5.1.1')]).toEqual([['8-fen-u8-t1'], ['8-fen-u8-t1']])
  })
  it('liste alınamazsa da yanlış konuya götürmez', () => {
    const hits = buildTopicHits(8, [], [])
    expect(find(hits, 'Makaralar')).toEqual(['8-fen-u8-t1'])
    expect(new Set(hits.map((h) => h.topicId)).size).toBe(hits.length)
    expect(buildTopicHits(7, [], []).some((h) => h.topicId === '7-fen-u7-t1' && h.topicName === 'Sindirim Sistemi')).toBe(true)
  })
})
