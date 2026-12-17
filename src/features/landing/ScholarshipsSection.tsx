import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Award, CheckCircle2, FileText, FlaskConical, GraduationCap, Landmark, ShieldCheck } from 'lucide-react';

interface ScholarshipProgram {
  id: string;
  title: string;
  institution: string;
  incomeRequirement: 'var' | 'yok';
  selectionType: 'sinav' | 'proje' | 'sinavsiz';
  badgeLabel: string;
  incomeLabel: string;
  selectionLabel: string;
  summary: string;
  whoCanApply: string;
  preparationTip: string;
  officialUrlLabel: string;
  accent: string;
  icon: typeof Award;
}

const PROGRAMS: ScholarshipProgram[] = [
  {
    id: 'iokbs',
    title: 'İOKBS (MEB Bursluluk Sınavı)',
    institution: 'Millî Eğitim Bakanlığı',
    incomeRequirement: 'var',
    selectionType: 'sinav',
    badgeLabel: 'Merkezi Sınav · Gelir Şartlı',
    incomeLabel: 'Gelir Şartı Var',
    selectionLabel: 'Merkezi Sınav',
    summary:
      'Ortaokul (5, 6, 7, 8) ve lise öğrencilerine yönelik Türkiye genelinde düzenlenen resmî bursluluk sınavıdır. Kazanan öğrencilere eğitim hayatı boyunca aylık burs desteği sağlanır.',
    whoCanApply:
      'Aile kişi başı yıllık geliri MEB tarafından her yıl belirlenen sınırın altında olan resmî/özel okul öğrencileri.',
    preparationTip:
      'Türkçe, Matematik, Fen ve Sosyal/İnkılap kazanımlarını düzenli tekrar etmek hem İOKBS hem LGS başarısını aynı anda yükseltir.',
    officialUrlLabel: 'meb.gov.tr',
    accent: 'from-indigo-500/20 to-blue-500/10 border-indigo-400/30 text-indigo-300',
    icon: GraduationCap,
  },
  {
    id: 'tubitak-olimpiyat',
    title: 'TÜBİTAK Bilim Olimpiyatları',
    institution: 'TÜBİTAK BİDEB',
    incomeRequirement: 'yok',
    selectionType: 'sinav',
    badgeLabel: 'Alan Sınavı · Gelir Şartı Yok',
    incomeLabel: 'Gelir Şartı Yok',
    selectionLabel: 'Alan Sınavı',
    summary:
      'Matematik, Fizik, Kimya, Biyoloji, Bilgisayar ve Astronomi gibi alanlarda üstün potansiyelli öğrencileri keşfeden ve destekleyen programdır. Aşama geçen öğrencilere burs, kamp ve üniversiteye girişte ek avantajlar sunulur.',
    whoCanApply:
      'Ortaokul ve lise düzeyinde ilgili bilim dalına ilgi duyan tüm öğrenciler (maddi gelir şartı aranmaz).',
    preparationTip:
      'Okul müfredatının ötesinde problem çözme, mantık ve geçmiş TÜBİTAK 1. aşama sorularıyla düzenli pratik yapılmalıdır.',
    officialUrlLabel: 'tubitak.gov.tr',
    accent: 'from-cyan-500/20 to-teal-500/10 border-cyan-400/30 text-cyan-300',
    icon: Award,
  },
  {
    id: 'tubitak-2204',
    title: 'TÜBİTAK Lise Araştırma Projeleri (2204)',
    institution: 'TÜBİTAK BİDEB (2204-A / 2204-B)',
    incomeRequirement: 'yok',
    selectionType: 'proje',
    badgeLabel: 'Proje Yarışması · Gelir Şartı Yok',
    incomeLabel: 'Gelir Şartı Yok',
    selectionLabel: 'Proje Yarışması',
    summary:
      'Öğrencileri bilimsel araştırma yapmaya teşvik eden ulusal proje yarışmasıdır (ortaokulda 2204-B, lisede 2204-A). Bölge ve Türkiye finalinde derece alan projelere para ödülü ve teşvik destekleri verilir.',
    whoCanApply:
      'Ortaokul (2204-B) ve lise (2204-A) öğrencileri bireysel veya ekip olarak danışman öğretmen rehberliğinde başvurabilir.',
    preparationTip:
      'Günlük hayattaki gerçek bir soruna odaklanan özgün bir hipotez kurup ölçülebilir deney/veri ile raporlamak en önemli adımdır.',
    officialUrlLabel: 'tubitak.gov.tr',
    accent: 'from-amber-500/20 to-orange-500/10 border-amber-400/30 text-amber-300',
    icon: FlaskConical,
  },
  {
    id: 'vgm-devlet',
    title: 'Diğer Devlet Kurumları (VGM vb.)',
    institution: 'Vakıflar Genel Müdürlüğü & Kamu Kurumları',
    incomeRequirement: 'var',
    selectionType: 'sinavsiz',
    badgeLabel: 'Sınavsız · Gelir Şartlı',
    incomeLabel: 'Gelir Şartı Var',
    selectionLabel: 'Sınavsız Başvuru',
    summary:
      'Vakıflar Genel Müdürlüğü (VGM) Ortaöğrenim Bursu başta olmak üzere belediyeler ve kamu vakıfları tarafından ihtiyaç sahibi öğrencilere sınavsız olarak sunulan aylık eğitim yardımlarıdır.',
    whoCanApply:
      'Belirlenen gelir ve sosyal inceleme kriterlerini karşılayan, resmî/açık ortaöğretim veya ilköğretim öğrencileri (kuruma göre değişir).',
    preparationTip:
      'Her eğitim-öğretim yılı başında (genellikle Eylül–Ekim) resmî duyuru takvimini ve gerekli aile gelir belgelerini takip etmek yeterlidir.',
    officialUrlLabel: 'vgm.gov.tr',
    accent: 'from-emerald-500/20 to-green-500/10 border-emerald-400/30 text-emerald-300',
    icon: Landmark,
  },
];

type ScholarshipFilter = 'all' | 'no_income' | 'with_income' | 'exam' | 'project_or_no_exam';

const FILTERS: { id: ScholarshipFilter; label: string }[] = [
  { id: 'all', label: 'Tümü (4)' },
  { id: 'no_income', label: 'Gelir Şartı Yok' },
  { id: 'with_income', label: 'Gelir Şartlı' },
  { id: 'exam', label: 'Sınavlı' },
  { id: 'project_or_no_exam', label: 'Proje / Sınavsız' },
];

export function ScholarshipsSection() {
  const [filter, setFilter] = useState<ScholarshipFilter>('all');
  const shouldReduceMotion = useReducedMotion();

  const filteredPrograms = PROGRAMS.filter((p) => {
    if (filter === 'no_income') return p.incomeRequirement === 'yok';
    if (filter === 'with_income') return p.incomeRequirement === 'var';
    if (filter === 'exam') return p.selectionType === 'sinav';
    if (filter === 'project_or_no_exam') return p.selectionType !== 'sinav';
    return true;
  });

  return (
    <section id="burslar" className="border-t border-white/10 bg-white/[0.015] py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-bold tracking-wider text-emerald-300 uppercase">
              <ShieldCheck className="h-4 w-4" />
              Eğitim Destekleri &amp; Burslar
            </div>
            <h2 className="mt-2 text-2xl font-extrabold text-white sm:text-3xl lg:text-4xl">
              Başarını ve Eğitim Yolculuğunu Destekleyen Burslar
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-300 sm:text-base">
              Zor şartlarda bile eğitimine devam edebilmen ve bilimsel yeteneklerini geliştirebilmen
              için devlet ve bilim kurumlarının sunduğu başlıca burs ve proje desteklerini filtreleyerek
              inceleyebilirsin.
            </p>
          </div>

          {/* Filter Pills */}
          <div className="flex flex-wrap gap-2">
            {FILTERS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                  filter === tab.id
                    ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/25'
                    : 'border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Responsive Cards */}
        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
          {filteredPrograms.map((item, idx) => {
            const Icon = item.icon;
            return (
              <motion.article
                key={item.id}
                initial={shouldReduceMotion ? false : { opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.4, delay: shouldReduceMotion ? 0 : idx * 0.06 }}
                className="flex flex-col rounded-2xl border border-white/10 bg-[#0D1322] p-6 transition hover:border-emerald-400/35"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div
                      className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border bg-gradient-to-br ${item.accent}`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="text-lg font-extrabold text-white">{item.title}</h3>
                      <p className="text-xs font-medium text-slate-400">{item.institution}</p>
                    </div>
                  </div>
                </div>

                {/* Condition Pills */}
                <div className="mt-4 flex flex-wrap gap-2">
                  <span
                    className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-bold ${
                      item.incomeRequirement === 'yok'
                        ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                        : 'border-amber-500/30 bg-amber-500/10 text-amber-300'
                    }`}
                  >
                    <CheckCircle2 className="h-3 w-3" />
                    {item.incomeLabel}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-lg border border-indigo-400/30 bg-indigo-500/10 px-2.5 py-1 text-[11px] font-bold text-indigo-300">
                    <FileText className="h-3 w-3" />
                    {item.selectionLabel}
                  </span>
                </div>

                <p className="mt-3.5 text-sm leading-relaxed text-slate-300">{item.summary}</p>

                <div className="mt-4 space-y-2.5 rounded-xl border border-white/10 bg-white/[0.025] p-3.5 text-xs leading-relaxed">
                  <div>
                    <span className="font-bold text-cyan-300">Kimler Başvurabilir? </span>
                    <span className="text-slate-300">{item.whoCanApply}</span>
                  </div>
                  <div>
                    <span className="font-bold text-amber-300">Hazırlık İpucu: </span>
                    <span className="text-slate-300">{item.preparationTip}</span>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between pt-1 text-[11px] text-slate-400">
                  <span>Resmî kaynak: {item.officialUrlLabel}</span>
                  <span className="font-semibold text-emerald-300">{item.badgeLabel}</span>
                </div>
              </motion.article>
            );
          })}
        </div>

        <p className="mt-6 text-center text-xs text-slate-400">
          Güncel başvuru tarihleri, gelir üst sınırları ve kılavuzlar için ilgili kurumların resmî internet sitelerini kontrol etmeyi unutma.
        </p>
      </div>
    </section>
  );
}
