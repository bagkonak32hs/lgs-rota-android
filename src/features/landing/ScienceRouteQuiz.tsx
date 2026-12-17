import { useState } from 'react';
import { ArrowRight, Compass, RotateCcw, Sparkles } from 'lucide-react';

export interface QuizScientistMatch {
  id: string;
  name: string;
  field: string;
  image: string;
  reason: string;
}

interface ScienceRouteQuizProps {
  scientists: QuizScientistMatch[];
  onOpenScientist: (id: string) => void;
}

interface QuizQuestion {
  question: string;
  options: { label: string; weights: Record<string, number> }[];
}

const QUESTIONS: QuizQuestion[] = [
  {
    question: 'Seni en çok hangi büyük soru heyecanlandırır?',
    options: [
      {
        label: 'Evrenin yasalarını ve görünmeyen kuvvetleri anlamak',
        weights: { 'huseyin-yilmaz': 3, 'remziye-hisar': 1 },
      },
      {
        label: 'İnsan sağlığını koruyacak keşifler yapmak',
        weights: { 'aziz-sancar': 2, 'canan-dagdeviren': 2, 'mufide-kuley': 2, 'turkan-saylan': 2 },
      },
      {
        label: 'Sayıların, örüntülerin ve soyut problemlerin gizemini çözmek',
        weights: { 'cahit-arf': 3, 'huseyin-yilmaz': 1 },
      },
      {
        label: 'Geçmiş uygarlıkların izlerini ve insanlık tarihini gün yüzüne çıkarmak',
        weights: { 'muazzez-ilmiye-cig': 3, 'turkan-saylan': 1 },
      },
    ],
  },
  {
    question: 'Büyük bir engelle karşılaştığında nasıl bir yol izlersin?',
    options: [
      {
        label: 'Temelden başlar, kendi eksiklerimi sabırla tamamlarım',
        weights: { 'huseyin-yilmaz': 2, 'aziz-sancar': 2, 'remziye-hisar': 2 },
      },
      {
        label: 'İmkânlar kısıtlıysa burs, kaynak ve yeni yollar ararım',
        weights: { 'cahit-arf': 2, 'remziye-hisar': 2, 'muazzez-ilmiye-cig': 1 },
      },
      {
        label: 'Önyargılara kulak asmam, bilgimle ve emeğimle yanıt veririm',
        weights: { 'mufide-kuley': 3, 'turkan-saylan': 2 },
      },
      {
        label: 'Yaşadığım bir sorunu yeni bir icada veya çözüme dönüştürürüm',
        weights: { 'canan-dagdeviren': 3, 'aziz-sancar': 1 },
      },
    ],
  },
  {
    question: 'Gelecekte dünyaya nasıl bir iz bırakmak istersin?',
    options: [
      {
        label: 'Adımı taşıyan yeni bir bilimsel kuram veya teknoloji geliştirmek',
        weights: { 'cahit-arf': 2, 'huseyin-yilmaz': 2, 'canan-dagdeviren': 2 },
      },
      {
        label: 'İnsanların yaşam süresini ve sağlığını iyileştiren araştırmalar yapmak',
        weights: { 'aziz-sancar': 3, 'mufide-kuley': 2 },
      },
      {
        label: 'Topluma dokunan, öğrencilere ve hastalara umut olan bir öncü olmak',
        weights: { 'turkan-saylan': 3, 'muazzez-ilmiye-cig': 1 },
      },
      {
        label: 'Bilgiyi sabırla derleyip gelecek nesillere kalıcı eserler bırakmak',
        weights: { 'muazzez-ilmiye-cig': 2, 'remziye-hisar': 2 },
      },
    ],
  },
];

export function ScienceRouteQuiz({ scientists, onOpenScientist }: ScienceRouteQuizProps) {
  const [step, setStep] = useState(0);
  const [scores, setScores] = useState<Record<string, number>>({});
  const [matchedId, setMatchedId] = useState<string | null>(null);

  const handleSelect = (weights: Record<string, number>) => {
    const nextScores = { ...scores };
    for (const [id, pts] of Object.entries(weights)) {
      nextScores[id] = (nextScores[id] ?? 0) + pts;
    }

    if (step + 1 < QUESTIONS.length) {
      setScores(nextScores);
      setStep(step + 1);
    } else {
      let bestId = scientists[0]?.id ?? 'aziz-sancar';
      let bestScore = -1;
      for (const s of scientists) {
        const val = nextScores[s.id] ?? 0;
        if (val > bestScore) {
          bestScore = val;
          bestId = s.id;
        }
      }
      setScores(nextScores);
      setMatchedId(bestId);
    }
  };

  const reset = () => {
    setStep(0);
    setScores({});
    setMatchedId(null);
  };

  const matchedScientist = matchedId
    ? scientists.find((s) => s.id === matchedId) ?? scientists[0]
    : null;

  return (
    <section className="border-t border-white/10 py-16 sm:py-20">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-indigo-400/25 bg-gradient-to-br from-[#0F172A] via-[#0D1322] to-[#111936] p-6 shadow-2xl sm:p-10">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-bold tracking-wider text-indigo-300 uppercase">
                <Compass className="h-4 w-4" />
                Kişisel İlham Testi
              </div>
              <h2 className="mt-1.5 text-2xl font-extrabold text-white sm:text-3xl">
                Senin Bilim Rotan Hangisi?
              </h2>
            </div>
            {matchedScientist && (
              <button
                type="button"
                onClick={reset}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold text-slate-300 transition hover:bg-white/10 hover:text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Tekrar Çöz
              </button>
            )}
          </div>

          {!matchedScientist ? (
            <div className="mt-6">
              <div className="mb-4 flex items-center justify-between text-xs text-slate-400">
                <span>
                  Soru {step + 1} / {QUESTIONS.length}
                </span>
                <div className="flex gap-1.5">
                  {QUESTIONS.map((_, idx) => (
                    <span
                      key={idx}
                      className={`h-1.5 w-8 rounded-full transition ${
                        idx <= step ? 'bg-indigo-400' : 'bg-white/10'
                      }`}
                    />
                  ))}
                </div>
              </div>

              <h3 className="text-lg font-bold text-white sm:text-xl">
                {QUESTIONS[step].question}
              </h3>

              <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {QUESTIONS[step].options.map((opt) => (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() => handleSelect(opt.weights)}
                    className="group flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-left text-sm font-medium text-slate-200 transition hover:border-indigo-400/50 hover:bg-indigo-500/15 hover:text-white"
                  >
                    <span>{opt.label}</span>
                    <ArrowRight className="h-4 w-4 shrink-0 text-indigo-300 opacity-60 transition group-hover:translate-x-1 group-hover:opacity-100" />
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="mt-6 flex flex-col items-center gap-6 rounded-2xl border border-amber-400/25 bg-white/[0.03] p-5 sm:flex-row sm:p-6">
              <img
                src={matchedScientist.image}
                alt={matchedScientist.name}
                className="h-36 w-28 shrink-0 rounded-2xl border border-amber-400/40 object-cover object-top"
              />
              <div className="flex-1 text-center sm:text-left">
                <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-3 py-1 text-[11px] font-bold text-amber-300">
                  <Sparkles className="h-3.5 w-3.5" />
                  Senin Bilim İdolün
                </div>
                <h3 className="mt-2 text-2xl font-extrabold text-white">
                  {matchedScientist.name}
                </h3>
                <p className="text-xs font-medium text-cyan-300">{matchedScientist.field}</p>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-300">
                  {matchedScientist.reason}
                </p>
                <button
                  type="button"
                  onClick={() => onOpenScientist(matchedScientist.id)}
                  className="mt-4 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 to-cyan-500 px-4 py-2 text-xs font-bold text-white shadow-md shadow-indigo-500/25 transition hover:brightness-110"
                >
                  Hikâyesini Detaylı İncele
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
