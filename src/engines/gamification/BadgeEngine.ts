import { supabase as _supabase } from '@storage/supabase/client'
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const sb = _supabase as any
import type { Badge, StudentStats, StreakData, SubjectCode } from '@core/types'

const SUBJECT_MASTERY_THRESHOLD = 70

const ALL_BADGES: Badge[] = [
  {
    id: 'first-question',
    name: 'İlk Adım',
    description: 'İlk soruyu çözdün',
    icon: '🎯',
    category: 'milestone',
    rarity: 'common',
    isSecret: false,
    criteria: { type: 'questions_solved', value: 1 },
    xpReward: 10,
  },
  {
    id: 'questions-50',
    name: 'Çalışkan',
    description: '50 soru çözdün',
    icon: '📚',
    category: 'milestone',
    rarity: 'common',
    isSecret: false,
    criteria: { type: 'questions_solved', value: 50 },
    xpReward: 25,
  },
  {
    id: 'questions-500',
    name: 'Azimli',
    description: '500 soru çözdün',
    icon: '💪',
    category: 'milestone',
    rarity: 'rare',
    isSecret: false,
    criteria: { type: 'questions_solved', value: 500 },
    xpReward: 100,
  },
  {
    id: 'questions-1000',
    name: 'Soru Makinesi',
    description: '1000 soru çözdün',
    icon: '🤖',
    category: 'milestone',
    rarity: 'epic',
    isSecret: false,
    criteria: { type: 'questions_solved', value: 1000 },
    xpReward: 250,
  },
  {
    id: 'streak-3',
    name: 'Üç Gün',
    description: '3 günlük seri',
    icon: '🔥',
    category: 'streak',
    rarity: 'common',
    isSecret: false,
    criteria: { type: 'streak_days', value: 3 },
    xpReward: 15,
  },
  {
    id: 'streak-7',
    name: 'Haftalık Seri',
    description: '7 günlük seri',
    icon: '🌟',
    category: 'streak',
    rarity: 'rare',
    isSecret: false,
    criteria: { type: 'streak_days', value: 7 },
    xpReward: 50,
  },
  {
    id: 'streak-30',
    name: 'Bir Aylık Seri',
    description: '30 günlük seri',
    icon: '👑',
    category: 'streak',
    rarity: 'legendary',
    isSecret: false,
    criteria: { type: 'streak_days', value: 30 },
    xpReward: 300,
  },
  {
    id: 'accuracy-90',
    name: 'Keskin Nişancı',
    description: '%90+ doğruluk oranı (en az 50 soru)',
    icon: '🎖️',
    category: 'performance',
    rarity: 'rare',
    isSecret: false,
    criteria: { type: 'accuracy', value: 90 },
    xpReward: 75,
  },
  {
    id: 'level-5',
    name: 'Seviye 5',
    description: 'Seviye 5\'e ulaştın',
    icon: '⭐',
    category: 'level',
    rarity: 'rare',
    isSecret: false,
    criteria: { type: 'level', value: 5 },
    xpReward: 50,
  },
  {
    id: 'level-10',
    name: 'Seviye 10',
    description: 'Seviye 10\'a ulaştın',
    icon: '🌠',
    category: 'level',
    rarity: 'epic',
    isSecret: false,
    criteria: { type: 'level', value: 10 },
    xpReward: 150,
  },
  // ── Bölüm tamamlama rozetleri ────────────────────────────────────────────
  {
    id: 'subject-complete-matematik',
    name: 'Matematik Ustası',
    description: 'Matematik\'teki tüm konuları %70+ ustalıkla tamamladın',
    icon: '📐',
    category: 'subject',
    rarity: 'epic',
    isSecret: false,
    criteria: { type: 'subject_complete', subject: 'matematik', threshold: SUBJECT_MASTERY_THRESHOLD },
    xpReward: 200,
  },
  {
    id: 'subject-complete-turkce',
    name: 'Dil Ustası',
    description: 'Türkçe\'deki tüm konuları %70+ ustalıkla tamamladın',
    icon: '📖',
    category: 'subject',
    rarity: 'epic',
    isSecret: false,
    criteria: { type: 'subject_complete', subject: 'turkce', threshold: SUBJECT_MASTERY_THRESHOLD },
    xpReward: 200,
  },
  {
    id: 'subject-complete-fen',
    name: 'Fen Bilimleri Ustası',
    description: 'Fen Bilimleri\'ndeki tüm konuları %70+ ustalıkla tamamladın',
    icon: '🔬',
    category: 'subject',
    rarity: 'epic',
    isSecret: false,
    criteria: { type: 'subject_complete', subject: 'fen', threshold: SUBJECT_MASTERY_THRESHOLD },
    xpReward: 200,
  },
  {
    id: 'subject-complete-tarih',
    name: 'Tarih Ustası',
    description: 'İnkılap Tarihi\'ndeki tüm konuları %70+ ustalıkla tamamladın',
    icon: '🏛️',
    category: 'subject',
    rarity: 'epic',
    isSecret: false,
    criteria: { type: 'subject_complete', subject: 'tarih', threshold: SUBJECT_MASTERY_THRESHOLD },
    xpReward: 200,
  },
  {
    id: 'subject-complete-ingilizce',
    name: 'İngilizce Ustası',
    description: 'İngilizce\'deki tüm konuları %70+ ustalıkla tamamladın',
    icon: '🌍',
    category: 'subject',
    rarity: 'epic',
    isSecret: false,
    criteria: { type: 'subject_complete', subject: 'ingilizce', threshold: SUBJECT_MASTERY_THRESHOLD },
    xpReward: 200,
  },
  {
    id: 'all-subjects-complete',
    name: 'LGS Şampiyonu',
    description: 'Tüm LGS derslerini %70+ ustalıkla tamamladın!',
    icon: '🏆',
    category: 'subject',
    rarity: 'legendary',
    isSecret: false,
    criteria: { type: 'all_subjects_complete', threshold: SUBJECT_MASTERY_THRESHOLD },
    xpReward: 1000,
  },
  {
    id: 'patron-avcisi',
    name: 'Patron Avcısı',
    description: 'İlk Boss Savaşını kazandın!',
    icon: '⚔️',
    category: 'special',
    rarity: 'epic',
    isSecret: false,
    criteria: { type: 'boss_victory', value: 1 },
    xpReward: 150,
  },
  {
    id: 'sans-sorusu',
    name: 'Şanslı Öğrenci',
    description: 'Sürpriz soruyu doğru yanıtladın!',
    icon: '🎲',
    category: 'special',
    rarity: 'rare',
    isSecret: false,
    criteria: { type: 'surprise_correct', value: 1 },
    xpReward: 50,
  },
  {
    id: 'bilim-kasifi',
    name: 'Bilim Kaşifi',
    description: 'Gizli Bilim Yolunda sayfasını keşfedip bir bilim insanının hikâyesini okudun!',
    icon: '🔭',
    category: 'special',
    rarity: 'epic',
    isSecret: true,
    criteria: { type: 'secret_science_discovery', value: 1 },
    xpReward: 100,
  },
]

export { ALL_BADGES }

export async function checkAndAwardBadges(
  studentId: string,
  stats: StudentStats,
  streak: StreakData | null
): Promise<Badge[]> {
  const { data: earned } = await sb
    .from('student_achievements').select('achievement_id').eq('student_id', studentId)
  const earnedIds = new Set<string>(
    (earned ?? []).map((r: Record<string, string>) => r.achievement_id)
  )

  const newBadges: Badge[] = []

  for (const badge of ALL_BADGES) {
    if (earnedIds.has(badge.id)) continue

    let earned = false
    const { type, value } = badge.criteria

    if (type === 'questions_solved' && value != null && stats.totalQuestions >= value) earned = true
    if (type === 'streak_days' && value != null && (streak?.currentStreak ?? 0) >= value) earned = true
    if (type === 'accuracy' && value != null && stats.totalQuestions >= 50 && stats.accuracy >= value) earned = true
    if (type === 'level' && value != null && stats.currentLevel >= value) earned = true

    // subject_complete and all_subjects_complete are checked separately
    if (type === 'subject_complete' || type === 'all_subjects_complete') continue

    if (earned) {
      await sb.from('student_achievements').upsert({
        student_id: studentId,
        achievement_id: badge.id,
      })
      newBadges.push(badge)
    }
  }

  return newBadges
}

export async function awardSpecialBadge(studentId: string, badgeId: string): Promise<Badge | null> {
  const badge = ALL_BADGES.find((b) => b.id === badgeId)
  if (!badge) return null
  const { data: earned } = await sb
    .from('student_achievements').select('achievement_id').eq('student_id', studentId).eq('achievement_id', badgeId)
  if (earned && earned.length > 0) return null
  await sb.from('student_achievements').upsert({ student_id: studentId, achievement_id: badgeId })
  return badge
}

export async function checkSubjectCompletionBadges(
  studentId: string
): Promise<Badge[]> {
  const { data: earned } = await sb
    .from('student_achievements').select('achievement_id').eq('student_id', studentId)
  const earnedIds = new Set<string>(
    (earned ?? []).map((r: Record<string, string>) => r.achievement_id)
  )

  // Get all topic mastery rows for this student
  const { data: masteryRows } = await sb
    .from('topic_mastery')
    .select('topic_id, subject_code, score')
    .eq('student_id', studentId)

  type MasteryRow = { topic_id: string; subject_code: SubjectCode; score: number }
  const rows = (masteryRows ?? []) as MasteryRow[]

  // Get all topics per subject from DB
  const { data: topicRows } = await sb
    .from('topics')
    .select('id, unit_id')

  type TopicRow = { id: string; unit_id: string }
  const allTopics = (topicRows ?? []) as TopicRow[]

  // Build subject -> total topic count map using unit_id prefix (subjectId = unitId sans suffix)
  const subjectTopicCount: Record<string, number> = {}
  for (const t of allTopics) {
    const subjectId = t.unit_id.replace(/-u\d+$/, '')
    subjectTopicCount[subjectId] = (subjectTopicCount[subjectId] ?? 0) + 1
  }

  // Group mastery by subject
  const masteryBySubject: Record<string, MasteryRow[]> = {}
  for (const row of rows) {
    if (!masteryBySubject[row.subject_code]) masteryBySubject[row.subject_code] = []
    masteryBySubject[row.subject_code].push(row)
  }

  const subjectBadges = ALL_BADGES.filter(
    (b) => b.criteria.type === 'subject_complete' && b.criteria.subject
  )
  const allSubjectsBadge = ALL_BADGES.find((b) => b.criteria.type === 'all_subjects_complete')

  const newBadges: Badge[] = []
  const completedSubjects: SubjectCode[] = []

  for (const badge of subjectBadges) {
    if (earnedIds.has(badge.id)) {
      if (badge.criteria.subject) completedSubjects.push(badge.criteria.subject)
      continue
    }

    const subjectCode = badge.criteria.subject!
    const threshold = badge.criteria.threshold ?? SUBJECT_MASTERY_THRESHOLD
    const subjectMastery = masteryBySubject[subjectCode] ?? []

    // Find total topic count for this subject code
    const matchingSubjectId = Object.keys(subjectTopicCount).find((id) =>
      id.includes(subjectCode) || id.endsWith(`-${subjectCode}`)
    )
    const totalTopics = matchingSubjectId ? subjectTopicCount[matchingSubjectId] : 0

    if (totalTopics === 0) continue

    // All topics must have mastery above threshold
    const masteredCount = subjectMastery.filter((r) => r.score >= threshold).length
    if (masteredCount >= totalTopics) {
      await sb.from('student_achievements').upsert({
        student_id: studentId,
        achievement_id: badge.id,
      })
      newBadges.push(badge)
      completedSubjects.push(subjectCode)
    }
  }

  // Check all-subjects badge
  if (allSubjectsBadge && !earnedIds.has(allSubjectsBadge.id)) {
    const lgsSubjects: SubjectCode[] = ['matematik', 'turkce', 'fen', 'tarih', 'ingilizce']
    const allDone = lgsSubjects.every((s) => completedSubjects.includes(s))
    if (allDone) {
      await sb.from('student_achievements').upsert({
        student_id: studentId,
        achievement_id: allSubjectsBadge.id,
      })
      newBadges.push(allSubjectsBadge)
    }
  }

  return newBadges
}
