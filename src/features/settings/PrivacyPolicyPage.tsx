import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowLeft, Shield } from 'lucide-react'

export default function PrivacyPolicyPage() {
  const navigate = useNavigate()

  return (
    <div className="px-4 md:px-6 pt-5 pb-24 lg:pb-8 max-w-2xl mx-auto">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8"
      >
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-sm text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors mb-5 -ml-1"
        >
          <ArrowLeft size={16} />
          Ayarlara Dön
        </button>

        <div className="flex items-center gap-3 mb-1">
          <div className="w-10 h-10 rounded-xl bg-indigo-500/10 flex items-center justify-center">
            <Shield size={18} className="text-indigo-500" />
          </div>
          <h1
            className="text-2xl font-black text-[var(--text-primary)]"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Gizlilik Politikası
          </h1>
        </div>
        <p className="text-xs text-[var(--text-faint)] ml-[52px]">24 Aralık 2026</p>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05 }}
        className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-5 space-y-6 text-sm text-[var(--text-secondary)] leading-relaxed"
      >
        <p>
          LGS Rota olarak kullanıcılarımızın gizliliğine saygı duyuyor, kişisel verilerinizi
          6698 sayılı Kişisel Verilerin Korunması Kanunu (KVKK) kapsamında korumayı taahhüt ediyoruz.
        </p>

        <div className="p-4 rounded-xl bg-indigo-500/[0.08] border border-indigo-500/25 space-y-2">
          <p className="font-bold text-[var(--text-primary)] text-xs uppercase tracking-wider">
            Sade Dille Çocuk Gizliliği & Veli Onayı Özeti
          </p>
          <p className="text-xs text-[var(--text-secondary)]">
            • 18 yaş altı öğrenciler için veli bilgilendirmesi ve onayı esastır; reklam veya üçüncü taraf veri satışı kesinlikle yapılmaz.
            <br />• Bir okula katılırsan çalışma verilerini okul yöneticin ve sınıf öğretmenin görür. Bunun için veli onayı gerekir; okuldan istediğin an ayrılabilirsin.
            <br />• Arkadaş etkileşimleri yalnızca davet bağlantısıyla çalışır; açık profil veya yabancılarla mesajlaşma yoktur.
            <br />• Verilerini dilediğin an Ayarlar → Yedek Al ile JSON olarak indirebilir veya hesabını kalıcı olarak silebilirsin.
          </p>
          <button
            onClick={() => navigate('/settings')}
            className="text-xs font-bold text-indigo-400 hover:underline pt-1"
          >
            Veri İndirme / Hesap Silme Ayarlarına Git →
          </button>
        </div>

        <PolicySection number="1" title="Toplanan Veriler">
          <p className="mb-2">Platform kullanımı sırasında aşağıdaki veriler toplanır.</p>
          <SubHeading>Hesap ve Profil</SubHeading>
          <BulletList items={[
            'Ad, soyad, sınıf düzeyi (7. veya 8. sınıf)',
            'E-posta adresi (kimlik doğrulama için)',
          ]} />
          <SubHeading>Akademik Veriler</SubHeading>
          <BulletList items={[
            'Çözülen sorular, doğru/yanlış oranları, konu bazlı performans',
            'Çalışma süresi ve oturum geçmişi',
            'Favori sorular ve hata defteri kayıtları',
            'XP puanı, seviye, rozet ve seri günleri',
            'Günlük ve haftalık görev ilerlemesi',
          ]} />
          <SubHeading>Teknik Veriler</SubHeading>
          <BulletList items={[
            'Cihaz türü ve tarayıcı bilgisi',
            'IP adresi (güvenlik amacıyla)',
            'Oturum ve çerez verileri',
          ]} />
        </PolicySection>

        <PolicySection number="2" title="Verilerin Kullanım Amacı">
          <p className="mb-2">Toplanan veriler yalnızca şu amaçlarla kullanılır:</p>
          <BulletList items={[
            'Kişiselleştirilmiş öğrenme: Zayıf konulara odaklanan adaptif soru seçimi',
            'İlerleme takibi: Akademik gelişimin ölçülmesi ve raporlanması',
            'Gamifikasyon: XP, rozet ve seri sistemiyle motivasyonun artırılması',
            'Platform güvenliği: Yetkisiz erişimin engellenmesi',
            'Teknik iyileştirme: Hataların tespiti ve platform performansının artırılması',
          ]} />
          <p className="mt-2 font-medium text-[var(--text-primary)]">
            Verileriniz reklam veya pazarlama amacıyla kullanılmaz ve satılmaz. Öğrencinin kendi isteğiyle
            katıldığı okulla yapılan paylaşım 5. bölümde açıklanmıştır.
          </p>
        </PolicySection>

        <PolicySection number="3" title="Verilerin Saklanması ve Güvenliği">
          <p className="mb-2">
            Tüm veriler Supabase (PostgreSQL tabanlı bulut altyapısı) üzerinde şifrelenerek saklanır.
            Supabase, SOC 2 Type 2 sertifikalı bir altyapı sağlayıcısıdır.
          </p>
          <BulletList items={[
            'Şifre ve kimlik bilgileri hiçbir zaman düz metin olarak tutulmaz.',
            'Yetkisiz erişimi önlemek için Satır Düzeyi Güvenlik (Row Level Security) politikaları uygulanır.',
            'Veriler AB sunucu bölgelerinde saklanabilir.',
            'Hesap silindiğinde kişisel verileriniz 30 gün içinde kalıcı olarak silinir.',
          ]} />
        </PolicySection>

        <PolicySection number="4" title="Küçüklerin Gizliliği">
          <p className="mb-2">
            Platform ağırlıklı olarak 7. ve 8. sınıf öğrencileri (yaklaşık 12–14 yaş) tarafından kullanılmaktadır.
          </p>
          <BulletList items={[
            'Veli onayı: 13 yaşın altındaki kullanıcılar için ebeveyn veya vasi onayı zorunludur.',
            'Veri minimizasyonu: Öğrencilerden yalnızca eğitim amacıyla gereken minimum veri toplanır.',
            'Veli erişimi: Veliler, çocuklarının verilerini görüntüleme ve silme hakkına sahiptir.',
          ]} />
          <p className="mt-2">
            Platformumuzun küçüklere yönelik reklam veya profil oluşturma faaliyeti bulunmamaktadır.
          </p>
        </PolicySection>

        <PolicySection number="5" title="Okulla Paylaşım ve Üçüncü Taraf Hizmetleri">
          <SubHeading>Okulla paylaşım</SubHeading>
          <p className="mb-2">
            Öğrenci, okulunun verdiği kodla ve veli onayını belirterek bir okula katılabilir. Katılım isteğe bağlıdır.
          </p>
          <BulletList items={[
            'Okul yöneticisi ve sınıf öğretmeni; ad soyad, sınıf, son giriş, testler, denemeler, konu hakimiyeti, çalışma günleri, ödevler ve yanlış yapılan soruları görebilir.',
            'Öğrenci veli onayıyla ayrıca açarsa; soru süreleri, çalışma günleri, ipucu kullanımı, konu ve deneme sonuçlarından otomatik çıkarılan çalışma analizi de paylaşılır. Analiz bir tahmindir, öğrenci aynısını Okulum sayfasında görür ve paylaşımı istediği an kapatabilir; kapatınca iletilmiş raporlardaki analiz de silinir.',
            'Canlı sınavlarda öğretmen ve okul yöneticisi; öğrencinin sınava girişini, bağlantı durumunu, cevapladığı soru sayısını, sınav ekranından kaç kez çıktığını ve sonuçlarını görür.',
            'E-posta adresi, veli bilgileri ve hesap ayarları okulla paylaşılmaz.',
            'Öğrenci Okulum sayfasından okuldan ayrıldığında okulun bu verilere erişimi sona erer; daha önce hazırlanmış sınıf raporları okulda kalabilir.',
          ]} />
          <SubHeading>Hizmet sağlayıcılar</SubHeading>
          <p className="mb-3">Platform aşağıdaki üçüncü taraf altyapıyı kullanır:</p>
          <div className="rounded-xl border border-[var(--border-default)] overflow-hidden">
            <div className="grid grid-cols-2 bg-[var(--bg-subtle)] px-4 py-2">
              <span className="text-xs font-bold text-[var(--text-muted)]">Hizmet</span>
              <span className="text-xs font-bold text-[var(--text-muted)]">Amaç</span>
            </div>
            <div className="grid grid-cols-2 px-4 py-3 border-t border-[var(--border-subtle)]">
              <span className="font-semibold text-[var(--text-primary)]">Supabase</span>
              <span className="text-[var(--text-muted)]">Veritabanı ve kimlik doğrulama</span>
            </div>
            <div className="grid grid-cols-2 px-4 py-3 border-t border-[var(--border-subtle)]">
              <span className="font-semibold text-[var(--text-primary)]">Cloudflare</span>
              <span className="text-[var(--text-muted)]">Site barındırma ve e-posta gönderimi</span>
            </div>
            <div className="grid grid-cols-2 px-4 py-3 border-t border-[var(--border-subtle)]">
              <span className="font-semibold text-[var(--text-primary)]">Google</span>
              <span className="text-[var(--text-muted)]">Google ile giriş ve Android uygulamasında abonelik ödemesi</span>
            </div>
          </div>
          <p className="mt-3">
            Sosyal medya entegrasyonu, davranışsal reklam ağları veya analitik izleme araçları kullanılmamaktadır.
          </p>
        </PolicySection>

        <PolicySection number="6" title="KVKK Kapsamındaki Haklarınız">
          <p className="mb-2">6698 sayılı KVKK uyarınca aşağıdaki haklara sahipsiniz:</p>
          <BulletList items={[
            'Bilgi edinme: Hangi verilerinizin işlendiğini öğrenme',
            'Erişim: Verilerinizin bir kopyasını talep etme',
            'Düzeltme: Hatalı veya eksik verilerin güncellenmesini isteme',
            'Silme: Hesabınızı ve tüm verilerinizi kalıcı olarak silme',
            'İtiraz: Veri işleme faaliyetlerine itiraz etme',
            'Kısıtlama: Belirli işlemlerin durdurulmasını talep etme',
          ]} />
          <p className="mt-2">
            Haklarınızı kullanmak için aşağıda yer alan İletişim bölümünden bize ulaşabilirsiniz.
          </p>
        </PolicySection>

        <PolicySection number="7" title="Çerezler ve Yerel Depolama">
          <p>
            Platform, oturum sürekliliği ve kullanıcı tercihlerini (tema, dil) saklamak için tarayıcı
            yerel depolama (localStorage) ve oturum çerezlerini kullanır. Bu veriler yalnızca cihazınızda
            tutulur ve hiçbir sunucuya aktarılmaz.
          </p>
          <p className="mt-2">
            Zorunlu olmayan çerezler için tarayıcı ayarlarınızdan tercihlerinizi yönetebilirsiniz.
          </p>
        </PolicySection>

        <PolicySection number="8" title="İletişim">
          <p className="mb-2">
            Gizlilik politikamıza ilişkin sorularınız veya KVKK kapsamındaki talepleriniz için:
          </p>
          <div className="rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-subtle)] px-4 py-3 space-y-1">
            <p><span className="font-semibold text-[var(--text-primary)]">E-posta:</span>{' '}
              <a href="mailto:info@lgsrota.com.tr" className="text-[var(--color-primary-400)] hover:underline">
                info@lgsrota.com.tr
              </a>
              {' · '}
              <a href="mailto:gizlilik@sinavkocum.com" className="text-[var(--color-primary-400)] hover:underline">
                gizlilik@sinavkocum.com
              </a>
            </p>
            <p><span className="font-semibold text-[var(--text-primary)]">Yanıt süresi:</span> En geç 30 gün içinde yanıt verilir.</p>
          </div>
        </PolicySection>

        <PolicySection number="9" title="Politika Değişiklikleri">
          <p>
            Bu politika zaman zaman güncellenebilir. Önemli değişiklikler platform üzerinden ve kayıtlı
            e-posta adresinize bildirilir. Değişikliğin yayımlanmasından itibaren platformu kullanmaya devam
            etmeniz, güncel politikayı kabul ettiğiniz anlamına gelir.
          </p>
          <p className="mt-2 text-[var(--text-muted)] text-xs">
            Bu politika Türk hukuku esas alınarak hazırlanmıştır ve Türkiye Cumhuriyeti mahkemelerinin
            yargı yetkisine tabidir.
          </p>
        </PolicySection>
      </motion.div>
    </div>
  )
}

function PolicySection({ number, title, children }: { number: string; title: string; children: React.ReactNode }) {
  return (
    <div>
      <h2 className="text-base font-bold text-[var(--text-primary)] mb-2">
        <span className="text-[var(--color-primary-400)] mr-1.5">{number}.</span>{title}
      </h2>
      <div className="space-y-1">{children}</div>
    </div>
  )
}

function SubHeading({ children }: { children: React.ReactNode }) {
  return <p className="font-semibold text-[var(--text-primary)] mt-3 mb-1">{children}</p>
}

function BulletList({ items }: { items: string[] }) {
  return (
    <ul className="space-y-1 pl-1">
      {items.map((item, i) => (
        <li key={i} className="flex items-start gap-2">
          <span className="mt-[5px] w-1.5 h-1.5 rounded-full bg-[var(--color-primary-400)] shrink-0" />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  )
}
