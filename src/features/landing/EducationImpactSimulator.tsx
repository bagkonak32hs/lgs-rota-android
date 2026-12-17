import { useState } from 'react';
import { motion } from 'framer-motion';
import { SlidersHorizontal } from 'lucide-react';

const PRESETS = [
  { label: 'Düşük Odak (%20)', value: 20 },
  { label: 'Gelişmekte (%55)', value: 55 },
  { label: 'Bilgi Toplumu (%90)', value: 90 },
];

export function EducationImpactSimulator() {
  const [investment, setInvestment] = useState(72);

  const metrics = [
    {
      label: 'Bilimsel & Teknolojik Üretim',
      value: Math.min(98, Math.round(investment * 0.92 + 6)),
      color: 'from-indigo-500 to-cyan-400',
    },
    {
      label: 'Ekonomik Bağımsızlık',
      value: Math.min(96, Math.round(investment * 0.88 + 8)),
      color: 'from-emerald-500 to-teal-400',
    },
    {
      label: 'Krizlere Dayanıklılık',
      value: Math.min(95, Math.round(investment * 0.85 + 10)),
      color: 'from-amber-500 to-orange-400',
    },
    {
      label: 'Genç Yetenek Tutma (Beyin Kazanımı)',
      value: Math.min(97, Math.round(investment * 0.9 + 5)),
      color: 'from-violet-500 to-fuchsia-400',
    },
  ];

  const stageSummary =
    investment < 40
      ? 'Eğitim ve araştırma yatırımı düşük kaldığında toplum dış teknolojiye bağımlı kalır ve genç yetenekler fırsatları başka ülkelerde arar.'
      : investment < 75
        ? 'Geçiş aşamasında üretim kapasitesi artar; nitelikli insan gücü yetişmeye başlar ancak küresel standartları belirlemek için Ar-Ge sürekliliği gerekir.'
        : 'Yüksek eğitim ve bilim odağı sayesinde toplum kendi teknolojisini üretir, krizlere veriyle yanıt verir ve dünya sahnesinde özne hâline gelir.';

  return (
    <div className="mt-8 rounded-3xl border border-cyan-400/20 bg-gradient-to-br from-[#0D1426] via-[#0B1120] to-[#0E172A] p-6 shadow-xl sm:p-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-bold tracking-wider text-cyan-300 uppercase">
            <SlidersHorizontal className="h-4 w-4" />
            İnteraktif Etki Simülatörü
          </div>
          <h3 className="mt-1.5 text-xl font-extrabold text-white sm:text-2xl">
            Eğitim ve Bilim Yatırımı Neleri Değiştirir?
          </h3>
        </div>

        <div className="flex flex-wrap gap-2">
          {PRESETS.map((preset) => (
            <button
              key={preset.value}
              type="button"
              onClick={() => setInvestment(preset.value)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                investment === preset.value
                  ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/25'
                  : 'border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {/* Slider Control */}
      <div className="mt-6 rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:p-5">
        <div className="flex items-center justify-between text-xs font-semibold sm:text-sm">
          <span className="text-slate-300">Toplumsal Eğitim &amp; Ar-Ge Odağı</span>
          <span className="rounded-lg bg-cyan-500/15 px-2.5 py-1 font-extrabold text-cyan-300">
            %{investment}
          </span>
        </div>
        <input
          type="range"
          min={10}
          max={100}
          value={investment}
          onChange={(e) => setInvestment(Number(e.target.value))}
          aria-label="Toplumsal Eğitim ve Ar-Ge Odağı"
          className="mt-3 h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-800 accent-cyan-400"
        />
        <div className="mt-1.5 flex justify-between text-[11px] text-slate-500">
          <span>%10 (Tüketici Toplum)</span>
          <span>%55 (Gelişen Üretim)</span>
          <span>%100 (Bilgi Lideri)</span>
        </div>
      </div>

      {/* Animated Bars */}
      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
        {metrics.map((metric) => (
          <div
            key={metric.label}
            className="rounded-2xl border border-white/10 bg-white/[0.02] p-4"
          >
            <div className="flex items-center justify-between text-xs font-semibold sm:text-sm">
              <span className="text-slate-200">{metric.label}</span>
              <span className="font-bold text-white">%{metric.value}</span>
            </div>
            <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-800/90">
              <motion.div
                className={`h-full rounded-full bg-gradient-to-r ${metric.color}`}
                animate={{ width: `${metric.value}%` }}
                transition={{ duration: 0.35, ease: 'easeOut' }}
              />
            </div>
          </div>
        ))}
      </div>

      <p className="mt-5 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-xs leading-relaxed text-slate-300 sm:text-sm">
        <strong className="text-cyan-300">Simülasyon Çıktısı:</strong> {stageSummary}
      </p>
    </div>
  );
}
