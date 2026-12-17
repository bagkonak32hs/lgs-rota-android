import { useState } from 'react'
import { ChevronLeft, ChevronRight, Sparkles, X, AlertTriangle } from 'lucide-react'

interface FlashCardItem {
  subject: 'turkce' | 'matematik' | 'fen' | 'tarih' | 'din' | 'ingilizce'
  subjectLabel: string
  title: string
  tip: string
  trap: string
}

const FLASHCARDS: FlashCardItem[] = [
  {
    subject: 'turkce',
    subjectLabel: 'Türkçe',
    title: 'Fiilimsiler (Eylemsiler)',
    tip: 'İsim-fiil (-ma/-ış/-mak), Sıfat-fiil (-an/-ası/-mez/-ar/-dik/-ecek/-miş), Zarf-fiil (-ken/-alı/-madan/-ince/-ip).',
    trap: 'Kalıcı isim olan kelimeleri (dolma, ekmek, dondurma, kazma) fiilimsiyle karıştırma!',
  },
  {
    subject: 'turkce',
    subjectLabel: 'Türkçe',
    title: 'Cümlenin Ögeleri',
    tip: 'Önce yüklemi, sonra yükleme "kim / ne" sorarak özneyi bul; diğer tüm soruları yükleme yönelt.',
    trap: 'Belirtisiz nesne ile özneyi ayırmak için her zaman ilk önce özneyi bul!',
  },
  {
    subject: 'matematik',
    subjectLabel: 'Matematik',
    title: 'EBOB – EKOK Problemleri',
    tip: 'Bütünden küçük parçalara gidiyorsan EBOB; küçük parçalardan büyük bütüne/buluşmaya gidiyorsan EKOK kullan.',
    trap: 'Aralarında asal iki sayının EBOB’u 1, EKOK’u ise iki sayının çarpımıdır.',
  },
  {
    subject: 'matematik',
    subjectLabel: 'Matematik',
    title: 'Üslü İfadeler & Bilimsel Gösterim',
    tip: 'Bilimsel gösterimde a × 10^n yazılırken katsayı mutlaka 1 ≤ |a| < 10 aralığında olmalıdır.',
    trap: '(-2)² = +4 iken parantezsiz -2² = -4 olur; işaret ve parantez konumunu kontrol et!',
  },
  {
    subject: 'fen',
    subjectLabel: 'Fen Bilimleri',
    title: 'Mevsimler ve İklim',
    tip: '21 Haziran’da Kuzey Yarım Küre’de yaz başlar, güneş ışınları Yengeç Dönencesi’ne dik gelir.',
    trap: 'Mevsimlerin oluşumunun temel nedeni Dünya’nın Güneş’e yaklaşması değil, eksen eğikliği (23° 27′) ve dolanma hareketidir!',
  },
  {
    subject: 'fen',
    subjectLabel: 'Fen Bilimleri',
    title: 'Basınç (Katı – Sıvı – Gaz)',
    tip: 'Katı basıncı P = G/S; sıvı basıncı ise derinlik (h) ve sıvı yoğunluğu (d) ile doğru orantılıdır.',
    trap: 'Sıvı basıncı kabın şekline veya sıvının toplam miktarına değil, yalnızca derinliğe ve yoğunluğa bağlıdır!',
  },
  {
    subject: 'tarih',
    subjectLabel: 'T.C. İnkılap Tarihi',
    title: 'Genelgeler ve Kongreler',
    tip: 'Erzurum Kongresi toplanış bakımından bölgesel, aldığı kararlar bakımından ulusaldır; Sivas ise her yönüyle ulusaldır.',
    trap: 'Manda ve himaye ilk kez Erzurum’da reddedildi, Sivas Kongresi’nde kesin olarak reddedildi.',
  },
  {
    subject: 'din',
    subjectLabel: 'Din Kültürü',
    title: 'Kader ve Kaza',
    tip: 'Kader ölçü ve plan; kaza ise planlanan olayın zamanı gelince gerçekleşmesidir. İnsanın cüzi iradesi sorumluluk doğurur.',
    trap: 'Evrensel yasalar üçe ayrılır: Fiziksel, Biyolojik ve Toplumsal yasalar.',
  },
  {
    subject: 'ingilizce',
    subjectLabel: 'İngilizce',
    title: 'Accepting & Refusing (Unit 1)',
    tip: 'Kabul: "Sure / I’d love to / Why not?". Reddetme: "I’m sorry, I can’t / I’d love to, but...".',
    trap: '"Why not?" olumsuz gibi görünse de DAVETİ KABUL ETME ifadesidir!',
  },
]

interface FlashCardsModalProps {
  open: boolean
  onClose: () => void
}

export function FlashCardsModal({ open, onClose }: FlashCardsModalProps) {
  const [subject, setSubject] = useState<'all' | FlashCardItem['subject']>('all')
  const [index, setIndex] = useState(0)

  if (!open) return null

  const list = subject === 'all' ? FLASHCARDS : FLASHCARDS.filter((c) => c.subject === subject)
  const card = list[index % list.length] ?? FLASHCARDS[0]

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-3xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2">
            <Sparkles size={16} className="text-amber-500" />
            <h3 className="text-base font-black text-[var(--text-primary)]">
              Sınav Öncesi 1 Dakika · Hap Bilgi
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="rounded-xl p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)]"
          >
            <X size={18} />
          </button>
        </div>

        {/* Subject filter */}
        <div className="flex flex-wrap gap-1.5 mb-4">
          {[
            { id: 'all', label: 'Tümü' },
            { id: 'turkce', label: 'Türkçe' },
            { id: 'matematik', label: 'Matematik' },
            { id: 'fen', label: 'Fen' },
            { id: 'tarih', label: 'İnkılap' },
            { id: 'din', label: 'Din' },
            { id: 'ingilizce', label: 'İngilizce' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setSubject(tab.id as typeof subject)
                setIndex(0)
              }}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition ${
                subject === tab.id
                  ? 'bg-indigo-500 text-white'
                  : 'bg-[var(--bg-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Card */}
        <div className="rounded-2xl border border-indigo-400/25 bg-gradient-to-br from-indigo-500/[0.06] to-amber-500/[0.06] p-5">
          <div className="flex items-center justify-between text-xs font-bold text-indigo-500 mb-2">
            <span>{card.subjectLabel}</span>
            <span>
              {(index % list.length) + 1} / {list.length}
            </span>
          </div>
          <h4 className="text-lg font-extrabold text-[var(--text-primary)]">{card.title}</h4>
          <p className="mt-2.5 text-sm leading-relaxed text-[var(--text-secondary)]">{card.tip}</p>

          <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-500/25 bg-amber-500/10 p-3 text-xs leading-relaxed text-amber-700 dark:text-amber-300">
            <AlertTriangle size={14} className="shrink-0 mt-0.5" />
            <span>
              <strong>LGS Tuzağı:</strong> {card.trap}
            </span>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setIndex((i) => (i - 1 + list.length) % list.length)}
            className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl border border-[var(--border-default)] text-xs font-bold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
          >
            <ChevronLeft size={14} />
            Önceki
          </button>
          <button
            type="button"
            onClick={() => setIndex((i) => (i + 1) % list.length)}
            className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-indigo-500 text-xs font-bold text-white hover:bg-indigo-600"
          >
            Sonraki Kart
            <ChevronRight size={14} />
          </button>
        </div>
      </div>
    </div>
  )
}
