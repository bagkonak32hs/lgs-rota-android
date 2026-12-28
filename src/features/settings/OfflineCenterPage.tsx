import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Wifi, WifiOff, Database, HardDrive, RefreshCw, CheckCircle2, Download } from 'lucide-react'
import { Card } from '@components/ui/Card'
import { supabase as _supabase } from '@storage/supabase/client'
import { db } from '@storage/indexeddb/db'
import { getOfflineQueue, flushOfflineQueue } from '@storage/offlineQueue'
import type { Question } from '@core/types'
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const sb = _supabase as any
import { cn } from '@utils/cn'

interface DBStats {
  questions: number
  subjects: number
  topics: number
  quizAttempts: number
  mistakeRecords: number
}

export default function OfflineCenterPage() {
  const [online, setOnline] = useState(navigator.onLine)
  const [stats, setStats] = useState<DBStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [storageInfo, setStorageInfo] = useState<{ used: number; total: number } | null>(null)
  const [localQuestions, setLocalQuestions] = useState<number>(0)
  const [pendingQueueCount, setPendingQueueCount] = useState<number>(() => getOfflineQueue().length)
  const [syncing, setSyncing] = useState(false)
  const [syncMessage, setSyncMessage] = useState<string | null>(null)

  useEffect(() => {
    const handleOnline = () => setOnline(true)
    const handleOffline = () => setOnline(false)
    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)
    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [])

  useEffect(() => {
    loadStats()
    loadStorageInfo()
    loadLocalCount()
  }, [])

  async function loadLocalCount() {
    try {
      const count = await db.questions.count()
      setLocalQuestions(count)
    } catch {
      // ignore IndexedDB errors
    }
  }

  async function syncOfflinePack() {
    if (!online || syncing) return
    setSyncing(true)
    setSyncMessage(null)
    try {
      const { data, error } = await sb
        .from('questions')
        .select('*')
        .eq('grade', 8)
        .limit(1000)
      if (error) throw error
      const rows = (data ?? []) as Record<string, unknown>[]
      const mapped: Question[] = rows.map((raw) => ({
        id: String(raw.id),
        topicId: String(raw.topic_id ?? ''),
        subjectCode: (raw.subject_code as Question['subjectCode']) ?? 'matematik',
        grade: 8,
        type: (raw.type as Question['type']) ?? 'multiple_choice',
        content: { text: String(raw.content_text ?? '') },
        options: (raw.options as Question['options']) ?? [],
        correctAnswer: (raw.correct_answer as string) ?? 'A',
        difficulty: (raw.difficulty as Question['difficulty']) ?? 'medium',
        skills: [],
        tags: [],
        points: 10,
        estimatedSeconds: 60,
        solution: raw.explanation
          ? { explanation: String(raw.explanation), whyCorrect: '', hints: [] }
          : undefined,
        metadata: {},
        reviewStatus: 'approved',
        version: 1,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      }))
      await db.questions.bulkPut(mapped)
      await loadLocalCount()
      await loadStorageInfo()
      setSyncMessage(`${mapped.length} adet 8. sınıf / LGS sorusu çevrimdışı önbelleğe kaydedildi.`)
    } catch {
      setSyncMessage('Çevrimdışı paket indirilirken bir sorun oluştu.')
    } finally {
      setSyncing(false)
    }
  }

  async function loadStats() {
    const [
      { count: questions },
      { count: subjects },
      { count: topics },
      { count: quizAttempts },
    ] = await Promise.all([
      sb.from('questions').select('*', { count: 'exact', head: true }),
      sb.from('subjects').select('*', { count: 'exact', head: true }),
      sb.from('topics').select('*', { count: 'exact', head: true }),
      sb.from('quiz_sessions').select('*', { count: 'exact', head: true }),
    ])
    setStats({
      questions: questions ?? 0,
      subjects: subjects ?? 0,
      topics: topics ?? 0,
      quizAttempts: quizAttempts ?? 0,
      mistakeRecords: 0, // TODO: mistake_records table not yet in Supabase
    })
    setLoading(false)
  }

  async function loadStorageInfo() {
    if ('storage' in navigator && 'estimate' in navigator.storage) {
      const estimate = await navigator.storage.estimate()
      setStorageInfo({
        used: estimate.usage ?? 0,
        total: estimate.quota ?? 0,
      })
    }
  }

  const formatBytes = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / 1024 / 1024).toFixed(1)} MB`
  }

  return (
    <div className="p-4 md:p-6 max-w-xl mx-auto">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-black text-(--text-primary)">Veri Merkezi</h1>
        <p className="text-(--text-muted) text-sm mt-1">Bulut veri ve bağlantı durumu</p>
      </motion.div>

      {/* Connection status */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} className="mt-5">
        <Card variant={online ? 'raised' : 'bordered'}>
          <div className="flex items-center gap-4">
            <div className={cn(
              'w-14 h-14 rounded-2xl flex items-center justify-center shrink-0',
              online ? 'bg-green-100' : 'bg-amber-100'
            )}>
              {online
                ? <Wifi size={24} className="text-green-600" />
                : <WifiOff size={24} className="text-amber-600" />
              }
            </div>
            <div>
              <p className="font-black text-(--text-primary)">
                {online ? 'Çevrimiçi' : 'Çevrimdışı'}
              </p>
              <p className="text-sm text-(--text-muted)">
                {online
                  ? 'Supabase bağlantısı aktif'
                  : 'İnternet bağlantısı yok'
                }
              </p>
            </div>
          </div>
        </Card>
      </motion.div>

      {/* DB stats */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="mt-5">
        <p className="text-xs font-bold text-(--text-muted) uppercase tracking-widest mb-3">
          Bulut Veritabanı
        </p>
        {loading ? (
          <div className="h-24 flex items-center justify-center">
            <RefreshCw size={20} className="animate-spin text-(--text-faint)" />
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: 'Soru', value: stats?.questions ?? 0, icon: Database, color: '#6366F1' },
              { label: 'Konu', value: stats?.topics ?? 0, icon: CheckCircle2, color: '#22C55E' },
              { label: 'Quiz', value: stats?.quizAttempts ?? 0, icon: RefreshCw, color: '#F59E0B' },
              { label: 'Yanlış', value: stats?.mistakeRecords ?? 0, icon: HardDrive, color: '#EC4899' },
            ].map(({ label, value, icon: Icon, color }) => (
              <Card key={label} variant="bordered">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ backgroundColor: `${color}22` }}>
                    <Icon size={16} style={{ color }} />
                  </div>
                  <div>
                    <p className="text-xs text-(--text-muted)">{label}</p>
                    <p className="font-black text-(--text-primary)">{value.toLocaleString('tr-TR')}</p>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </motion.div>

      {/* Storage usage */}
      {storageInfo && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="mt-5">
          <p className="text-xs font-bold text-(--text-muted) uppercase tracking-widest mb-3">
            Tarayıcı Depolama
          </p>
          <Card variant="bordered">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm font-semibold text-(--text-primary)">Kullanılan Alan</p>
              <p className="text-sm font-bold text-(--text-primary)">
                {formatBytes(storageInfo.used)} / {formatBytes(storageInfo.total)}
              </p>
            </div>
            <div className="h-2 rounded-full bg-(--bg-subtle) overflow-hidden">
              <motion.div
                className="h-full rounded-full bg-(--color-primary-500)"
                initial={{ width: 0 }}
                animate={{ width: `${Math.min(100, (storageInfo.used / storageInfo.total) * 100)}%` }}
                transition={{ delay: 0.3, duration: 0.6 }}
              />
            </div>
            <p className="text-xs text-(--text-muted) mt-2">
              Tüm veriler Supabase bulut veritabanında saklanır
            </p>
          </Card>
        </motion.div>
      )}

      {/* Offline LGS Pack */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }} className="mt-5">
        <p className="text-xs font-bold text-(--text-muted) uppercase tracking-widest mb-3">
          Çevrimdışı LGS Paketi
        </p>
        <Card variant="bordered">
          <div className="flex items-center justify-between gap-3 mb-3">
            <div>
              <p className="text-sm font-bold text-(--text-primary)">Yerel Soru Önbelleği</p>
              <p className="text-xs text-(--text-muted)">
                Cihazda kayıtlı: <strong>{localQuestions.toLocaleString('tr-TR')}</strong> soru
              </p>
            </div>
            <button
              onClick={syncOfflinePack}
              disabled={!online || syncing}
              className={cn(
                'flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold text-white transition-all shrink-0',
                !online || syncing
                  ? 'bg-slate-400 cursor-not-allowed'
                  : 'bg-indigo-600 hover:bg-indigo-500 active:scale-95'
              )}
            >
              {syncing ? <RefreshCw size={14} className="animate-spin" /> : <Download size={14} />}
              {syncing ? 'İndiriliyor...' : '8. Sınıf / LGS Paketi İndir'}
            </button>
          </div>
          {syncMessage && (
            <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
              {syncMessage}
            </p>
          )}
          <div className="mt-3 pt-3 border-t border-(--border-subtle) flex items-center justify-between gap-3">
            <p className="text-xs text-(--text-muted)">
              Senkron bekleyen çevrimdışı kayıt: <strong>{pendingQueueCount}</strong>
            </p>
            <button
              onClick={async () => {
                if (!online) return
                const res = await flushOfflineQueue()
                setPendingQueueCount(getOfflineQueue().length)
                setSyncMessage(
                  res.synced > 0
                    ? `${res.synced} çevrimdışı kayıt buluta aktarıldı.`
                    : 'Bekleyen kayıt bulunmuyor.'
                )
              }}
              disabled={!online || pendingQueueCount === 0}
              className="px-3 py-1.5 rounded-lg text-xs font-bold bg-(--bg-subtle) text-(--text-primary) hover:bg-(--border-default) disabled:opacity-50"
            >
              Kuyruğu Aktar
            </button>
          </div>
        </Card>
      </motion.div>

      {/* Info */}
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }} className="mt-6 p-4 rounded-2xl bg-(--bg-subtle) border border-(--border-subtle)">
        <p className="text-xs text-(--text-muted) leading-relaxed">
          <span className="font-bold">Bulut Tabanlı:</span> LGS Rota, tüm verilerini Supabase
          bulut veritabanında saklar. Sorular, ilerlemeler ve istatistikler tüm cihazlarınızda
          senkronize kalır.
        </p>
      </motion.div>
    </div>
  )
}
