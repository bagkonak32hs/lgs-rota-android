import { lazy, Suspense, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
} from 'framer-motion';
import { useStudentStore } from '@/app/stores/studentStore';
import { useNotificationStore } from '@app/stores/notificationStore';
import { awardSpecialBadge } from '@engines/gamification/BadgeEngine';
import { gamificationService } from '@engines/gamification/GamificationService';
import { EducationImpactSimulator } from './EducationImpactSimulator';
import { ScienceRouteQuiz } from './ScienceRouteQuiz';
import { ScholarshipsSection } from './ScholarshipsSection';
import { RealisticStarfieldCanvas } from './RealisticStarfieldCanvas';
import { CELESTIAL_BODIES } from './planetData';

const SolarSystem3D = lazy(() =>
  import('./SolarSystem3D').then((m) => ({ default: m.SolarSystem3D }))
);
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  Compass,
  Cpu,
  Globe2,
  GraduationCap,
  Info,
  Lightbulb,
  Microscope,
  Scale,
  ShieldAlert,
  Sparkles,
  TrendingUp,
  X,
} from 'lucide-react';

interface Scientist {
  id: string;
  order: string;
  name: string;
  years: string;
  field: string;
  category: 'fen' | 'tip' | 'matematik-tarih';
  image: string;
  portraitSource: string;
  summary: string;
  struggle: string;
  educationPath: string;
  contribution: string;
  sourceNote: string;
  quote: string;
}

const SCIENTISTS: Scientist[] = [
  {
    id: 'huseyin-yilmaz',
    order: '01 / 08',
    name: 'Hüseyin Yılmaz',
    years: '1924–2013',
    field: 'Kuramsal fizik • Kütleçekim kuramları',
    category: 'fen',
    image: '/scientists/huseyin-yilmaz.jpg',
    portraitSource: 'MIT Museum arşiv kaydı',
    summary:
      'Genel görelilik ve kütleçekim üzerine çalışan Türk teorik fizikçidir. Erken yaşam öyküsüne dair anlatılar çocuk yaşta yetim kaldığını ve geçimini sağlamak için çalıştığını bildirir; bu ayrıntılar tek bir vakıf biyografisine dayandığından ihtiyatla aktarılır.',
    struggle:
      'İlkyar Vakfı anlatısına göre çocukken okula düzenli devam edemedi; 12 yaşına geldiğinde okuma yazmayı öğrenmek için çaba gösterdi ve çalışarak eğitimini sürdürdü.',
    educationPath:
      'İTÜ’de fizik okudu ve MIT’de lisansüstü eğitimini sürdürdü. MIT Museum kaydı, 1951–1954 arasında Fizik Bölümü’nde araştırma asistanlığı yaptığını, sonraki yıllarda başka akademik görevler üstlendiğini gösterir.',
    contribution:
      '1958 tarihli “New Approach to General Relativity” makalesinde genel kovaryant skaler alan kütleçekim kuramını sundu; Einstein alan denklemlerinin belirli çözümlerini ve kozmolojik sonuçları tartıştı.',
    sourceNote:
      'Çalışmaları kendi kütleçekim yaklaşımı olarak tanımlanmalıdır; doğrulanmamış popüler iddialar biyografiye eklenmemiştir.',
    quote: 'Zorluklar başlangıç noktanı belirleyebilir ama varacağın ufku belirleyemez.',
  },
  {
    id: 'aziz-sancar',
    order: '02 / 08',
    name: 'Aziz Sancar',
    years: 'd. 1946',
    field: 'Biyokimya • Moleküler biyoloji • DNA onarımı',
    category: 'tip',
    image: '/scientists/aziz-sancar.jpg',
    portraitSource: 'NobelPrize.org biyografi portresi',
    summary:
      'DNA onarımı mekanizmaları üzerine araştırmalarıyla tanınan biyokimyacı ve moleküler biyologdur. Savur’da çiftçi bir ailenin sekiz çocuğundan biri olarak büyüdü; ailesi eğitime büyük önem veriyordu.',
    struggle:
      'ABD’de doktora çalışmalarına başladığında İngilizce iletişim ve akademik uyum güçlüğü çekti. Johns Hopkins’ten ayrılıp Savur’a döndü; İngilizcesini geliştirerek 1973’te Dallas’taki Texas Üniversitesi’nde araştırmasına devam etti.',
    educationPath:
      'İstanbul Üniversitesi Tıp Fakültesi’nden 1969’da mezun oldu. Doktora eğitimini University of Texas at Dallas’ta tamamladı, ardından Yale’de doktora sonrası araştırma yaptı ve 1982’de University of North Carolina’ya katıldı.',
    contribution:
      'Bakterilerde DNA hasarının onarımını inceleyerek nükleotid eksizyon onarımı mekanizmalarının anlaşılmasına katkı sundu. 2015 Nobel Kimya Ödülü’nü Tomas Lindahl ve Paul Modrich ile paylaştı.',
    sourceNote:
      '2015 Nobel Kimya Ödülü, DNA onarımının mekanistik çalışmaları gerekçesiyle üç araştırmacı arasında paylaşılmıştır.',
    quote: 'Başarı zekâdan çok, vazgeçmeden çalışmaya ve merakını canlı tutmaya dayanır.',
  },
  {
    id: 'cahit-arf',
    order: '03 / 08',
    name: 'Cahit Arf',
    years: '1910–1997',
    field: 'Matematik • Cebirsel sayı kuramı',
    category: 'matematik-tarih',
    image: '/scientists/cahit-arf.jpg',
    portraitSource: 'Türk Matematik Derneği biyografi görseli',
    summary:
      'Cebir ve sayı kuramına katkılarıyla dünya matematik literatüründe yer edinmiş Türk matematikçidir. Ailesi Balkan Savaşı sırasında Selanik’ten İstanbul’a göç etti; çocukluğunda ailesiyle farklı şehirlere taşındı.',
    struggle:
      'Fransa’da lise öğrenimi görürken ailesinin maddi imkânlarının tükenmesi üzerine Türkiye’ye döndü. Daha sonra Millî Eğitim Bakanlığı bursuyla Paris’te eğitimini sürdürdü.',
    educationPath:
      'École Normale Supérieure’de eğitimini tamamladı. Türkiye’de öğretmenlik ve üniversite görevleri üstlendi; Göttingen’de Helmut Hasse danışmanlığında doktorasını yaptı. 1967’de ODTÜ’ye katıldı ve TÜBİTAK’ın kuruluşuna katkıda bulundu.',
    contribution:
      'Bugün Hasse–Arf teoremi olarak bilinen sonuç doktora çalışmasında yer alır. Arf değişmezi, karakteristiği 2 olan cisimlerde ikinci dereceden formların sınıflandırılmasına katkı verdi.',
    sourceNote:
      'Kaynaklar eğitim yolunun aile bütçesi ve burs koşullarıyla kesintiye uğradığını gösterir.',
    quote: 'Matematik sadece hesap yapmak değil, evrendeki düzeni anlamaya çalışmaktır.',
  },
  {
    id: 'muazzez-ilmiye-cig',
    order: '04 / 08',
    name: 'Muazzez İlmiye Çığ',
    years: '1914–2024',
    field: 'Sümeroloji • Çivi yazılı belgeler',
    category: 'matematik-tarih',
    image: '/scientists/muazzez-ilmiye-cig.jpg',
    portraitSource: 'Anadolu Ajansı fotoğrafı',
    summary:
      'Sümer, Akad ve Hitit çivi yazılı belgeleri üzerinde çalışan Sümerolog, müzeci ve yazardır. Öğretmen okulundan sonra bir süre öğretmenlik yaptı.',
    struggle:
      'Öğretmen maaşını ailesine verdiği için üniversiteye gitme kararı aile bütçesini doğrudan etkiliyordu. Arkadaşının teşviki ve ailesinin desteğiyle Ankara’da üniversite eğitimine başladı.',
    educationPath:
      'Ankara Üniversitesi Dil ve Tarih-Coğrafya Fakültesi’nden 1940’ta mezun oldu ve İstanbul Arkeoloji Müzeleri’nin Eski Şark Eserleri Müzesi’nde çivi yazılı belgeler arşivinde çalışmaya başladı.',
    contribution:
      'Sümer, Akad ve Hitit tabletlerinin temizlenmesi, tasnifi ve kataloglanmasına meslektaşlarıyla birlikte katkıda bulundu. Samuel Noah Kramer’in eserini Türkçeye çevirdi ve eski uygarlıklar üzerine kitaplar yazdı.',
    sourceNote:
      'Arşiv ve tablet kataloglama çalışmaları ekip emeğiyle yürütülen kapsamlı bir bilimsel süreçtir.',
    quote: 'Geçmişi bilmeyen toplumlar, geleceğin rotasını sağlam çizemez.',
  },
  {
    id: 'remziye-hisar',
    order: '05 / 08',
    name: 'Remziye Hisar',
    years: '1902–1992',
    field: 'Kimya • Bilim eğitimi',
    category: 'fen',
    image: '/scientists/remziye-hisar.jpg',
    portraitSource: 'BinYaprak biyografi görseli',
    summary:
      'Türkiye’de kimya eğitimi ve öğretiminde öncü olmuş kadın bilim insanlarından biridir. Yükseköğrenim gördüğü dönemde kadınların eğitim ve meslek yaşamındaki toplumsal engellerle karşılaştı.',
    struggle:
      'Paris’te eğitimini sürdürürken matematik altyapısını kendi çabasıyla tamamlamaya çalıştı ve burs desteğinden yararlandı. Doktora hedefiyle çalıştı ancak doktora derecesini tamamlamadan Türkiye’ye döndü.',
    educationPath:
      'Darülfünun’da fen eğitimi aldı. 1924’te Paris’e giderek Sorbonne Fen Fakültesi’nde uygulamalı kimya, genel kimya ve biyokimya sertifikalarını tamamladı; 1928’de kimya lisansı aldı.',
    contribution:
      'Türkiye’de çeşitli kurumlarda görev yaptı ve öğrenciler yetiştirdi. TÜBİTAK biyografisi, fosfatla ilgili çalışması nedeniyle 1955’te Fransa’nın Akademi Nişanı’na layık görüldüğünü bildirir.',
    sourceNote:
      'Akademik arşivler 1928’de Sorbonne Fen Fakültesi’nden kimya lisansı aldığını doğrular; doktora unvanı iddiası arşivle uyuşmamaktadır.',
    quote: 'Bilimin ışığı, kapıların zorlandığı yerde daha parlak yanar.',
  },
  {
    id: 'canan-dagdeviren',
    order: '06 / 08',
    name: 'Canan Dağdeviren',
    years: 'd. 1985',
    field: 'Malzeme bilimi • Biyomedikal mühendisliği',
    category: 'fen',
    image: '/scientists/canan-dagdeviren.jpg',
    portraitSource: 'MIT Media Lab portresi',
    summary:
      'Malzeme bilimi ve mühendisliği alanında çalışan, vücuda uyumlu esnek biyomedikal cihazlar üzerine araştırmalar yürüten bilim insanıdır.',
    struggle:
      'Teyzesinin meme kanserinden kaybı, giyilebilir ultrason yaması fikrine ilham kaynağı oldu. Kurumsal biyografilerde eğitim veya kariyerinde özel bir engel doğrulanmasa da, kişisel kaybını toplumsal fayda üreten bir araştırmaya dönüştürdü.',
    educationPath:
      'Illinois Urbana–Champaign’de malzeme bilimi ve mühendisliği doktorasını 2014’te tamamladı. Harvard Society of Fellows’ta Junior Fellow olarak çalıştı, MIT’de doktora sonrası araştırma yaptı ve 2017’de MIT Media Lab’e katıldı.',
    contribution:
      'Esnek piezoelektrik sistemler ve giyilebilir sensörlerle vücut hareketlerinden enerji toplama, yumuşak dokuları ölçme ve sağlık verilerini izleme üzerine araştırma prototipleri geliştiriyor.',
    sourceNote:
      'Geliştirilen cihazlar araştırma prototipleridir; doğrudan klinik kullanımda kesinleşmiş ticari ürünler olarak sunulmamalıdır.',
    quote: 'Merak ettiğin bir sorunun peşinden gitmek, insanlığa yeni bir kapı aralayabilir.',
  },
  {
    id: 'mufide-kuley',
    order: '07 / 08',
    name: 'Müfide Küley',
    years: '1899–1995',
    field: 'İç hastalıkları • Akademik tıp',
    category: 'tip',
    image: '/scientists/mufide-kuley.jpg',
    portraitSource: 'BinYaprak biyografi görseli',
    summary:
      'Fatma Müfide Kâzım Küley, Türkiye’de akademik kariyer yapan ilk kadın hekimlerden ve Cumhuriyet döneminin ilk klinisyen kadın profesörlerinden biriydi.',
    struggle:
      'Kadınların tıp fakültesinde eğitim almasının tartışmalı olduğu dönemde öğretim üyelerinden cinsiyetçi ve caydırıcı yanıtlar aldı. Buna rağmen yılmadı; önce Fen Fakültesi’nde biyoloji eğitimi aldı, ardından 1922’de tıp eğitimine başladı.',
    educationPath:
      '1928’de ilk altı kadın tıp fakültesi mezunu arasında yer aldı. İstanbul Üniversitesi’nde ve Haydarpaşa Numune Hastanesi’nde iç hastalıkları alanında görev yaptı; 1942’de doçent oldu ve profesörlüğe yükseldi.',
    contribution:
      'Klinik tıp ve tıp eğitimine katkıda bulundu; zehirlenmeler ve diyetle tedavi üzerine kitaplar yayımladı. EKG’de göğüs derivasyonları üzerine çalışması akademik yükselişinde etkili oldu.',
    sourceNote:
      'Arşiv temelli güncel çalışmalar ve Bilim Akademisi kayıtları 1899–1995 tarihlerini desteklemektedir.',
    quote: 'Bir engeli aşmanın en güçlü yolu, bilgide ve meslekte yetkinleşmektir.',
  },
  {
    id: 'turkan-saylan',
    order: '08 / 08',
    name: 'Türkan Saylan',
    years: '1935–2009',
    field: 'Tıp • Dermatoloji • Lepra araştırmaları',
    category: 'tip',
    image: '/scientists/turkan-saylan.jpg',
    portraitSource: 'Meer biyografi portresi',
    summary:
      'Dermatolog, akademisyen ve lepra alanında klinik araştırma ile halk sağlığını bir araya getiren Türk hekimdir.',
    struggle:
      'Kadın hekimlerin ve dermatologların sayıca çok az olduğu bir dönemde öncü kadın dermatologlardan biri olarak çalıştı; bilimsel hekimliği toplum sağlığı ve eğitimle buluşturdu.',
    educationPath:
      'İstanbul Üniversitesi Tıp Fakültesi’nden 1963’te mezun oldu. Dermatoloji ve zührevi hastalıklar alanında uzmanlaştı; 1972’de doçent, 1977’de profesör oldu.',
    contribution:
      '1976’da Lepra ile Savaş Derneği’ni kurdu ve İstanbul Üniversitesi Lepra Araştırma Merkezi’nin kurulmasına öncülük etti. Dünya Sağlık Örgütü’ne danışmanlık yaptı ve 1986’da Uluslararası Gandhi Ödülü’nü aldı.',
    sourceNote:
      'Kaynaklar doğrultusunda Türkiye’nin ilk kadın dermatologlarından biri olarak anılır.',
    quote: 'Her öğrencinin eğitim hakkına erişmesi, bir ülkenin yarınını kurtarır.',
  },
];

const EDUCATION_PILLARS = [
  {
    icon: Microscope,
    title: 'Bilimsel ve Teknolojik Üretim',
    desc: 'Eğitimli toplumlar yalnızca teknoloji tüketen değil; soru soran, deney yapan, yazılım ve bilim üreten bir yapı kurar.',
    accent: 'from-indigo-500/20 to-blue-500/10 border-indigo-400/25 text-indigo-300',
  },
  {
    icon: TrendingUp,
    title: 'Ekonomik Bağımsızlık ve Refah',
    desc: 'Nitelikli insan kaynağı yüksek katma değerli üretim demektir. Bilgiye yatırım yapan toplumlar krizlere karşı daha dirençlidir.',
    accent: 'from-emerald-500/20 to-teal-500/10 border-emerald-400/25 text-emerald-300',
  },
  {
    icon: Scale,
    title: 'Eleştirel Akıl ve Toplumsal Huzur',
    desc: 'Okuyan, araştıran ve kanıta dayalı düşünen bireyler; önyargılara ve bilgi kirliliğine karşı toplumun en güçlü kalkanıdır.',
    accent: 'from-amber-500/20 to-orange-500/10 border-amber-400/25 text-amber-300',
  },
  {
    icon: Compass,
    title: 'Fırsat Eşitliği ve Gelecek İnşası',
    desc: 'Eğitim, doğduğun şartların sınırlarını aşmanı sağlar. Bir köy okulundan Nobel kürsüsüne uzanan yolun anahtarı bilgidir.',
    accent: 'from-violet-500/20 to-fuchsia-500/10 border-violet-400/25 text-violet-300',
  },
];

const WORLD_STAGE_COMPARISONS = [
  {
    topic: 'Ekonomi ve Teknoloji',
    educated: 'Patent, yapay zekâ, ilaç ve mühendislik ihraç eder; küresel değer zincirinin zirvesinde yer alır.',
    uneducated: 'Hammadde satıp işlenmiş teknolojiyi yüksek bedelle geri alır; dışa bağımlılığı artar.',
  },
  {
    topic: 'Küresel Karar Alma Gücü',
    educated: 'Uluslararası standartları, bilimsel normları ve geleceğin kurallarını belirleyen masalarda söz sahibi olur.',
    uneducated: 'Başkalarının belirlediği ekonomik ve teknolojik kurallara uyum sağlamak zorunda kalır.',
  },
  {
    topic: 'Kriz ve Felaket Yönetimi',
    educated: 'Salgın, iklim veya ekonomik sarsıntılarda veriyle, planlamayla ve kendi uzmanlarıyla hızlı çözüm üretir.',
    uneducated: 'Bilgi eksikliği nedeniyle hurafelere, paniğe ve dış yardıma bağımlı kırılgan bir yapıya sürüklenir.',
  },
  {
    topic: 'Gençlik ve Beyin Gücü',
    educated: 'Kendi gençlerine laboratuvar, araştırma ortamı ve umut sunarak yeteneklerini geleceğe taşır.',
    uneducated: 'Genç potansiyelini değerlendiremediği için beyin göçü yaşar ve üretkenliğini kaybeder.',
  },
];

export default function BilimYolundaPage() {
  const navigate = useNavigate();
  const shouldReduceMotion = useReducedMotion();
  const profile = useStudentStore((s) => s.profile);
  const addNotification = useNotificationStore((s) => s.addNotification);
  const [portalVisible, setPortalVisible] = useState(!shouldReduceMotion);
  const [filter, setFilter] = useState<'all' | Scientist['category']>('all');
  const [selectedScientist, setSelectedScientist] = useState<Scientist | null>(null);
  const [secretBadgeToast, setSecretBadgeToast] = useState(false);
  const [activePlanetIndex, setActivePlanetIndex] = useState(0);
  const [planetHudOpen, setPlanetHudOpen] = useState(true);

  const { scrollYProgress } = useScroll();
  useMotionValueEvent(scrollYProgress, 'change', (latest) => {
    const idx = Math.min(
      CELESTIAL_BODIES.length - 1,
      Math.max(0, Math.floor(latest * CELESTIAL_BODIES.length))
    );
    if (idx !== activePlanetIndex) {
      setActivePlanetIndex(idx);
    }
  });

  const activePlanet = CELESTIAL_BODIES[activePlanetIndex] ?? CELESTIAL_BODIES[0];

  useEffect(() => {
    if (shouldReduceMotion) {
      setPortalVisible(false);
      return;
    }
    const timer = window.setTimeout(() => setPortalVisible(false), 560);
    return () => window.clearTimeout(timer);
  }, [shouldReduceMotion]);

  const handleOpenScientist = async (scientist: Scientist) => {
    setSelectedScientist(scientist);
    if (!profile?.id) return;
    try {
      const badge = await awardSpecialBadge(profile.id, 'bilim-kasifi');
      if (badge) {
        await gamificationService.awardXP(profile.id, 100, 'bonus', 'Gizli Bilim Kaşifi başarımı!');
        addNotification({
          type: 'badge',
          title: 'Gizli Başarım Açıldı!',
          body: `${badge.name} (+100 XP)`,
          icon: badge.icon,
        });
        setSecretBadgeToast(true);
        window.setTimeout(() => setSecretBadgeToast(false), 5000);
      }
    } catch {
      /* ignore */
    }
  };

  const filteredScientists =
    filter === 'all' ? SCIENTISTS : SCIENTISTS.filter((s) => s.category === filter);

  return (
    <>
      <AnimatePresence>
        {portalVisible && (
          <motion.div
            key="bilim-portal-curtain"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 1.06 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-[#060913]"
          >
            <motion.div
              initial={{ scale: 0.5, opacity: 0.25 }}
              animate={{ scale: 1.9, opacity: 0.9 }}
              transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
              className="pointer-events-none absolute h-72 w-72 rounded-full bg-gradient-to-tr from-indigo-500/35 via-cyan-400/25 to-amber-300/30 blur-3xl"
            />
            <motion.div
              initial={{ scale: 0.75, opacity: 0 }}
              animate={{ scale: 1.05, opacity: 1 }}
              exit={{ scale: 1.2, opacity: 0 }}
              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
              className="relative flex flex-col items-center gap-4"
            >
              <div className="relative rounded-2xl border border-white/15 bg-white/5 p-3 shadow-2xl shadow-indigo-500/30 backdrop-blur-md">
                <img
                  src="/app-icon.png"
                  alt="LGS Rota"
                  className="h-14 w-14 rounded-xl object-contain"
                />
              </div>
              <p className="bg-gradient-to-r from-indigo-200 via-cyan-200 to-amber-200 bg-clip-text text-sm font-bold tracking-widest text-transparent uppercase">
                Bilgiyle Aydınlanan Gelecek...
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {secretBadgeToast && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -16, scale: 0.95 }}
            className="fixed top-20 right-4 z-[60] flex items-center gap-3 rounded-2xl border border-amber-400/40 bg-[#0D1322]/95 px-4 py-3 shadow-2xl shadow-amber-500/20 backdrop-blur-xl sm:right-6"
          >
            <span className="text-2xl">🔭</span>
            <div>
              <div className="text-xs font-bold tracking-wide text-amber-300 uppercase">
                Gizli Başarım Açıldı!
              </div>
              <div className="text-sm font-bold text-white">
                Bilim Kaşifi <span className="text-emerald-300">(+100 XP)</span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.div
        initial={shouldReduceMotion ? false : { opacity: 0, scale: 0.985, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.65, delay: shouldReduceMotion ? 0 : 0.18, ease: [0.22, 1, 0.36, 1] }}
        className="min-h-screen bg-[#070B14] text-slate-100 selection:bg-indigo-500/30 selection:text-white"
      >
      {/* Ambient Nebula Glows + Realistic Twinkling & Shooting Stars + 3D Solar System */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div className="absolute -top-40 -left-32 h-[28rem] w-[28rem] rounded-full bg-indigo-600/15 blur-[120px]" />
        <div className="absolute top-1/3 -right-32 h-[26rem] w-[26rem] rounded-full bg-cyan-500/10 blur-[120px]" />
        <div className="absolute bottom-0 left-1/3 h-[22rem] w-[22rem] rounded-full bg-amber-500/10 blur-[120px]" />
      </div>
      <RealisticStarfieldCanvas />
      <Suspense fallback={null}>
        <SolarSystem3D activeIndex={activePlanetIndex} />
      </Suspense>

      {/* Scroll-Synced Floating Planet Info HUD */}
      <div className="fixed right-4 bottom-4 left-4 z-30 sm:right-6 sm:bottom-6 sm:left-auto sm:w-80">
        {planetHudOpen ? (
          <motion.div
            key={activePlanet.id}
            initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="rounded-2xl border border-white/15 bg-[#0A1020]/82 p-4 shadow-2xl shadow-black/50 backdrop-blur-xl"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: activePlanet.accentColor }}
                  />
                  <span className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                    {activePlanet.order} • {activePlanet.category}
                  </span>
                </div>
                <h4 className="mt-1 text-base font-extrabold text-white">{activePlanet.name}</h4>
              </div>
              <button
                type="button"
                onClick={() => setPlanetHudOpen(false)}
                className="rounded-lg border border-white/10 bg-white/5 px-2 py-1 text-[10px] font-semibold text-slate-400 transition hover:bg-white/10 hover:text-white"
              >
                Gizle
              </button>
            </div>

            <div className="mt-2 flex flex-wrap gap-2 text-[11px] text-slate-300">
              <span className="rounded-md bg-white/5 px-2 py-0.5">
                Uzaklık: <strong className="text-white">{activePlanet.distance}</strong>
              </span>
              <span className="rounded-md bg-white/5 px-2 py-0.5">
                Çap: <strong className="text-white">{activePlanet.diameter}</strong>
              </span>
            </div>

            <p className="mt-2.5 text-xs leading-relaxed text-slate-300">{activePlanet.fact}</p>

            <div className="mt-3 flex items-center justify-between gap-1 pt-1">
              {CELESTIAL_BODIES.map((body, idx) => (
                <button
                  key={body.id}
                  type="button"
                  onClick={() => setActivePlanetIndex(idx)}
                  aria-label={body.name}
                  title={body.name}
                  className={`h-1.5 flex-1 rounded-full transition-all ${
                    idx === activePlanetIndex
                      ? 'bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.8)]'
                      : 'bg-white/15 hover:bg-white/30'
                  }`}
                />
              ))}
            </div>
          </motion.div>
        ) : (
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setPlanetHudOpen(true)}
              className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-[#0A1020]/85 px-3.5 py-2 text-xs font-bold text-slate-200 shadow-lg backdrop-blur-xl transition hover:border-cyan-400/40 hover:text-white"
            >
              <Globe2 className="h-3.5 w-3.5 text-cyan-300" />
              {activePlanet.name}
            </button>
          </div>
        )}
      </div>

      {/* Top Glass Header */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#070B14]/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigate('/home')}
              className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:border-indigo-400/50 hover:bg-indigo-500/15 hover:text-white sm:text-sm"
            >
              <ArrowLeft className="h-4 w-4" />
              Uygulamaya Dön
            </button>
            <div className="hidden items-center gap-2 sm:flex">
              <img src="/app-icon.png" alt="LGS Rota" className="h-7 w-7 rounded-lg object-contain" />
              <span className="text-sm font-bold tracking-tight text-white">Bilim &amp; Eğitim Rotası</span>
            </div>
          </div>

          <nav className="hidden items-center gap-1.5 md:flex">
            <a
              href="#egitimin-etkisi"
              className="rounded-lg px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-white/5 hover:text-white"
            >
              Eğitimin Etkisi
            </a>
            <a
              href="#dunya-sahnesi"
              className="rounded-lg px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-white/5 hover:text-white"
            >
              Dünya Sahnesi
            </a>
            <a
              href="#bilim-insanlari"
              className="rounded-lg px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-white/5 hover:text-white"
            >
              Türk Bilim İnsanları
            </a>
            <a
              href="#burslar"
              className="rounded-lg px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-white/5 hover:text-white"
            >
              Burslar
            </a>
          </nav>
        </div>
      </header>

      <main className="relative z-10">
        {/* HERO SECTION */}
        <section className="mx-auto max-w-7xl px-4 pt-12 pb-16 sm:px-6 sm:pt-16 sm:pb-20 lg:px-8">
          <div className="mx-auto max-w-4xl text-center">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-amber-400/30 bg-amber-500/10 px-4 py-1.5 text-xs font-semibold tracking-wide text-amber-300">
              <Sparkles className="h-3.5 w-3.5" />
              GİZLİ İLHAM KÖŞESİ • BİLGİYLE GÜÇLENEN GELECEK
            </div>

            <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl lg:leading-[1.12]">
              Eğitim Bir Sınavdan Fazlasıdır:{' '}
              <span className="bg-gradient-to-r from-indigo-300 via-cyan-300 to-amber-200 bg-clip-text text-transparent">
                Bir Toplumun Kaderini Değiştirir
              </span>
            </h1>

            <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
              Bugün masanın başında çözdüğün her soru, anlamaya çalıştığın her kavram seni sadece bir
              liseye değil; düşünen, üreten ve dünyaya yön veren güçlü bir toplumun parçası olmaya
              hazırlıyor.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <a
                href="#bilim-insanlari"
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 to-cyan-500 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-500/25 transition hover:brightness-110"
              >
                Zorlukları Aşan Bilim İnsanlarını Tanı
                <ArrowRight className="h-4 w-4" />
              </a>
              <a
                href="#egitimin-etkisi"
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-5 py-3 text-sm font-semibold text-slate-200 transition hover:bg-white/10"
              >
                Eğitim Neden Belirleyicidir?
              </a>
            </div>
          </div>

          {/* Highlight Metrics Bar */}
          <div className="mt-14 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
            {[
              { label: 'Bilim İnsanı Hikâyesi', value: '8 Öncü İsim', icon: GraduationCap },
              { label: 'Ortak Payda', value: 'Azim & Merak', icon: Lightbulb },
              { label: 'Toplumsal Güç', value: 'Bilgi Üretimi', icon: Cpu },
              { label: 'Küresel Konum', value: 'Bağımsız Gelecek', icon: Globe2 },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.label}
                  className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 backdrop-blur-sm sm:p-5"
                >
                  <Icon className="mb-2.5 h-5 w-5 text-cyan-300" />
                  <div className="text-sm font-bold text-white sm:text-base">{item.value}</div>
                  <div className="mt-0.5 text-xs text-slate-400">{item.label}</div>
                </div>
              );
            })}
          </div>
        </section>

        {/* SECTION 1: EĞİTİMİN TOPLUMA ETKİSİ */}
        <section
          id="egitimin-etkisi"
          className="border-t border-white/10 bg-white/[0.015] py-16 sm:py-20"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 text-xs font-bold tracking-wider text-indigo-300 uppercase">
                <BookOpen className="h-4 w-4" />
                Eğitimin Topluma Etkisi
              </div>
              <h2 className="mt-2 text-2xl font-extrabold text-white sm:text-3xl lg:text-4xl">
                Nitelikli Eğitim Bir Ülkeyi Nasıl Dönüştürür?
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-300 sm:text-base">
                Tarih boyunca yeraltı zenginlikleri değil, iyi yetişmiş insan gücü milletleri ileri
                taşımıştır. Eğitim; bireyin potansiyelini toplumun ortak refahına dönüştüren en büyük
                kaldıraçtır.
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {EDUCATION_PILLARS.map((pillar, idx) => {
                const Icon = pillar.icon;
                return (
                  <motion.div
                    key={pillar.title}
                    initial={shouldReduceMotion ? false : { opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.15 }}
                    transition={{ duration: 0.45, delay: shouldReduceMotion ? 0 : idx * 0.08 }}
                    className="group relative overflow-hidden rounded-2xl border border-white/10 bg-[#0D1322] p-6 transition duration-300 hover:-translate-y-1.5 hover:border-indigo-400/35 hover:shadow-xl hover:shadow-indigo-500/10"
                  >
                    <div className="pointer-events-none absolute -inset-px rounded-2xl bg-gradient-to-br from-white/10 via-transparent to-transparent opacity-0 transition duration-300 group-hover:opacity-100" />
                    <div
                      className={`mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl border bg-gradient-to-br ${pillar.accent}`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="text-base font-bold text-white">{pillar.title}</h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-slate-400">{pillar.desc}</p>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </section>

        {/* SECTION 2: EĞİTİMSİZ TOPLUMLARIN DÜNYA SAHNESİNDEKİ ROLLERİ */}
        <section id="dunya-sahnesi" className="border-t border-white/10 py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
              <div className="max-w-2xl">
                <div className="inline-flex items-center gap-2 text-xs font-bold tracking-wider text-rose-300 uppercase">
                  <ShieldAlert className="h-4 w-4" />
                  Dünya Sahnesinde Eğitim Farkı
                </div>
                <h2 className="mt-2 text-2xl font-extrabold text-white sm:text-3xl lg:text-4xl">
                  Eğitimsiz Toplumlar Neden Başkalarının Gölgesinde Kalır?
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-slate-300 sm:text-base">
                  Bilgi üretmeyen toplumlar dünya sahnesinde özne değil, nesne hâline gelir. Eğitimden
                  uzaklaşan ülkeler kendi kaynaklarını bile işleyemezken, bilgiye yatırım yapanlar
                  çağın yönünü belirler.
                </p>
              </div>
              <div className="rounded-2xl border border-amber-400/25 bg-amber-500/10 px-5 py-3.5 text-xs leading-relaxed text-amber-200 sm:max-w-sm">
                <strong>Unutma:</strong> Güçlü bir ülke, yalnızca yüksek binalarla değil; sınıflarında
                merakla soru soran, araştıran ve üreten gençlerle kurulur.
              </div>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-2">
              {WORLD_STAGE_COMPARISONS.map((row, idx) => (
                <motion.div
                  key={row.topic}
                  initial={shouldReduceMotion ? false : { opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{ duration: 0.45, delay: shouldReduceMotion ? 0 : idx * 0.08 }}
                  className="rounded-2xl border border-white/10 bg-[#0D1322] p-5 transition hover:border-cyan-400/25 sm:p-6"
                >
                  <div className="mb-4 text-sm font-bold tracking-wide text-cyan-300 uppercase">
                    {row.topic}
                  </div>
                  <div className="space-y-3">
                    <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-3.5">
                      <div className="text-[11px] font-bold tracking-wider text-emerald-300 uppercase">
                        Bilgi Üreten Toplumlar
                      </div>
                      <p className="mt-1 text-sm leading-relaxed text-slate-200">{row.educated}</p>
                    </div>
                    <div className="rounded-xl border border-rose-500/20 bg-rose-500/5 p-3.5">
                      <div className="text-[11px] font-bold tracking-wider text-rose-300 uppercase">
                        Eğitimden Uzak Kalan Toplumlar
                      </div>
                      <p className="mt-1 text-sm leading-relaxed text-slate-300">{row.uneducated}</p>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>

            <EducationImpactSimulator />
          </div>
        </section>

        {/* SECTION 3: ZOR ŞARTLARDA OKUMUŞ TÜRK BİLİM İNSANLARI */}
        <section
          id="bilim-insanlari"
          className="border-t border-white/10 bg-white/[0.015] py-16 sm:py-20"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
              <div className="max-w-2xl">
                <div className="inline-flex items-center gap-2 text-xs font-bold tracking-wider text-amber-300 uppercase">
                  <Award className="h-4 w-4" />
                  Gerçek İlham Hikâyeleri
                </div>
                <h2 className="mt-2 text-2xl font-extrabold text-white sm:text-3xl lg:text-4xl">
                  Zor Şartlarda Okumuş Türk Bilim İnsanları
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-slate-300 sm:text-base">
                  Maddi imkânsızlıklara, dil engellerine veya dönemin toplumsal önyargılarına rağmen
                  bilimden vazgeçmeyen 8 öncü isim. Detaylı biyografi ve kaynak notları için kartlara
                  tıklayabilirsin.
                </p>
              </div>

              {/* Filter Pills */}
              <div className="flex flex-wrap gap-2">
                {[
                  { id: 'all', label: 'Tümü (8)' },
                  { id: 'fen', label: 'Fen & Mühendislik' },
                  { id: 'tip', label: 'Tıp & Biyoloji' },
                  { id: 'matematik-tarih', label: 'Matematik & Tarih' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFilter(tab.id as typeof filter)}
                    className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                      filter === tab.id
                        ? 'bg-indigo-500 text-white shadow-md shadow-indigo-500/25'
                        : 'border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Atatürk Featured Center Frame */}
            <motion.div
              initial={shouldReduceMotion ? false : { opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
              className="mx-auto mt-10 max-w-4xl"
            >
              <div className="relative overflow-hidden rounded-3xl border border-amber-400/35 bg-gradient-to-br from-amber-500/[0.09] via-[#0D1322] to-indigo-500/[0.08] p-6 shadow-2xl shadow-amber-500/10 sm:p-8">
                <div className="pointer-events-none absolute -top-24 -right-24 h-56 w-56 rounded-full bg-amber-400/10 blur-3xl" />
                <div className="relative flex flex-col items-center gap-6 md:flex-row md:gap-8">
                  <div className="w-44 shrink-0 overflow-hidden rounded-2xl border-2 border-amber-400/45 bg-slate-900 shadow-lg shadow-black/40 sm:w-48">
                    <img
                      src="/scientists/ataturk.jpg"
                      alt="Mustafa Kemal Atatürk"
                      className="aspect-[3/4] w-full object-cover object-top"
                    />
                  </div>
                  <div className="flex-1 text-center md:text-left">
                    <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/30 bg-amber-500/15 px-3 py-1 text-[11px] font-bold tracking-wider text-amber-300 uppercase">
                      Cumhuriyetin Kurucusu • Başöğretmen
                    </div>
                    <h3 className="mt-3 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                      Mustafa Kemal Atatürk{' '}
                      <span className="text-base font-semibold text-amber-300/90">(1881–1938)</span>
                    </h3>
                    <blockquote className="mt-3 border-amber-400/70 text-base font-semibold italic text-amber-100 md:border-l-2 md:pl-4 sm:text-lg">
                      “Hayatta en hakiki mürşit ilimdir, fendir.”
                    </blockquote>
                    <p className="mt-3 text-sm leading-relaxed text-slate-300">
                      Aklı ve bilimi çağdaş toplumun temeli kabul eden Atatürk; gençlerin özgür
                      düşünceyle yetişmesi ve Türkiye’nin bilim sahnesinde yerini alması için eğitim
                      seferberliğinin öncüsü oldu. Aşağıdaki her bilim insanı, bu aydınlanma
                      vizyonunun birer meyvesidir.
                    </p>
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Scientists Grid */}
            <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {filteredScientists.map((scientist, idx) => (
                <motion.article
                  key={scientist.id}
                  initial={shouldReduceMotion ? false : { opacity: 0, y: 22 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.1 }}
                  transition={{ duration: 0.4, delay: shouldReduceMotion ? 0 : (idx % 4) * 0.07 }}
                  onClick={() => handleOpenScientist(scientist)}
                  className="group relative flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#0D1322] transition duration-300 hover:-translate-y-2 hover:border-indigo-400/45 hover:shadow-2xl hover:shadow-indigo-500/15"
                >
                  <div className="pointer-events-none absolute -inset-px z-10 rounded-2xl bg-gradient-to-br from-indigo-400/15 via-transparent to-cyan-400/10 opacity-0 transition duration-300 group-hover:opacity-100" />
                  <div className="relative aspect-[4/4.3] overflow-hidden bg-slate-900">
                    <img
                      src={scientist.image}
                      alt={scientist.name}
                      loading="lazy"
                      className="h-full w-full object-cover object-top transition duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0D1322] via-transparent to-black/30" />
                    <span className="absolute top-3 left-3 rounded-lg border border-white/15 bg-black/50 px-2.5 py-1 text-[11px] font-bold text-amber-300 backdrop-blur-md">
                      {scientist.order}
                    </span>
                    <span className="absolute right-3 bottom-2.5 rounded-md bg-black/60 px-2 py-0.5 text-[10px] text-slate-300 backdrop-blur-sm">
                      {scientist.years}
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col p-5">
                    <h3 className="text-lg font-extrabold text-white transition group-hover:text-indigo-300">
                      {scientist.name}
                    </h3>
                    <p className="mt-1 text-xs font-medium text-cyan-300">{scientist.field}</p>

                    <div className="mt-3 rounded-xl border border-amber-500/15 bg-amber-500/5 p-3">
                      <div className="text-[10px] font-bold tracking-wider text-amber-300 uppercase">
                        Karşılaştığı Zorluk
                      </div>
                      <p className="mt-1 line-clamp-3 text-xs leading-relaxed text-slate-300">
                        {scientist.struggle}
                      </p>
                    </div>

                    <div className="mt-auto pt-4">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-300 transition group-hover:gap-2.5">
                        Hayat Hikâyesini Oku
                        <ArrowRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </div>
                </motion.article>
              ))}
            </div>
          </div>
        </section>

        {/* SECTION 3.5: SENİN BİLİM ROTAN HANGİSİ? */}
        <ScienceRouteQuiz
          scientists={SCIENTISTS.map((s) => ({
            id: s.id,
            name: s.name,
            field: s.field,
            image: s.image,
            reason: s.quote,
          }))}
          onOpenScientist={(id) => {
            const found = SCIENTISTS.find((s) => s.id === id);
            if (found) handleOpenScientist(found);
          }}
        />

        {/* SECTION 3.6: EĞİTİM DESTEKLERİ & BURSLAR */}
        <ScholarshipsSection />

        {/* SECTION 4: CLOSING MOTIVATION CTA */}
        <section className="border-t border-white/10 py-16 sm:py-20">
          <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
            <div className="relative overflow-hidden rounded-3xl border border-indigo-400/25 bg-gradient-to-br from-indigo-950/80 via-[#0F172A] to-cyan-950/60 p-8 text-center shadow-2xl sm:p-12">
              <div className="mx-auto max-w-2xl">
                <h2 className="text-2xl font-extrabold text-white sm:text-3xl">
                  Sıradaki Hikâye Senin Olabilir
                </h2>
                <p className="mt-4 text-sm leading-relaxed text-slate-300 sm:text-base">
                  Bu listedeki her bilim insanı da bir gün senin yaşındaydı. Onları farklı kılan
                  kusursuz şartlara sahip olmaları değil; zorluklar karşısında öğrenmeye devam
                  etmeleriydi. Bugün attığın her adım, yarının güçlü Türkiye’sini ve dünyasını inşa
                  ediyor.
                </p>
                <div className="mt-7 flex flex-wrap justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => navigate('/home')}
                    className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-bold text-slate-900 transition hover:bg-slate-100"
                  >
                    Çalışmaya Devam Et
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* SCIENTIST DETAIL MODAL */}
      {selectedScientist && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
          onClick={() => setSelectedScientist(null)}
        >
          <div
            className="relative max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-3xl border border-white/15 bg-[#0D1322] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setSelectedScientist(null)}
              aria-label="Kapat"
              className="sticky top-4 float-right z-10 m-4 rounded-full border border-white/15 bg-black/50 p-2 text-slate-300 transition hover:bg-white/15 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="grid grid-cols-1 gap-6 p-6 sm:grid-cols-[220px_1fr] sm:p-8">
              <div>
                <div className="overflow-hidden rounded-2xl border border-white/15 bg-slate-900">
                  <img
                    src={selectedScientist.image}
                    alt={selectedScientist.name}
                    className="aspect-[3/4] w-full object-cover object-top"
                  />
                </div>
                <p className="mt-2 text-center text-[11px] text-slate-400">
                  Portre: {selectedScientist.portraitSource}
                </p>
              </div>

              <div className="space-y-4">
                <div>
                  <span className="rounded-md bg-amber-500/15 px-2.5 py-1 text-xs font-bold text-amber-300">
                    {selectedScientist.order} • {selectedScientist.years}
                  </span>
                  <h3 className="mt-2.5 text-2xl font-extrabold text-white">
                    {selectedScientist.name}
                  </h3>
                  <p className="text-sm font-medium text-cyan-300">{selectedScientist.field}</p>
                </div>

                <p className="text-sm leading-relaxed text-slate-300">
                  {selectedScientist.summary}
                </p>

                <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-3.5">
                  <div className="text-xs font-bold text-amber-300 uppercase">Zorluklar</div>
                  <p className="mt-1 text-sm leading-relaxed text-slate-200">
                    {selectedScientist.struggle}
                  </p>
                </div>

                <div>
                  <div className="text-xs font-bold text-indigo-300 uppercase">
                    Eğitim ve Meslek Yolu
                  </div>
                  <p className="mt-1 text-sm leading-relaxed text-slate-300">
                    {selectedScientist.educationPath}
                  </p>
                </div>

                <div>
                  <div className="text-xs font-bold text-emerald-300 uppercase">Bilime Katkısı</div>
                  <p className="mt-1 text-sm leading-relaxed text-slate-300">
                    {selectedScientist.contribution}
                  </p>
                </div>

                <div className="flex items-start gap-2 rounded-xl border border-white/10 bg-white/[0.03] p-3 text-xs leading-relaxed text-slate-400">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                  <span>
                    <strong className="text-slate-300">Kaynak Notu:</strong>{' '}
                    {selectedScientist.sourceNote}
                  </span>
                </div>

                <blockquote className="border-l-2 border-cyan-400 pl-3 text-sm italic text-cyan-200">
                  “{selectedScientist.quote}”
                </blockquote>
              </div>
            </div>
          </div>
        </div>
      )}
      </motion.div>
    </>
  );
}
