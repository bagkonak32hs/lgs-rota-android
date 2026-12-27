import { describe, expect, it } from 'vitest'
import { TOPIC_VIDEO_BY_TOPIC_ID, TOPIC_VIDEO_IDS, getTopicVideoId } from '@data/topicVideos'

describe('konu videoları', () => {
  it('konu kimliğine bağlı video, ada göre eşleşenden önce gelir', () => {
    expect(getTopicVideoId('Noktalama İşaretleri', '8-turkce-u5-t2')).toBe(TOPIC_VIDEO_BY_TOPIC_ID['8-turkce-u5-t2'])
    expect(getTopicVideoId('Noktalama İşaretleri', '7-turkce-u6-t3')).toBe(TOPIC_VIDEO_BY_TOPIC_ID['7-turkce-u6-t3'])
  })

  it('kimlik listesinde yoksa eski ada göre eşleşme aynen sürer', () => {
    expect(getTopicVideoId('OBEB ve OKEK', '8-matematik-u1-t2')).toBe(TOPIC_VIDEO_IDS['obeb ve okek'])
    expect(getTopicVideoId('OBEB ve OKEK')).toBe(TOPIC_VIDEO_IDS['obeb ve okek'])
    expect(getTopicVideoId('Olmayan Konu', 'yok')).toBeNull()
  })

  it('tüm kayıtlar geçerli konu kimliği ve YouTube kimliği biçimindedir', () => {
    for (const [topicId, videoId] of Object.entries(TOPIC_VIDEO_BY_TOPIC_ID)) {
      expect(topicId).toMatch(/^[78]-[a-z]+-u\d+-t\d+$/)
      expect(videoId).toMatch(/^[\w-]{11}$/)
    }
  })
})
