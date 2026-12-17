import { useEffect, useMemo, useState } from 'react'
import { BookOpen, Play, RotateCcw, X, CheckCircle2, XCircle, Gauge } from 'lucide-react'
import { supabase as _supabase } from '@storage/supabase/client'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const sb = _supabase as any

interface PassageItem {
  id: string
  title: string
  text: string
  question: string
  options: string[]
  correctIdx: number
}

const FALLBACK_PASSAGES: PassageItem[] = [
  {
    id: 'fb-1',
    title: 'Yeni Nesil Bilim Paragrafı — Yapay Yaprak',
    text: 'Bilim insanları güneş ışığını kullanarak suyu doğrudan hidrojene ve oksijene ayıran yapay yapraklar geliştirdi. Bu sistem bitkilerdeki fotosentez sürecini taklit ediyor ancak doğal yapraklardan farklı olarak elde edilen enerjiyi doğrudan yakıt hücrelerinde depolanabilir gaza dönüştürüyor. Araştırmacılar özellikle maliyetin düşürülmesiyle temiz enerji üretiminin yaygınlaşacağını öngörüyor.',
    question: 'Parçaya göre yapay yaprakların doğal yapraklardan temel farkı nedir?',
    options: [
      'Güneş ışığına ihtiyaç duymadan çalışması',
      'Enerjiyi yakıt hücrelerinde depolanabilir gaza dönüştürmesi',
      'Sadece gece saatlerinde oksijen üretmesi',
      'Topraktan mineral emilimi gerçekleştirmesi',
    ],
    correctIdx: 1,
  },
  {
    id: 'fb-2',
    title: 'LGS Mantık & Dikkat Paragrafı — Şehir Planlaması',
    text: 'Akıllı şehir tasarımlarında trafik yoğunluğunu azaltmanın en etkili yolu yalnızca yolları genişletmek değil, toplu taşıma hatlarını yaya yollarıyla bütünleştirmektir. Yapılan ölçümler, bisiklet ve yürüyüş rotalarının aktarma noktalarına bağlandığı bölgelerde bireysel araç kullanımının yüzde otuz oranında gerilediğini ortaya koyuyor.',
    question: 'Metne göre bireysel araç kullanımını azaltan temel etken nedir?',
    options: [
      'Otoyol şerit sayısının artırılması',
      'Yakıt fiyatlarının yükseltilmesi',
      'Bisiklet ve yürüyüş rotalarının aktarma noktalarına bağlanması',
      'Şehir merkezine girişlerin tamamen yasaklanması',
    ],
    correctIdx: 2,
  },
  {
    id: 'fb-3',
    title: 'Türkçe Paragraf — Okuma Alışkanlığı',
    text: 'Düzenli kitap okuyan öğrencilerin yalnızca kelime dağarcığı gelişmez; aynı zamanda uzun problem metinlerindeki neden-sonuç ilişkilerini kurma hızları da artar. Günde yirmi dakikalık dikkatli okuma, sınavlarda soru kökünü tek seferde anlama becerisini belirgin biçimde güçlendirir.',
    question: 'Metne göre düzenli okumanın sınavlara doğrudan katkısı nedir?',
    options: [
      'Ezberlenen formül sayısını artırması',
      'Soru kökünü tek seferde anlama becerisini güçlendirmesi',
      'Sadece sözel derslerde başarı sağlaması',
      'Yazma hızını düşürmesi',
    ],
    correctIdx: 1,
  },
  {
    id: 'fb-4',
    title: 'Fen & Ekoloji — Biyolojik Çeşitlilik',
    text: 'Bir ekosistemdeki tek bir türün bile azalması besin zincirinin tüm halkalarını etkiler. Örneğin arı popülasyonundaki düşüş yalnızca bal üretimini değil, meyve ve sebze tozlaşmasını da doğrudan yavaşlatır. Bu nedenle doğayı koruma çalışmaları türlerin tekil değil, bütüncül yaşam alanlarıyla ele alınmasını gerektirir.',
    question: 'Parçadan çıkarılabilecek en kapsamlı yargı hangisidir?',
    options: [
      'Arılar yalnızca bal üretimi için önemlidir',
      'Ekosistemdeki türler birbirine bağlı olduğundan koruma bütüncül olmalıdır',
      'Besin zinciri tek bir türden etkilenmez',
      'Meyve üretimi tozlaşmadan bağımsızdır',
    ],
    correctIdx: 1,
  },
  {
    id: 'fb-5',
    title: 'Tarih & Kültür — Anadolu Kervansarayları',
    text: 'Selçuklu döneminde ticaret yolları üzerine yaklaşık kırk kilometrelik aralıklarla inşa edilen kervansaraylar, yolculara üç gün boyunca ücretsiz konaklama ve güvenlik sağlardı. Bu yapıların temel amacı yalnızca ticareti canlandırmak değil, farklı kültürler arasında güvenli bir etkileşim ağı kurmaktı.',
    question: 'Kervansarayların yaklaşık kırk kilometrede bir yapılmasının amacı nedir?',
    options: [
      'Bir günlük yolculuk mesafesinde güvenli konaklama sunmak',
      'Sadece askeri birlikleri barındırmak',
      'Tarımsal sulamayı düzenlemek',
      'Deniz ticaretini sınırlandırmak',
    ],
    correctIdx: 0,
  },
  {
    id: 'fb-6',
    title: 'Öğrenme Bilimi — Aralıklı Tekrar',
    text: 'Beynimiz tek seferde saatlerce çalışmak yerine belirli aralıklarla yapılan kısa tekrarları daha kalıcı biçimde depolar. Bir konuyu öğrendikten sonraki ilk gün, üçüncü gün ve yedinci gün yapılan kısa gözden geçirmeler unutma eğrisini ciddi ölçüde yavaşlatır.',
    question: 'Metne göre kalıcı öğrenmeyi sağlayan temel yöntem nedir?',
    options: [
      'Sınava son gece aralıksız çalışmak',
      'Not almadan sadece video izlemek',
      'Belirli aralıklarla kısa tekrarlar yapmak',
      'Aynı soruyu art arda elli kez çözmek',
    ],
    correctIdx: 2,
  },
  {
    id: 'fb-7',
    title: 'Teknoloji — Yapay Zekâ ve Veri Kalitesi',
    text: 'Bir yapay zekâ modelinin başarısı yalnızca kullandığı algoritmanın karmaşıklığına değil, eğitildiği verinin doğruluğuna ve çeşitliliğine bağlıdır. Eksik veya taraflı verilerle beslenen en gelişmiş sistem bile gerçek hayatta hatalı sonuçlar üretebilir.',
    question: 'Parçaya göre yapay zekâ sistemlerinin hatalı sonuç üretmesinin başlıca nedeni nedir?',
    options: [
      'Donanım maliyetlerinin yüksek olması',
      'Eğitim verilerinin eksik veya taraflı olması',
      'Kullanıcı sayısının az olması',
      'İnternet hızının düşük olması',
    ],
    correctIdx: 1,
  },
  {
    id: 'fb-8',
    title: 'Sanat & Tasarım — Altın Oran',
    text: 'Doğada ayçiçeğinin çekirdek diziliminden deniz kabuklarının kıvrımlarına kadar pek çok yapıda altın orana rastlanır. Mimarlar ve ressamlar yüzyıllardır bu oranı kullanarak insan gözüne hem dengeli hem de estetik görünen eserler ortaya koymuştur.',
    question: 'Sanatçıların altın oranı tercih etmesinin nedeni parçada nasıl açıklanmıştır?',
    options: [
      'Maliyetleri düşürmesi',
      'Eserlere dengeli ve estetik bir görünüm kazandırması',
      'Sadece modern yapılarda kullanılması',
      'Doğadaki örneklerden tamamen bağımsız olması',
    ],
    correctIdx: 1,
  },
]

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

export function SpeedReadingModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [passages, setPassages] = useState<PassageItem[]>(() => shuffleArray(FALLBACK_PASSAGES))
  const [passageIdx, setPassageIdx] = useState(0)
  const [wpm, setWpm] = useState<180 | 240 | 300>(240)
  const [phase, setPhase] = useState<'ready' | 'reading' | 'quiz'>('ready')
  const [wordIdx, setWordIdx] = useState(0)
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null)

  useEffect(() => {
    if (!open) return
    let cancelled = false
    async function loadDynamicPassages() {
      try {
        const { data } = await sb
          .from('questions')
          .select('id, content_text, options, correct_answer')
          .eq('subject_code', 'turkce')
          .eq('grade', 8)
          .limit(60)
        if (cancelled || !data || data.length === 0) return

        const liveItems: PassageItem[] = []
        for (const raw of data as Array<Record<string, unknown>>) {
          const text = String(raw.content_text ?? '').trim()
          const opts = raw.options as Array<{ id: string; text: string }> | undefined
          if (
            text.length < 180 ||
            /şekil|grafik|tablo|görsel|şema|resim/i.test(text) ||
            !Array.isArray(opts) ||
            opts.length !== 4
          ) {
            continue
          }
          const correctId = String(raw.correct_answer ?? '')
          const correctIdx = opts.findIndex((o) => o.id === correctId)
          if (correctIdx < 0) continue

          // Son cümleyi soru kökü olarak ayırmaya çalış
          const sentences = text.split(/(?<=[.?!])\s+/)
          const lastSentence = sentences[sentences.length - 1] ?? ''
          const hasQuestionRoot = sentences.length >= 2 && lastSentence.includes('?')
          const bodyText = hasQuestionRoot ? sentences.slice(0, -1).join(' ') : text
          const questionPrompt = hasQuestionRoot
            ? lastSentence
            : 'Metne göre aşağıdakilerden hangisi doğrudur?'

          if (bodyText.split(/\s+/).length < 20) continue
          liveItems.push({
            id: `live-${String(raw.id)}`,
            title: 'LGS Türkçe Paragraf Havuzu',
            text: bodyText,
            question: questionPrompt,
            options: opts.map((o) => o.text),
            correctIdx,
          })
        }

        if (!cancelled && liveItems.length > 0) {
          setPassages(shuffleArray([...liveItems, ...FALLBACK_PASSAGES]))
          setPassageIdx(0)
          setWordIdx(0)
          setSelectedOpt(null)
          setPhase('ready')
        }
      } catch {
        // Fallback havuzu zaten yüklü
      }
    }
    loadDynamicPassages()
    return () => {
      cancelled = true
    }
  }, [open])

  const passage = passages[passageIdx % passages.length] ?? FALLBACK_PASSAGES[0]
  const words = useMemo(() => passage.text.split(/\s+/), [passage.text])

  useEffect(() => {
    if (!open || phase !== 'reading') return
    const msPerChunk = Math.round((60000 / wpm) * 2) // 2 kelime/adım
    const id = setInterval(() => {
      setWordIdx((prev) => {
        if (prev + 2 >= words.length) {
          setPhase('quiz')
          return prev
        }
        return prev + 2
      })
    }, msPerChunk)
    return () => clearInterval(id)
  }, [open, phase, wpm, words.length])

  if (!open) return null

  const chunk = words.slice(wordIdx, wordIdx + 2).join(' ')
  const progressPct = Math.min(100, Math.round(((wordIdx + 2) / words.length) * 100))

  return (
    <div
      className="fixed inset-0 z-[1055] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-default)] p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Gauge size={17} className="text-indigo-500" />
            <h3 className="text-base font-black text-[var(--text-primary)]">
              Paragraf Hız Okuma Antrenörü
            </h3>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-xl flex items-center justify-center hover:bg-[var(--bg-subtle)]"
          >
            <X size={16} />
          </button>
        </div>

        <div className="flex items-center justify-between text-xs font-semibold text-[var(--text-muted)] mb-3">
          <span>{passage.title}</span>
          <span className="tabular-nums">{passageIdx + 1} / {passages.length}</span>
        </div>

        {/* WPM selector */}
        <div className="flex items-center justify-between gap-2 mb-4 bg-[var(--bg-subtle)] p-2 rounded-xl">
          <span className="text-xs font-bold text-[var(--text-secondary)] pl-1">Okuma Hızı:</span>
          <div className="flex gap-1.5">
            {([180, 240, 300] as const).map((speed) => (
              <button
                key={speed}
                type="button"
                onClick={() => setWpm(speed)}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors ${
                  wpm === speed
                    ? 'bg-indigo-600 text-white'
                    : 'bg-[var(--bg-surface)] text-[var(--text-muted)]'
                }`}
              >
                {speed} k/dk
              </button>
            ))}
          </div>
        </div>

        {phase === 'ready' && (
          <div className="rounded-2xl bg-[var(--bg-subtle)] p-6 text-center space-y-4">
            <BookOpen size={30} className="mx-auto text-indigo-500" />
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Metin seçtiğin hızda 2&apos;şerli kelime gruplarıyla akacak. Okuma bitince metin gizlenir ve anlama sorusu açılır.
            </p>
            <button
              type="button"
              onClick={() => {
                setWordIdx(0)
                setSelectedOpt(null)
                setPhase('reading')
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold"
            >
              <Play size={14} fill="white" />
              Okumayı Başlat ({wpm} k/dk)
            </button>
          </div>
        )}

        {phase === 'reading' && (
          <div className="space-y-3">
            <div className="h-1.5 rounded-full bg-[var(--bg-subtle)] overflow-hidden">
              <div className="h-full bg-indigo-500 transition-all" style={{ width: `${progressPct}%` }} />
            </div>
            <div className="h-40 rounded-2xl bg-[var(--bg-subtle)] flex items-center justify-center p-4">
              <span className="text-2xl sm:text-3xl font-black text-[var(--text-primary)] tracking-tight text-center">
                {chunk}
              </span>
            </div>
          </div>
        )}

        {phase === 'quiz' && (
          <div className="space-y-3">
            <p className="text-sm font-bold text-[var(--text-primary)]">{passage.question}</p>
            <div className="space-y-2">
              {passage.options.map((opt, idx) => {
                const isSelected = selectedOpt === idx
                const isCorrect = idx === passage.correctIdx
                const show = selectedOpt !== null
                return (
                  <button
                    key={`${passage.id}-${idx}`}
                    type="button"
                    disabled={show}
                    onClick={() => setSelectedOpt(idx)}
                    className={`w-full text-left px-3.5 py-2.5 rounded-xl border text-xs font-semibold flex items-center justify-between gap-2 transition-colors ${
                      show && isCorrect
                        ? 'border-emerald-500 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                        : show && isSelected && !isCorrect
                          ? 'border-rose-500 bg-rose-500/10 text-rose-700 dark:text-rose-300'
                          : 'border-[var(--border-default)] bg-[var(--bg-subtle)] text-[var(--text-primary)] hover:border-indigo-400'
                    }`}
                  >
                    <span>{opt}</span>
                    {show && isCorrect && <CheckCircle2 size={15} className="text-emerald-500 shrink-0" />}
                    {show && isSelected && !isCorrect && <XCircle size={15} className="text-rose-500 shrink-0" />}
                  </button>
                )
              })}
            </div>
            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={() => {
                  setWordIdx(0)
                  setSelectedOpt(null)
                  setPhase('ready')
                }}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                <RotateCcw size={13} />
                Tekrar Dene
              </button>
              <button
                type="button"
                onClick={() => {
                  setPassageIdx((p) => (p + 1) % passages.length)
                  setWordIdx(0)
                  setSelectedOpt(null)
                  setPhase('ready')
                }}
                className="px-3.5 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-500"
              >
                Sonraki Paragraf →
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
