// 2026-2027 MEB Müfredatı — 7. ve 8. Sınıf
// Kaynak: MEB Talim ve Terbiye Kurulu Başkanlığı — Türkiye Yüzyılı Maarif Modeli

export interface CurriculumTopicData {
  name: string
  outcomes?: string[]
  outcomeCodes?: string[]
}

export interface CurriculumUnitData {
  name: string
  topics: CurriculumTopicData[]
}

export interface CurriculumSubjectData {
  code: string
  name: string
  shortName: string
  color: string
  icon: string
  isLGSSubject: boolean
  order: number
  units: CurriculumUnitData[]
}

export interface CurriculumGradeData {
  grade: 7 | 8
  year: string
  units: CurriculumUnitData[]
  subjects: CurriculumSubjectData[]
}

export const CURRICULUM_DATA: CurriculumGradeData[] = [
  // ══════════════════════════════════════════════════════════════════
  // 7. SINIF
  // ══════════════════════════════════════════════════════════════════
  {
    grade: 7,
    year: '2026-2027',
    units: [],
    subjects: [
      // ─────────────────────── MATEMATİK ───────────────────────────
      {
        code: 'matematik',
        name: 'Matematik',
        shortName: 'Mat',
        color: '#6366f1',
        icon: '📐',
        isLGSSubject: true,
        order: 1,
        units: [
          {
            name: 'Tam Sayılar',
            topics: [
              { name: 'Tam Sayılarla Toplama ve Çıkarma', outcomes: ['Tam sayılarla toplama ve çıkarma işlemi yapar', 'Sayı doğrusunda tam sayı işlemlerini gösterir'] },
              { name: 'Tam Sayılarla Çarpma ve Bölme', outcomes: ['Tam sayılarla çarpma işlemi yapar', 'Tam sayılarla bölme işlemi yapar'] },
              { name: 'İşlem Önceliği', outcomes: ['Dört işlem ve parantez içeren ifadelerde işlem önceliğini uygular'] },
            ],
          },
          {
            name: 'Rasyonel Sayılar',
            topics: [
              { name: 'Rasyonel Sayı Kavramı', outcomes: ['Rasyonel sayıları tanımlar ve örnekler verir', 'Rasyonel sayıları sayı doğrusunda gösterir'] },
              { name: 'Rasyonel Sayılarda Toplama ve Çıkarma', outcomes: ['Paydaları eşit ve farklı rasyonel sayılarla toplama yapar', 'Rasyonel sayılarla çıkarma işlemi yapar'] },
              { name: 'Rasyonel Sayılarda Çarpma ve Bölme', outcomes: ['Rasyonel sayılarla çarpma işlemi yapar', 'Rasyonel sayılarla bölme işlemi yapar'] },
              { name: 'Rasyonel Sayıları Sıralama', outcomes: ['Rasyonel sayıları karşılaştırır ve sıralar'] },
            ],
          },
          {
            name: 'Üslü İfadeler',
            topics: [
              { name: 'Üs Kavramı ve Gösterimi', outcomes: ['Üslü sayı kavramını açıklar', 'Üslü sayıları standart gösterimle yazar'] },
              { name: 'Üslü İfadelerle İşlemler', outcomes: ['Aynı taban ve farklı üslü ifadeleri çarpar ve böler', 'Bir üslü ifadeyi üsse yükseltir'] },
              { name: 'Büyük ve Küçük Sayıların Bilimsel Gösterimi', outcomes: ['Büyük sayıları bilimsel gösterimle yazar', 'Küçük sayıları bilimsel gösterimle yazar'] },
            ],
          },
          {
            name: 'Kök İfadeler',
            topics: [
              { name: 'Karekök Kavramı', outcomes: ['Karekök ifadesini açıklar', 'Tam kare sayıların karekökünü bulur'] },
              { name: 'Karekök Hesaplamaları', outcomes: ['Karekök ifadelerini karşılaştırır', 'Basit karekök hesaplamaları yapar'] },
            ],
          },
          {
            name: 'Oran ve Orantı',
            topics: [
              { name: 'Oran Kavramı', outcomes: ['Oran kavramını açıklar', 'İki veya daha fazla miktarın oranını hesaplar'] },
              { name: 'Orantı ve Doğru Orantı', outcomes: ['Orantı kavramını açıklar', 'Doğru orantılı büyüklükleri belirler ve hesaplar'] },
              { name: 'Ters Orantı', outcomes: ['Ters orantılı büyüklükleri belirler', 'Ters orantı problemleri çözer'] },
              { name: 'Yüzde Hesaplamaları', outcomes: ['Yüzde kavramını açıklar', 'Yüzde hesaplamalarını gerçek yaşam durumlarına uygular'] },
              { name: 'Faiz Hesaplamaları', outcomes: ['Basit faiz kavramını açıklar', 'Basit faiz problemleri çözer'] },
            ],
          },
          {
            name: 'Cebir',
            topics: [
              { name: 'Cebirsel İfadeler', outcomes: ['Cebirsel ifade kavramını açıklar', 'Cebirsel ifadelerin değerini hesaplar'] },
              { name: 'Birinci Dereceden Bir Bilinmeyenli Denklemler', outcomes: ['Birinci dereceden denklem kurar', 'Birinci dereceden denklem çözer', 'Denklem çözümünü doğrular'] },
              { name: 'Birinci Dereceden Bir Bilinmeyenli Eşitsizlikler', outcomes: ['Eşitsizlik kavramını açıklar', 'Birinci dereceden eşitsizlikleri çözer ve sayı doğrusunda gösterir'] },
            ],
          },
          {
            name: 'Geometri ve Ölçme',
            topics: [
              { name: 'Çokgenler', outcomes: ['Çokgen kavramını açıklar', 'İçköşe açıları toplamını hesaplar', 'Dış açılar toplamını hesaplar'] },
              { name: 'Üçgenler', outcomes: ['Üçgende kenar ve açı ilişkilerini açıklar', 'Üçgen çizim koşullarını belirler'] },
              { name: 'Üçgenin Özel Doğruları', outcomes: ['Kenarortay, açıortay ve yükseklikleri çizer', 'Üçgenin ağırlık merkezini, dikmerkezini ve çevremerkezini bulur'] },
              { name: 'Dönüşüm Geometrisi', outcomes: ['Öteleme, yansıma ve dönmeyi tanımlar', 'Geometrik şekillere dönüşüm uygular'] },
              { name: 'Koordinat Sistemi', outcomes: ['Koordinat sistemini kurar', 'Noktaların koordinatlarını belirler', 'Geometrik şekilleri koordinat sisteminde çizer'] },
            ],
          },
          {
            name: 'Veri Analizi ve Olasılık',
            topics: [
              { name: 'Merkezi Eğilim Ölçüleri', outcomes: ['Ortalama, ortanca ve tepe değerini hesaplar', 'Uygun merkezi eğilim ölçüsünü seçer'] },
              { name: 'Yayılım Ölçüleri', outcomes: ['Veri setinin değişim aralığını hesaplar', 'Çeyrekler arası aralığı bulur'] },
              { name: 'Olasılık', outcomes: ['Olasılık kavramını açıklar', 'Basit olayların olasılığını hesaplar'] },
            ],
          },
        ],
      },

      // ─────────────────────── TÜRKÇE ──────────────────────────────
      {
        code: 'turkce',
        name: 'Türkçe',
        shortName: 'Tür',
        color: '#ec4899',
        icon: '📖',
        isLGSSubject: true,
        order: 2,
        units: [
          {
            name: 'Sözcükte Anlam',
            topics: [
              { name: 'Gerçek, Mecaz ve Yan Anlam', outcomes: ['Sözcüklerin gerçek anlamını kavrar', 'Mecaz anlamı gerçek anlamdan ayırt eder', 'Yan anlam örnekleri verir'] },
              { name: 'Eş Anlam ve Yakın Anlam', outcomes: ['Eş anlamlı sözcükleri belirler', 'Yakın anlamlı sözcükler arasındaki farkı açıklar'] },
              { name: 'Karşıt Anlam', outcomes: ['Karşıt anlamlı sözcükleri belirler', 'Metinde zıt anlamları kavrar'] },
              { name: 'Sesteş (Eş Sesli) Sözcükler', outcomes: ['Sesteş sözcükleri tanır ve cümle içinde doğru kullanır'] },
              { name: 'Deyimler ve Atasözleri', outcomes: ['Deyimlerin anlamını kavrar ve cümlede kullanır', 'Atasözlerinin anlamını ve kullanım amacını açıklar'] },
            ],
          },
          {
            name: 'Cümlede Anlam',
            topics: [
              { name: 'Söz Sanatları', outcomes: ['Benzetme, kişileştirme, abartma ve ironi gibi söz sanatlarını tanır', 'Söz sanatlarını metinde tespit eder'] },
              { name: 'Cümle Türleri', outcomes: ['Olumlu ve olumsuz cümleleri ayırt eder', 'Soru, ünlem ve emir cümlelerini tanır'] },
              { name: 'Anlamına Göre Cümle', outcomes: ['Öznel ve nesnel cümleleri ayırt eder', 'Gerçek ve varsayım bildiren cümleleri tanır'] },
            ],
          },
          {
            name: 'Paragrafta Anlam',
            topics: [
              { name: 'Konu ve Ana Düşünce', outcomes: ['Paragrafın konusunu belirler', 'Ana düşünceyi yardımcı düşüncelerden ayırt eder'] },
              { name: 'Paragraf Yapısı', outcomes: ['Paragrafın giriş, gelişme ve sonuç bölümlerini kavrar'] },
              { name: 'Düşünceyi Geliştirme Yolları', outcomes: ['Tanımlama, karşılaştırma, örnekleme, tanık gösterme yollarını tanır'] },
              { name: 'Paragrafta Anlam İlişkileri', outcomes: ['Neden-sonuç, amaç-sonuç, koşul ilişkilerini kavrar'] },
            ],
          },
          {
            name: 'Metin Türleri',
            topics: [
              { name: 'Öyküleyici ve Betimleyici Metinler', outcomes: ['Öykü ve roman gibi anlatı metinlerini tanır', 'Betimleyici metin özelliklerini kavrar'] },
              { name: 'Açıklayıcı ve Tartışmacı Metinler', outcomes: ['Makale, deneme gibi öğretici metinleri kavrar', 'Tartışmacı metinde temel iddiayı ve kanıtları belirler'] },
              { name: 'Şiir', outcomes: ['Şiirde ahenk ve anlam ögelerini kavrar', 'Şiir türlerini ayırt eder'] },
            ],
          },
          {
            name: 'Dil Bilgisi',
            topics: [
              { name: 'Sözcük Türleri — İsim ve Sıfat', outcomes: ['İsim türlerini ve eklerini kavrar', 'Sıfat türlerini ve işlevlerini kavrar'] },
              { name: 'Sözcük Türleri — Zamir, Zarf, Bağlaç, Ünlem, Edat', outcomes: ['Zamirin kullanımını ve türlerini kavrar', 'Diğer sözcük türlerini tanır ve ayırt eder'] },
              { name: 'Fiil ve Fiil Çekimleri', outcomes: ['Fiil kavramını ve yapılarını kavrar', 'Fiil kiplerini ve zamanlarını tanır', 'Edilgen ve ettirgen yapıları kavrar'] },
              { name: 'Cümle Öğeleri', outcomes: ['Özne, yüklem, nesne ve tümleçleri belirler', 'Cümle öğelerini işlevleriyle açıklar'] },
              { name: 'Anlatım Bozuklukları', outcomes: ['Anlatım bozukluklarını tespit eder', 'Bozukluğu giderecek düzeltmeleri yapar'] },
            ],
          },
          {
            name: 'Yazım ve Noktalama',
            topics: [
              { name: 'Büyük Harf Kullanımı', outcomes: ['Büyük harf kullanım kurallarını uygular', 'Özel isimlerde büyük harf kullanımını kavrar'] },
              { name: 'Yazım Kuralları', outcomes: ['Bitişik ve ayrı yazım kurallarını uygular', 'Kısaltmaların yazımını bilir'] },
              { name: 'Noktalama İşaretleri', outcomes: ['Nokta, virgül, noktalı virgül, iki nokta, tırnak işaretlerini doğru kullanır', 'Yay parantez ve kısa çizgi kullanımını kavrar'] },
            ],
          },
          {
            name: 'İletişim ve Medya',
            topics: [
              { name: 'İletişim, Haklar ve Medya Okuryazarlığı', outcomes: ['İletişimde nazik ve saygılı ifadeler kullanır', 'Medya içeriğinin güvenilirliğini ve kişisel hakları değerlendirir'] },
            ],
          },
        ],
      },

      // ─────────────────────── FEN BİLİMLERİ ──────────────────────
      {
        code: 'fen',
        name: 'Fen Bilimleri',
        shortName: 'Fen',
        color: '#10b981',
        icon: '🔬',
        isLGSSubject: true,
        order: 3,
        units: [
          {
            name: 'Hücre ve Bölünmeler',
            topics: [
              { name: 'Hücre Yapısı ve Organeller', outcomes: ['Prokaryot ve ökaryot hücreyi karşılaştırır', 'Temel hücre organellerinin görevlerini açıklar'] },
              { name: 'Mitoz Bölünme', outcomes: ['Mitoz bölünmenin evrelerini açıklar', 'Mitoz bölünmenin amacını ve önemini açıklar'] },
              { name: 'Mayoz Bölünme', outcomes: ['Mayoz bölünmeyi mitozla karşılaştırır', 'Mayoz bölünmenin üremedeki rolünü açıklar'] },
              { name: 'Eşeyli ve Eşeysiz Üreme', outcomes: ['Eşeyli ve eşeysiz üreme yollarını karşılaştırır', 'Organizmalar özelinde üreme biçimlerine örnek verir'] },
            ],
          },
          {
            name: 'Kalıtım',
            topics: [
              { name: 'Kalıtımın Temelleri', outcomes: ['Gen, alel, genotip ve fenotip kavramlarını açıklar', 'DNA-Gen-Kromozom ilişkisini kurar'] },
              { name: 'Baskın ve Çekinik Karakterler', outcomes: ['Baskın ve çekinik alel kavramlarını açıklar', 'Monohibrit çaprazlama problemleri çözer'] },
              { name: 'Kalıtım Problemleri', outcomes: ['Punnet karesi kullanarak dölde beklenen genotip ve fenotipler hesaplar'] },
            ],
          },
          {
            name: 'Kuvvet ve Enerji',
            topics: [
              { name: 'Kuvvet Kavramı ve Newton Yasaları', outcomes: ['Kuvveti tanımlar ve SI birimini belirtir', 'Newton\'un üç hareket yasasını örneklerle açıklar'] },
              { name: 'Enerji Türleri ve Dönüşümleri', outcomes: ['Kinetik ve potansiyel enerji kavramlarını açıklar', 'Enerji dönüşümlerine günlük hayattan örnekler verir', 'Enerjinin korunumu ilkesini açıklar'] },
              { name: 'Basit Makineler', outcomes: ['Kaldıraç, makara, çark ve dişli gibi basit makineleri tanımlar', 'Basit makinelerin iş ve kuvvet avantajını hesaplar'] },
            ],
          },
          {
            name: 'Saf Madde ve Karışımlar',
            topics: [
              { name: 'Saf Madde', outcomes: ['Element ve bileşik kavramlarını açıklar', 'Saf madde ile karışımı ayırt eder'] },
              { name: 'Homojen ve Heterojen Karışımlar', outcomes: ['Homojen ve heterojen karışımları örneklerle karşılaştırır', 'Çözünürlük kavramını açıklar'] },
              { name: 'Karışımları Ayırma Yöntemleri', outcomes: ['Süzme, damıtma, kristalizasyon, mıknatısla ayırma yöntemlerini açıklar', 'Her yönteme uygun örnek verir'] },
              { name: 'Asitler ve Bazlar', outcomes: ['Asit ve baz kavramlarını tanımlar', 'Günlük hayattan asit ve baz örnekleri verir', 'pH ölçeğini açıklar'] },
            ],
          },
          {
            name: 'Işık ve Ses',
            topics: [
              { name: 'Işığın Yayılması ve Yansıması', outcomes: ['Işığın yayılma özelliklerini açıklar', 'Yansıma yasalarını tanımlar', 'Düzlem aynada görüntü oluşumunu açıklar'] },
              { name: 'Işığın Kırılması', outcomes: ['Işığın kırılmasını açıklar', 'Kırılma olayına günlük hayattan örnekler verir'] },
              { name: 'Ses ve Özellikleri', outcomes: ['Sesin kaynağını ve yayılmasını açıklar', 'Sesin frekans ve genliğini karşılaştırır', 'Rezonans ve yankı kavramlarını açıklar'] },
            ],
          },
          {
            name: 'Güneş Sistemi ve Uzay',
            topics: [
              { name: 'Güneş Sistemi', outcomes: ['Güneş sisteminin bileşenlerini listeler', 'Gezegenlerin özelliklerini karşılaştırır'] },
              { name: 'Dünya\'nın Hareketleri', outcomes: ['Günlük hareketin gündüz-geceye, yıllık hareketin mevsimlere etkisini açıklar'] },
              { name: 'Ay\'ın Hareketleri ve Tutulmalar', outcomes: ['Ay\'ın Dünya etrafındaki hareketini açıklar', 'Ay ve güneş tutulmalarının oluşumunu açıklar'] },
              { name: 'Uzay Araştırmaları', outcomes: ['Yapay uydular ve uzay istasyonları hakkında bilgi verir', 'Türkiye\'nin uzay çalışmalarını tanır'] },
            ],
          },
          {
            name: 'Vücudumuzdaki Sistemler',
            topics: [
              { name: 'Sindirim Sistemi', outcomes: ['Besinlerin sindirim kanalında izlediği yolu açıklar', 'Fiziksel ve kimyasal sindirimi ayırt eder'] },
              { name: 'Dolaşım Sistemi', outcomes: ['Kalp, kan ve damarların görevlerini açıklar', 'Kan bağışının önemini kavrar'] },
              { name: 'Solunum Sistemi', outcomes: ['Solunan havanın izlediği yolu açıklar', 'Solunum sistemini koruyan davranışları bilir'] },
              { name: 'Boşaltım Sistemi', outcomes: ['Böbreklerin ve idrar yollarının görevlerini açıklar'] },
              { name: 'Organ Bağışı ve Sağlıklı Yaşam', outcomes: ['Organ bağışının toplumsal önemini kavrar', 'Bağımlılığa karşı doğru davranışı bilir'] },
            ],
          },
          {
            name: 'Elektriklenme',
            topics: [
              { name: 'Elektrik Yükleri', outcomes: ['Pozitif, negatif ve nötr cisimleri ayırt eder', 'Yükler arasındaki itme ve çekmeyi açıklar'] },
              { name: 'Elektriklenme Çeşitleri', outcomes: ['Sürtünme, dokunma ve etki ile elektriklenmeyi açıklar'] },
            ],
          },
          {
            name: 'Sürdürülebilir Yaşam ve Enerji',
            topics: [
              { name: 'Besin Zinciri ve Enerji Akışı', outcomes: ['Üretici, tüketici ve ayrıştırıcıları ayırt eder', 'Besin zincirinde enerji akışını açıklar'] },
              { name: 'Su Ayak İzi ve Tasarruf', outcomes: ['Su ayak izini açıklar', 'Su tasarrufu sağlayan davranışları bilir'] },
            ],
          },
        ],
      },

      // ─────────────────────── SOSYAL BİLGİLER ─────────────────────
      {
        code: 'sosyal',
        name: 'Sosyal Bilgiler',
        shortName: 'Sos',
        color: '#f97316',
        icon: '🗺️',
        isLGSSubject: false,
        order: 4,
        units: [
          {
            name: 'İletişim ve İnsan İlişkileri',
            topics: [
              { name: 'İletişim Türleri', outcomes: ['Sözlü, sözsüz ve yazılı iletişim türlerini ayırt eder'] },
              { name: 'Kitle İletişim Araçları', outcomes: ['Kitle iletişim araçlarının topluma etkisini değerlendirir', 'Sosyal medyanın olumlu ve olumsuz etkilerini tartışır'] },
              { name: 'Empati ve İnsan İlişkileri', outcomes: ['Empati kavramını açıklar', 'Olumlu insan ilişkilerinin önemini kavrar'] },
            ],
          },
          {
            name: 'Türk Tarihinde Yolculuk',
            topics: [
              { name: 'Türklerin İslamiyet\'i Kabulü', outcomes: ['Türklerin İslamiyeti kabul sürecini açıklar'] },
              { name: 'Anadolu\'nun Türkleşmesi', outcomes: ['Malazgirt Savaşı ve Anadolu\'nun Türkleşme sürecini açıklar'] },
              { name: 'Osmanlı Devleti\'nin Kuruluşu ve Yükselişi', outcomes: ['Osmanlı Devleti\'nin kuruluşunu açıklar', 'Fatih Sultan Mehmet ve İstanbul\'un fethini kavrar'] },
              { name: 'Osmanlı\'da Kültür ve Uygarlık', outcomes: ['Osmanlı dönemi sanat, mimari ve bilim alanındaki gelişmeleri açıklar'] },
            ],
          },
          {
            name: 'Ülkemizde Nüfus',
            topics: [
              { name: 'Nüfusun Temel Kavramları', outcomes: ['Nüfus yoğunluğu, doğum oranı, ölüm oranı kavramlarını açıklar'] },
              { name: 'Türkiye\'nin Nüfus Özellikleri', outcomes: ['Türkiye nüfusunun yaş ve cinsiyet yapısını yorumlar', 'Nüfus piramidini okur'] },
              { name: 'Nüfusu Etkileyen Faktörler', outcomes: ['İklim, yer şekilleri ve ekonomik faktörlerin nüfus dağılışına etkisini açıklar'] },
              { name: 'Göç ve Kentleşme', outcomes: ['İç ve dış göçün nedenlerini ve sonuçlarını açıklar', 'Türkiye\'de kentleşme sürecini kavrar'] },
            ],
          },
          {
            name: 'Ekonomi ve Sosyal Hayat',
            topics: [
              { name: 'Ekonominin Temel Kavramları', outcomes: ['Üretim, tüketim, arz ve talep kavramlarını açıklar'] },
              { name: 'Türkiye Ekonomisinin Temel Sektörleri', outcomes: ['Tarım, sanayi ve hizmet sektörlerini karşılaştırır', 'Türkiye\'nin ekonomik coğrafyasını açıklar'] },
              { name: 'Tasarruf ve Bilinçli Tüketim', outcomes: ['Tasarrufun önemini açıklar', 'Bilinçli tüketici olmanın yollarını listeler'] },
            ],
          },
          {
            name: 'Siyasi ve Kültürel Hayatta Demokrasi',
            topics: [
              { name: 'Demokrasinin Temel İlkeleri', outcomes: ['Özgürlük, eşitlik, egemenlik ve hukukun üstünlüğü ilkelerini açıklar'] },
              { name: 'Türkiye\'de Demokratik Hayat', outcomes: ['Türkiye\'nin yönetim yapısını açıklar', 'Vatandaşlık haklarını ve sorumluluklarını listeler'] },
              { name: 'Seçim ve Katılım', outcomes: ['Seçim sistemini açıklar', 'Sivil toplum kuruluşlarının önemini kavrar'] },
            ],
          },
          {
            name: 'Ülkeler Arası Köprüler',
            topics: [
              { name: 'Küreselleşme', outcomes: ['Küreselleşmenin etkilerini çeşitli açılardan değerlendirir'] },
              { name: 'Uluslararası Kuruluşlar', outcomes: ['BM, NATO, AB gibi uluslararası kuruluşların amaçlarını açıklar'] },
              { name: 'Türkiye\'nin Uluslararası İlişkileri', outcomes: ['Türkiye\'nin komşu ülkeleri ve jeopolitik konumunu açıklar'] },
            ],
          },
          {
            name: 'Doğal Afetler ve Çevre',
            topics: [
              { name: 'Doğal Afet Türleri', outcomes: ['Deprem, sel, heyelan, volkan gibi afetlerin oluşumunu açıklar'] },
              { name: 'Türkiye\'de Doğal Afetler', outcomes: ['Türkiye\'nin deprem kuşaklarını ve risk bölgelerini belirler'] },
              { name: 'Afete Hazırlık ve Önlemler', outcomes: ['Afet öncesi, sırası ve sonrasında alınması gereken önlemleri açıklar'] },
              { name: 'Çevre Sorunları ve Sürdürülebilirlik', outcomes: ['Hava, su ve toprak kirliliğinin nedenlerini ve sonuçlarını açıklar', 'Sürdürülebilir yaşam anlayışını kavrar'] },
            ],
          },
        ],
      },

      // ─────────────────────── İNGİLİZCE ───────────────────────────
      {
        code: 'ingilizce',
        name: 'İngilizce',
        shortName: 'İng',
        color: '#0ea5e9',
        icon: '🌍',
        isLGSSubject: true,
        order: 5,
        units: [
          {
            name: 'Ünite 1 — Relationships',
            topics: [
              { name: 'Describing Relationships', outcomes: ['Describes different types of relationships and friendships'] },
              { name: 'Communication in Relationships', outcomes: ['Uses vocabulary and phrases related to social interactions'] },
            ],
          },
          {
            name: 'Ünite 2 — Adventures',
            topics: [
              { name: 'Adventure Stories', outcomes: ['Reads and understands adventure story texts'] },
              { name: 'Past Events and Narratives', outcomes: ['Uses past tenses to describe adventurous events'] },
            ],
          },
          {
            name: 'Ünite 3 — Bioscience',
            topics: [
              { name: 'Science and Nature Vocabulary', outcomes: ['Uses vocabulary related to biology and science'] },
              { name: 'Scientific Texts', outcomes: ['Reads and responds to science-based informational texts'] },
            ],
          },
          {
            name: 'Ünite 4 — Tourism',
            topics: [
              { name: 'Travel and Sightseeing', outcomes: ['Discusses tourist attractions and gives recommendations'] },
              { name: 'Giving Directions', outcomes: ['Gives and follows directions using appropriate language'] },
            ],
          },
          {
            name: 'Ünite 5 — Natural Forces',
            topics: [
              { name: 'Natural Events', outcomes: ['Describes natural events and forces using relevant vocabulary'] },
              { name: 'Cause and Effect', outcomes: ['Uses cause-and-effect language to explain natural phenomena'] },
            ],
          },
          {
            name: 'Ünite 6 — A Heroic Journey',
            topics: [
              { name: 'Heroes and Heroism', outcomes: ['Reads and interprets heroic narratives and legends'] },
              { name: 'Character Descriptions', outcomes: ['Describes character traits and motivations'] },
            ],
          },
          {
            name: 'Ünite 7 — Artificial Intelligence',
            topics: [
              { name: 'Technology and AI', outcomes: ['Discusses artificial intelligence and technology topics'] },
              { name: 'Opinion Language', outcomes: ['Expresses and supports opinions about technology'] },
            ],
          },
          {
            name: 'Ünite 8 — School Life',
            topics: [
              { name: 'School Life and Activities', outcomes: ['Talks about school activities and events'] },
            ],
          },
          {
            name: 'Ünite 9 — Classroom Life',
            topics: [
              { name: 'Classroom Language and Objects', outcomes: ['Uses classroom language and names classroom objects'] },
            ],
          },
          {
            name: 'Ünite 10 — Personal Life and Well-Being',
            topics: [
              { name: 'Health and Daily Habits', outcomes: ['Talks about health, feelings and daily habits'] },
            ],
          },
          {
            name: 'Ünite 11 — Family Life and Home',
            topics: [
              { name: 'Family and Home', outcomes: ['Talks about family members, housework and home'] },
            ],
          },
        ],
      },

      // ─────────────────────── DİN KÜLTÜRÜ ─────────────────────────
      {
        code: 'din',
        name: 'Din Kültürü ve Ahlak Bilgisi',
        shortName: 'Din',
        color: '#8b5cf6',
        icon: '📿',
        isLGSSubject: true,
        order: 6,
        units: [
          {
            name: 'Yaratılış ve Kur\'an',
            topics: [
              { name: 'Evrenin ve İnsanın Yaratılışı', outcomes: ['İslam\'a göre evrenin ve insanın yaratılışını açıklar'] },
              { name: 'Kur\'an-ı Kerim\'in Nüzulü ve Önemi', outcomes: ['Kur\'an\'ın indirilişini ve önemini kavrar', 'Kur\'an\'ın temel özelliklerini listeler'] },
              { name: 'Kur\'an\'ı Anlama ve Yorumlama', outcomes: ['Tefsir kavramını açıklar', 'Kur\'an\'ı doğru anlama yollarını kavrar'] },
            ],
          },
          {
            name: 'Hz. Muhammed\'in Hayatı',
            topics: [
              { name: 'Doğumdan Peygamberliğe', outcomes: ['Hz. Muhammed\'in doğum ve gençlik dönemini açıklar'] },
              { name: 'Hicret ve Medine Dönemi', outcomes: ['Hicretin nedenlerini ve sonuçlarını açıklar', 'Medine dönemindeki önemli gelişmeleri listeler'] },
              { name: 'Hz. Muhammed\'in Aile Hayatı', outcomes: ['Hz. Muhammed\'in aile anlayışını ve buna ilişkin hadisleri kavrar'] },
              { name: 'Veda Haccı ve Vefatı', outcomes: ['Veda Haccı\'nda iletilen mesajları açıklar'] },
            ],
          },
          {
            name: 'İbadet',
            topics: [
              { name: 'Namaz', outcomes: ['Namazın önemini ve edâ koşullarını açıklar', 'Namaz vakitlerini ve rek\'at sayılarını bilir'] },
              { name: 'Oruç', outcomes: ['Orucun hükümlerini ve faziletlerini açıklar', 'Ramazan orucunun dışındaki oruç çeşitlerini listeler'] },
              { name: 'Zekât ve Sadaka', outcomes: ['Zekâtın hesaplanmasını ve dağıtımını açıklar', 'Zekât ve sadaka arasındaki farkı kavrar'] },
              { name: 'Hac ve Umre', outcomes: ['Hac ibadetinin rükünlerini sıralar', 'Hac ve umrenin benzerliklerini ve farklarını karşılaştırır'] },
            ],
          },
          {
            name: 'Ahlak ve Değerler',
            topics: [
              { name: 'İslam Ahlakı', outcomes: ['Temel ahlaki erdemleri (doğruluk, dürüstlük, adalet) açıklar'] },
              { name: 'Sosyal Sorumluluk ve Dayanışma', outcomes: ['İslam\'da toplumsal dayanışma anlayışını kavrar'] },
              { name: 'Çevre ve İnsan', outcomes: ['İslam\'ın çevre anlayışını açıklar', 'Çevreye duyarlı yaşam biçimini kavrar'] },
            ],
          },
        ],
      },
    ],
  },

  // ══════════════════════════════════════════════════════════════════
  // 8. SINIF
  // ══════════════════════════════════════════════════════════════════
  {
    grade: 8,
    year: '2026-2027',
    units: [],
    subjects: [
      // ─────────────────────── MATEMATİK (MEB 8. Sınıf / LGS) ──────────
      {
        code: 'matematik',
        name: 'Matematik',
        shortName: 'Mat',
        color: '#6366f1',
        icon: '📐',
        isLGSSubject: true,
        order: 1,
        units: [
          {
            name: 'Çarpanlar ve Katlar',
            topics: [
              {
                name: 'Asal Çarpanlar',
                outcomes: ['Verilen pozitif tam sayıların pozitif tam sayı çarpanlarını bulur, üslü ifadelerin çarpımı şeklinde yazar'],
                outcomeCodes: ['M.8.1.1.1'],
              },
              {
                name: 'EBOB ve EKOK',
                outcomes: ['İki doğal sayının en büyük ortak bölenini (EBOB) ve en küçük ortak katını (EKOK) hesaplar, ilgili problemleri çözer', 'Verilen iki doğal sayının aralarında asal olup olmadığını belirler'],
                outcomeCodes: ['M.8.1.1.2', 'M.8.1.1.3'],
              },
            ],
          },
          {
            name: 'Üslü İfadeler',
            topics: [
              {
                name: 'Tam Sayıların Tam Sayı Kuvvetleri',
                outcomes: ['Tam sayıların, tam sayı kuvvetlerini hesaplar'],
                outcomeCodes: ['M.8.1.2.1'],
              },
              {
                name: 'Üslü İfadelerle İşlemler',
                outcomes: ['Üslü ifadelerle ilgili temel kuralları anlar, birbirine denk ifadeler oluşturur', 'Sayıların ondalık gösterimlerini 10\'un tam sayı kuvvetlerini kullanarak çözümler'],
                outcomeCodes: ['M.8.1.2.2', 'M.8.1.2.3'],
              },
              {
                name: 'Çok Büyük ve Çok Küçük Sayılar (Bilimsel Gösterim)',
                outcomes: ['Verilen bir sayıyı 10\'un farklı tam sayı kuvvetlerini kullanarak ifade eder', 'Çok büyük ve çok küçük sayıları bilimsel gösterimle ifade eder ve karşılaştırır'],
                outcomeCodes: ['M.8.1.2.4', 'M.8.1.2.5'],
              },
            ],
          },
          {
            name: 'Kareköklü İfadeler',
            topics: [
              {
                name: 'Tam Kare Sayılar ve Karekök',
                outcomes: ['Tam kare pozitif tam sayılarla bu sayıların karekökleri arasındaki ilişkiyi belirler', 'Tam kare olmayan kareköklü bir sayının hangi iki doğal sayı arasında olduğunu belirler'],
                outcomeCodes: ['M.8.1.3.1', 'M.8.1.3.2'],
              },
              {
                name: 'Kareköklü İfadelerle İşlemler',
                outcomes: ['Kareköklü bir ifadeyi a√b şeklinde yazar ve a√b şeklindeki ifadede katsayıyı kök içine alır', 'Kareköklü ifadelerde çarpma, bölme, toplama ve çıkarma işlemlerini yapar'],
                outcomeCodes: ['M.8.1.3.3', 'M.8.1.3.4'],
              },
              {
                name: 'Gerçek Sayılar',
                outcomes: ['Ondalık ifadelerin kareköklerini belirler', 'Gerçek sayıları tanır, rasyonel ve irrasyonel sayılarla ilişkilendirir'],
                outcomeCodes: ['M.8.1.3.7', 'M.8.1.3.8'],
              },
            ],
          },
          {
            name: 'Veri Analizi',
            topics: [
              {
                name: 'Çizgi, Sütun ve Daire Grafikleri',
                outcomes: ['En fazla üç veri grubuna ait çizgi ve sütun grafiklerini yorumlar', 'Verileri sütun, daire veya çizgi grafiği ile gösterir ve bu gösterimler arasında uygun olan dönüşümleri yapar'],
                outcomeCodes: ['M.8.4.1.1', 'M.8.4.1.2'],
              },
            ],
          },
          {
            name: 'Basit Olayların Olma Olasılığı',
            topics: [
              {
                name: 'Olası Durumlar ve Eşit Şanslı Olaylar',
                outcomes: ['Bir olaya ait olası durumları belirler', '"Daha fazla", "eşit", "daha az" olasılıklı olayları ayırt eder'],
                outcomeCodes: ['M.8.5.1.1', 'M.8.5.1.2'],
              },
              {
                name: 'Basit Bir Olayın Olma Olasılığı',
                outcomes: ['Basit bir olayın olma olasılığını hesaplar'],
                outcomeCodes: ['M.8.5.1.5'],
              },
            ],
          },
          {
            name: 'Cebirsel İfadeler ve Özdeşlikler',
            topics: [
              {
                name: 'Cebirsel İfadelerle Çarpma ve Özdeşlikler',
                outcomes: ['Cebirsel ifadelerin çarpımını yapar', 'Özdeşlikleri modellerle açıklar: (a+b)², (a-b)² ve a²-b²'],
                outcomeCodes: ['M.8.2.1.2', 'M.8.2.1.3'],
              },
              {
                name: 'Çarpanlara Ayırma',
                outcomes: ['Cebirsel ifadeleri çarpanlara ayırır'],
                outcomeCodes: ['M.8.2.1.4'],
              },
            ],
          },
          {
            name: 'Doğrusal Denklemler',
            topics: [
              {
                name: 'Birinci Dereceden Bir Bilinmeyenli Denklemler',
                outcomes: ['Birinci dereceden bir bilinmeyenli denklemleri çözer'],
                outcomeCodes: ['M.8.2.2.1'],
              },
              {
                name: 'Koordinat Sistemi ve Doğrusal İlişkiler',
                outcomes: ['Koordinat sistemini özellikleriyle tanır ve sıralı ikilileri gösterir', 'Doğrusal ilişkilerin grafiğini çizer ve yorumlar', 'Doğrunun eğimini modellerle açıklar, doğrusal denklemleri ve grafiklerini eğimle ilişkilendirir'],
                outcomeCodes: ['M.8.2.2.2', 'M.8.2.2.4', 'M.8.2.2.6'],
              },
            ],
          },
          {
            name: 'Eşitsizlikler',
            topics: [
              {
                name: 'Birinci Dereceden Bir Bilinmeyenli Eşitsizlikler',
                outcomes: ['Günlük yaşam durumlarına uygun matematik cümlelerini birinci dereceden bir bilinmeyenli eşitsizlik olarak yazar', 'Birinci dereceden bir bilinmeyenli eşitsizlikleri sayı doğrusunda gösterir ve çözer'],
                outcomeCodes: ['M.8.2.3.1', 'M.8.2.3.3'],
              },
            ],
          },
          {
            name: 'Üçgenler',
            topics: [
              {
                name: 'Üçgenin Yardımcı Elemanları ve Üçgen Eşitsizliği',
                outcomes: ['Üçgende kenarortay, açıortay ve yüksekliği inşa eder', 'Üçgenin iki kenar uzunluğunun toplamı veya farkı ile üçüncü kenarının uzunluğunu ilişkilendirir'],
                outcomeCodes: ['M.8.3.1.1', 'M.8.3.1.2'],
              },
              {
                name: 'Pisagor Bağıntısı',
                outcomes: ['Pisagor bağıntısını oluşturur, ilgili problemleri çözer'],
                outcomeCodes: ['M.8.3.1.5'],
              },
            ],
          },
          {
            name: 'Eşlik ve Benzerlik',
            topics: [
              {
                name: 'Eşlik ve Benzerlik',
                outcomes: ['Eşlik ve benzerliği ilişkilendirir, eş ve benzer şekillerin kenar ve açı özelliklerini belirler', 'Benzer çokgenlerin benzerlik oranını belirler, bir çokgene eş ve benzer çokgenler oluşturur'],
                outcomeCodes: ['M.8.3.3.1', 'M.8.3.3.2'],
              },
            ],
          },
          {
            name: 'Dönüşüm Geometrisi',
            topics: [
              {
                name: 'Öteleme ve Yansıma',
                outcomes: ['Nokta, doğru parçası ve diğer şekillerin öteleme ve yansıma sonucundaki görüntülerini oluşturur'],
                outcomeCodes: ['M.8.3.2.1', 'M.8.3.2.2'],
              },
            ],
          },
          {
            name: 'Geometrik Cisimler',
            topics: [
              {
                name: 'Dik Prizmalar ve Dik Dairesel Silindir',
                outcomes: ['Dik prizmaları tanır, temel elemanlarını belirler, inşa eder ve açınımını çizer', 'Dik dairesel silindirin yüzey alanını ve hacmini hesaplar'],
                outcomeCodes: ['M.8.3.4.1', 'M.8.3.4.4'],
              },
              {
                name: 'Dik Piramit ve Dik Koni',
                outcomes: ['Dik piramidi ve dik koniyi tanır, temel elemanlarını belirler ve açınımını çizer'],
                outcomeCodes: ['M.8.3.4.6', 'M.8.3.4.7'],
              },
            ],
          },
        ],
      },

      // ─────────────────────── TÜRKÇE (MEB 8. Sınıf / LGS) ─────────────
      {
        code: 'turkce',
        name: 'Türkçe',
        shortName: 'Tür',
        color: '#ec4899',
        icon: '📖',
        isLGSSubject: true,
        order: 2,
        units: [
          {
            name: 'Sözcükte Anlam',
            topics: [
              { name: 'Gerçek, Mecaz, Yan ve Terim Anlam', outcomes: ['Bağlamdan yararlanarak bilmediği kelime ve kelime gruplarının anlamını tahmin eder'], outcomeCodes: ['T.8.3.5'] },
              { name: 'Deyim, Atasözü ve Söz Sanatları', outcomes: ['Deyim, atasözü ve özdeyişlerin metne katkısını belirler', 'Metindeki söz sanatlarını tespit eder'], outcomeCodes: ['T.8.3.6', 'T.8.3.7'] },
            ],
          },
          {
            name: 'Cümlede ve Paragrafta Anlam',
            topics: [
              { name: 'Cümlede Anlam İlişkileri', outcomes: ['Neden-sonuç, amaç-sonuç, koşul, karşılaştırma, öznel ve nesnel yargıları ayırt eder'], outcomeCodes: ['T.8.3.14'] },
              { name: 'Paragrafta Ana Düşünce ve Yardımcı Düşünceler', outcomes: ['Metnin ana fikrini/ana duygusunu belirler', 'Metindeki yardımcı fikirleri belirler'], outcomeCodes: ['T.8.3.17', 'T.8.3.18'] },
              { name: 'Paragraf Yapısı ve Düşünceyi Geliştirme Yolları', outcomes: ['Metnin içeriğini yorumlar, düşünceyi geliştirme yollarını belirler'], outcomeCodes: ['T.8.3.21'] },
            ],
          },
          {
            name: 'Metin Türleri ve Sözel Mantık',
            topics: [
              { name: 'Metin Türleri', outcomes: ['Metin türlerini (hikâye, roman, deneme, makale, fıkra, söyleşi, biyografi, otobiyografi) ayırt eder'], outcomeCodes: ['T.8.3.26'] },
              { name: 'Grafik, Tablo ve Sözel Mantık', outcomes: ['Grafik, tablo ve çizelgelerle sunulan bilgileri yorumlar'], outcomeCodes: ['T.8.3.32'] },
            ],
          },
          {
            name: 'Dil Bilgisi',
            topics: [
              { name: 'Fiilimsiler (Eylemsiler)', outcomes: ['Fiilimsilerin cümledeki işlevlerini kavrar (isim-fiil, sıfat-fiil, zarf-fiil)'], outcomeCodes: ['T.8.3.9'] },
              { name: 'Cümlenin Ögeleri', outcomes: ['Cümlenin temel ve yardımcı ögelerini ayırt eder'], outcomeCodes: ['T.8.4.18'] },
              { name: 'Fiilde Çatı ve Cümle Türleri', outcomes: ['Fiillerin çatı özelliklerinin anlama olan katkısını kavrar', 'Cümle türlerini tanır'], outcomeCodes: ['T.8.4.19', 'T.8.4.20'] },
              { name: 'Anlatım Bozuklukları', outcomes: ['Cümledeki anlatım bozukluklarını belirler ve düzeltir'], outcomeCodes: ['T.8.4.21'] },
            ],
          },
          {
            name: 'Yazım Kuralları ve Noktalama İşaretleri',
            topics: [
              { name: 'Yazım Kuralları', outcomes: ['Yazdıklarını yazım kuralları açısından düzenler'], outcomeCodes: ['T.8.4.16'] },
              { name: 'Noktalama İşaretleri', outcomes: ['Noktalama işaretlerini işlevlerine uygun kullanır'], outcomeCodes: ['T.8.4.17'] },
            ],
          },
        ],
      },

      // ─────────────────────── FEN BİLİMLERİ (MEB 8. Sınıf — 7 Ünite) ──
      {
        code: 'fen',
        name: 'Fen Bilimleri',
        shortName: 'Fen',
        color: '#10b981',
        icon: '🔬',
        isLGSSubject: true,
        order: 3,
        units: [
          {
            name: 'Ünite 1 — Mevsimler ve İklim',
            topics: [
              { name: 'Mevsimlerin Oluşumu', outcomes: ['Mevsimlerin oluşumuna yönelik tahminlerde bulunur (eksen eğikliği ve Dünya\'nın dolanımı)'], outcomeCodes: ['F.8.1.1.1'] },
              { name: 'İklim ve Hava Hareketleri', outcomes: ['İklim ve hava olayları arasındaki farkı açıklar', 'İklim biliminin (klimatoloji) çalışma alanını tanımlar'], outcomeCodes: ['F.8.1.2.1', 'F.8.1.2.2'] },
            ],
          },
          {
            name: 'Ünite 2 — DNA ve Genetik Kod',
            topics: [
              { name: 'DNA ve Genetik Kod', outcomes: ['Nükleotid, gen, DNA ve kromozom kavramlarını açıklayarak ilişkilendirir', 'DNA\'nın yapısını ve kendini eşlemesini açıklar'], outcomeCodes: ['F.8.2.1.1', 'F.8.2.1.2'] },
              { name: 'Kalıtım', outcomes: ['Kalıtım ile ilgili kavramları tanımlar', 'Tek karakter çaprazlamaları ile ilgili problemler çözerek sonuçlarını yorumlar'], outcomeCodes: ['F.8.2.2.1', 'F.8.2.2.2'] },
              { name: 'Mutasyon, Modifikasyon ve Adaptasyon', outcomes: ['Mutasyon ve modifikasyon arasındaki farkları açıklar', 'Canlıların yaşadıkları çevreye uyumlarını (adaptasyon) gözlemleyerek açıklar'], outcomeCodes: ['F.8.2.3.1', 'F.8.2.4.1'] },
              { name: 'Biyoteknoloji', outcomes: ['Genetik mühendisliği ve biyoteknoloji uygulamalarını ve etkilerini tartışır'], outcomeCodes: ['F.8.2.5.1'] },
            ],
          },
          {
            name: 'Ünite 3 — Basınç',
            topics: [
              { name: 'Katı Basıncı', outcomes: ['Katı basıncını etkileyen değişkenleri deneyerek keşfeder'], outcomeCodes: ['F.8.3.1.1'] },
              { name: 'Sıvı ve Gaz Basıncı', outcomes: ['Sıvı basıncını etkileyen değişkenleri tahmin eder ve test eder', 'Açık hava basıncının varlığını deneylerle açıklar', 'Basıncın günlük yaşam ve teknolojideki uygulamalarına örnekler verir'], outcomeCodes: ['F.8.3.1.2', 'F.8.3.1.3', 'F.8.3.1.4'] },
            ],
          },
          {
            name: 'Ünite 4 — Madde ve Endüstri',
            topics: [
              { name: 'Periyodik Sistem', outcomes: ['Periyodik sistemde grup ve periyotların nasıl oluşturulduğunu açıklar', 'Elementleri periyodik tablo üzerinde metal, yarımetal ve ametal olarak sınıflandırır'], outcomeCodes: ['F.8.4.1.1', 'F.8.4.1.2'] },
              { name: 'Fiziksel ve Kimyasal Değişimler & Tepkimeler', outcomes: ['Fiziksel ve kimyasal değişimler arasındaki farkları açıklar', 'Kimyasal tepkimelerde kütlenin korunduğunu açıklar'], outcomeCodes: ['F.8.4.2.1', 'F.8.4.3.1'] },
              { name: 'Asitler ve Bazlar', outcomes: ['Asit ve bazların genel özelliklerini ifade eder', 'Maddelerin asitlik ve bazlık durumlarına ilişkin pH değerlerini kullanarak çıkarımda bulunur'], outcomeCodes: ['F.8.4.4.1', 'F.8.4.4.3'] },
              { name: 'Maddenin Isı ile Etkileşimi ve Kimya Endüstrisi', outcomes: ['Öz ısı, hâl değişim ısısı ve ısınma-soğuma grafiklerini yorumlar', 'Türkiye\'deki kimya endüstrisinin gelişimini açıklar'], outcomeCodes: ['F.8.4.5.1', 'F.8.4.6.1'] },
            ],
          },
          {
            name: 'Ünite 5 — Basit Makineler',
            topics: [
              { name: 'Makaralar ve Kaldıraçlar', outcomes: ['Basit makinelerin sağladığı avantajları örneklerle açıklar', 'Sabit makara, hareketli makara, palanga ve kaldıraçların çalışma ilkelerini karşılaştırır'], outcomeCodes: ['F.8.5.1.1'] },
              { name: 'Eğik Düzlem, Çıkrık, Dişli ve Kasnaklar', outcomes: ['Eğik düzlem, çıkrık, vida, dişli çark ve kasnakların günlük yaşamdaki kullanım alanlarını inceler'], outcomeCodes: ['F.8.5.1.2'] },
            ],
          },
          {
            name: 'Ünite 6 — Enerji Dönüşümleri ve Çevre Bilimi',
            topics: [
              { name: 'Besin Zinciri ve Enerji Akışı', outcomes: ['Besin zincirindeki üretici, tüketici ve ayrıştırıcılara örnekler verir, ekoloji piramidinde enerji akışını açıklar'], outcomeCodes: ['F.8.6.1.1'] },
              { name: 'Fotosentez ve Solunum', outcomes: ['Fotosentez hızını etkileyen faktörleri çıkarır', 'Solunumun canlılar için önemini açıklar'], outcomeCodes: ['F.8.6.2.1', 'F.8.6.2.3'] },
              { name: 'Madde Döngüleri ve Sürdürülebilir Kalkınma', outcomes: ['Madde döngülerini (su, karbon, azot, oksijen) şema üzerinde açıklar', 'Sürdürülebilir kalkınma için kaynakların tasarruflu kullanımını değerlendirir'], outcomeCodes: ['F.8.6.3.1', 'F.8.6.4.1'] },
            ],
          },
          {
            name: 'Ünite 7 — Elektrik Yükleri ve Elektrik Enerjisi',
            topics: [
              { name: 'Elektrik Yükleri ve Elektriklenme', outcomes: ['Elektriklenmeyi, bazı doğa olayları ve teknolojideki uygulama örnekleri ile açıklar', 'Elektrik yüklerini sınıflandırarak aynı ve farklı yüklerin etkileşimini açıklar'], outcomeCodes: ['F.8.7.1.1', 'F.8.7.1.2'] },
              { name: 'Elektrik Yüklü Cisimler ve Topraklama', outcomes: ['Cisimlerin sahip olduğu elektrik yükü cinsini elektroskopla belirler', 'Topraklamayı açıklar'], outcomeCodes: ['F.8.7.2.1', 'F.8.7.2.2'] },
              { name: 'Elektrik Enerjisinin Dönüşümü', outcomes: ['Elektrik enerjisinin ısı, ışık ve hareket enerjisine dönüşümünü açıklar', 'Güç santrallerinde elektrik enerjisinin nasıl üretildiğini açıklar'], outcomeCodes: ['F.8.7.3.1', 'F.8.7.3.4'] },
            ],
          },
        ],
      },

      // ─────────────────────── T.C. İNKILAP TARİHİ (MEB 8. Sınıf — 7 Ünite)
      {
        code: 'tarih',
        name: 'T.C. İnkılap Tarihi ve Atatürkçülük',
        shortName: 'Tarih',
        color: '#f59e0b',
        icon: '🏛️',
        isLGSSubject: true,
        order: 4,
        units: [
          {
            name: 'Ünite 1 — Bir Kahraman Doğuyor',
            topics: [
              { name: 'Avrupa\'daki Gelişmeler ve Osmanlı', outcomes: ['Avrupa\'daki gelişmelerin yansımaları bağlamında Osmanlı Devleti\'nin 20. yüzyıl başlarındaki siyasi ve sosyal durumunu kavrar'], outcomeCodes: ['İTA.8.1.1'] },
              { name: 'Mustafa Kemal\'in Çocukluk ve Öğrenim Hayatı', outcomes: ['Mustafa Kemal\'in çocukluk ve öğrenim hayatından hareketle kişilik özelliklerinin oluşumunu değerlendirir'], outcomeCodes: ['İTA.8.1.2'] },
              { name: 'Mustafa Kemal\'in Askerlik Hayatı', outcomes: ['Mustafa Kemal\'in askerlik hayatı ile ilgili olayları ve olguları kişilik özellikleri ile ilişkilendirir'], outcomeCodes: ['İTA.8.1.4'] },
            ],
          },
          {
            name: 'Ünite 2 — Millî Uyanış: Bağımsızlık Yolunda Atılan Adımlar',
            topics: [
              { name: 'I. Dünya Savaşı ve Mondros Ateşkesi', outcomes: ['Birinci Dünya Savaşı\'nda Osmanlı Devleti\'nin durumunu cepheler üzerinden analiz eder', 'Mondros Ateşkes Antlaşması\'nın imzalanması ve uygulanması karşısında Osmanlı yönetimi, Mustafa Kemal ve halkın tutumunu analiz eder'], outcomeCodes: ['İTA.8.2.2', 'İTA.8.2.3'] },
              { name: 'Kuvâ-yı Millîye, Cemiyetler ve Kongreler', outcomes: ['Kuvâ-yı Millîye\'nin oluşum sürecini ve cemiyetlerin faaliyetlerini açıklar', 'Millî Mücadele\'nin hazırlık döneminde Mustafa Kemal\'in yaptığı çalışmaları analiz eder'], outcomeCodes: ['İTA.8.2.4', 'İTA.8.2.5'] },
              { name: 'Misak-ı Millî, BMM\'nin Açılışı ve Sevr', outcomes: ['Misak-ı Millî\'nin kabulünü ve Büyük Millet Meclisinin açılışını vatanın bütünlüğü ve ulusal egemenlik esasları ile ilişkilendirir', 'Sevr Antlaşması\'na karşı tepkileri değerlendirir'], outcomeCodes: ['İTA.8.2.6', 'İTA.8.2.8'] },
            ],
          },
          {
            name: 'Ünite 3 — Millî Bir Destan: Ya İstiklal Ya Ölüm!',
            topics: [
              { name: 'Doğu, Güney ve Batı Cepheleri', outcomes: ['Millî Mücadele Dönemi\'nde Doğu, Güney ve Batı cephelerinde meydana gelen gelişmeleri açıklar'], outcomeCodes: ['İTA.8.3.1', 'İTA.8.3.2'] },
              { name: 'Sakarya Meydan Savaşı, Büyük Taarruz ve Mudanya', outcomes: ['Sakarya Meydan Savaşı\'nın ve Büyük Taarruz\'un kazanılmasında Mustafa Kemal\'in rolünü ve Türk ordusunun fedakârlığını değerlendirir'], outcomeCodes: ['İTA.8.3.5', 'İTA.8.3.6'] },
              { name: 'Lozan Barış Antlaşması', outcomes: ['Lozan Barış Antlaşması\'nın sağladığı kazanımları analiz eder'], outcomeCodes: ['İTA.8.3.7'] },
            ],
          },
          {
            name: 'Ünite 4 — Atatürkçülük ve Çağdaşlaşan Türkiye',
            topics: [
              { name: 'Atatürk İlkeleri', outcomes: ['Atatürk ilkelerini ve bu ilkelerin hedeflerini açıklar'], outcomeCodes: ['İTA.8.4.1'] },
              { name: 'Siyasi, Hukuk, Eğitim ve Ekonomi İnkılapları', outcomes: ['Siyasi, hukuki, eğitim-kültür, toplumsal ve ekonomik alandaki inkılapları ve gelişmeleri değerlendirir'], outcomeCodes: ['İTA.8.4.2', 'İTA.8.4.3', 'İTA.8.4.4', 'İTA.8.4.6'] },
            ],
          },
          {
            name: 'Ünite 5 — Demokratikleşme Çabaları',
            topics: [
              { name: 'Çok Partili Hayata Geçiş Denemeleri ve Tehditler', outcomes: ['Atatürk döneminde demokratikleşme yolunda atılan adımları açıklar', 'Mustafa Kemal\'e suikast girişimini ve Cumhuriyet\'e yönelik tehditleri analiz eder'], outcomeCodes: ['İTA.8.5.1', 'İTA.8.5.3'] },
            ],
          },
          {
            name: 'Ünite 6 — Atatürk Dönemi Türk Dış Politikası',
            topics: [
              { name: 'Türk Dış Politikasının Temel İlkeleri ve Gelişmeler', outcomes: ['Atatürk dönemi Türk dış politikasının temel ilkelerini ve amaçlarını açıklar', 'Lozan\'dan kalan sorunların (Musul, Nüfus Mübadelesi, Boğazlar, Hatay) çözüm sürecini analiz eder'], outcomeCodes: ['İTA.8.6.1', 'İTA.8.6.2'] },
            ],
          },
          {
            name: 'Ünite 7 — Atatürk\'ün Ölümü ve Sonrası',
            topics: [
              { name: 'Atatürk\'ün Vefatı ve II. Dünya Savaşı Süreci', outcomes: ['Atatürk\'ün ölümünün yurt içi ve yurt dışındaki yankılarını değerlendirir', 'II. Dünya Savaşı\'nın Türkiye üzerindeki etkilerini ve çok partili hayata geçişi açıklar'], outcomeCodes: ['İTA.8.7.1', 'İTA.8.7.3'] },
            ],
          },
        ],
      },

      // ─────────────────────── DİN KÜLTÜRÜ (MEB 8. Sınıf — 5 Ünite) ────
      {
        code: 'din',
        name: 'Din Kültürü ve Ahlak Bilgisi',
        shortName: 'Din',
        color: '#8b5cf6',
        icon: '🕌',
        isLGSSubject: true,
        order: 5,
        units: [
          {
            name: 'Ünite 1 — Kader İnancı',
            topics: [
              { name: 'Kader ve Kaza İnancı', outcomes: ['Kader ve kaza inancını ayet ve hadislerle açıklar'], outcomeCodes: ['8.1.1'] },
              { name: 'İnsanın İradesi, Kader ve Tevekkül', outcomes: ['İnsanın ilmi, iradesi, sorumluluğu ile kader arasında ilişki kurar', 'Kaza ve kader ile ilgili kavramları analiz eder (ömür, ecel, rızık, tevekkül)'], outcomeCodes: ['8.1.2', '8.1.3'] },
            ],
          },
          {
            name: 'Ünite 2 — Zekât ve Sadaka',
            topics: [
              { name: 'İslam\'ın Paylaşma ve Yardımlaşmaya Verdiği Önem', outcomes: ['İslam\'ın paylaşma ve yardımlaşmaya verdiği önemi ayet ve hadisler ışığında yorumlar'], outcomeCodes: ['8.2.1'] },
              { name: 'Zekât, Sadaka ve İnfak İbadeti', outcomes: ['Zekât ve sadaka ibadetini ayet ve hadislerle açıklar', 'Zekât, infak ve sadakanın bireysel ve toplumsal önemini fark eder'], outcomeCodes: ['8.2.2', '8.2.3'] },
            ],
          },
          {
            name: 'Ünite 3 — Din ve Hayat',
            topics: [
              { name: 'Din, Birey ve Toplum', outcomes: ['Din, birey ve toplum arasındaki ilişkiyi yorumlar'], outcomeCodes: ['8.3.1'] },
              { name: 'Dinin Temel Gayesi (Can, Nesil, Akıl, Mal, Din)', outcomes: ['İslam dininin can, nesil, akıl, mal ve din emniyetiyle ilgili ortaya koyduğu ilke ve hedefleri analiz eder'], outcomeCodes: ['8.3.2'] },
            ],
          },
          {
            name: 'Ünite 4 — Hz. Muhammed\'in Örnekliği',
            topics: [
              { name: 'Hz. Muhammed\'in Doğruluğu, Güvenilirliği ve Merhameti', outcomes: ['Hz. Muhammed\'in doğruluğu ve güvenilir kişiliği ile peygamberlerin özellikleri arasında ilişki kurar', 'Hz. Muhammed\'in merhametli ve affedici oluşunu davranışlarında yansıtmaya özen gösterir'], outcomeCodes: ['8.4.1', '8.4.2'] },
              { name: 'İstişare, Cesaret, Kararlılık ve Hak Gözetme', outcomes: ['Hz. Muhammed\'in istişareye verdiği önemi, cesaret ve kararlılığını, hakkı gözetmedeki hassasiyetini örneklerle açıklar'], outcomeCodes: ['8.4.3', '8.4.4', '8.4.5'] },
            ],
          },
          {
            name: 'Ünite 5 — Kur\'an-ı Kerim ve Özellikleri',
            topics: [
              { name: 'İslam Dininin Temel Kaynakları ve Kur\'an\'ın Ana Konuları', outcomes: ['İslam dininin temel kaynaklarını tanır', 'Kur\'an-ı Kerim\'in temel özelliklerini değerlendirir'], outcomeCodes: ['8.5.1', '8.5.3'] },
            ],
          },
        ],
      },

      // ─────────────────────── İNGİLİZCE (MEB 8. Sınıf — 10 Ünite) ─────
      {
        code: 'ingilizce',
        name: 'İngilizce',
        shortName: 'İng',
        color: '#0ea5e9',
        icon: '🌍',
        isLGSSubject: true,
        order: 6,
        units: [
          {
            name: 'Unit 1 — Friendship',
            topics: [
              { name: 'Accepting and Refusing & Apologizing', outcomes: ['Understands invitations, offers, and excuses in dialogues and short texts'], outcomeCodes: ['E8.1.R1'] },
            ],
          },
          {
            name: 'Unit 2 — Teen Life',
            topics: [
              { name: 'Daily Routines and Preferences', outcomes: ['Understands preferences, habits, and daily routines of teenagers'], outcomeCodes: ['E8.2.R1'] },
            ],
          },
          {
            name: 'Unit 3 — In the Kitchen',
            topics: [
              { name: 'Describing Simple Processes & Recipes', outcomes: ['Understands cooking steps and sequence words (first, next, then, finally)'], outcomeCodes: ['E8.3.R1'] },
            ],
          },
          {
            name: 'Unit 4 — On the Phone',
            topics: [
              { name: 'Phone Conversations and Making Decisions', outcomes: ['Understands phone conversations, messages, and future intentions'], outcomeCodes: ['E8.4.R1'] },
            ],
          },
          {
            name: 'Unit 5 — The Internet',
            topics: [
              { name: 'Internet Habits and Online Safety', outcomes: ['Understands texts about internet usage, preferences, and online safety'], outcomeCodes: ['E8.5.R1'] },
            ],
          },
          {
            name: 'Unit 6 — Adventures',
            topics: [
              { name: 'Extreme Sports and Comparisons', outcomes: ['Compares sports and preferences using comparative structures'], outcomeCodes: ['E8.6.R1'] },
            ],
          },
          {
            name: 'Unit 7 — Tourism',
            topics: [
              { name: 'Travel Experiences and Places', outcomes: ['Understands descriptions of tourist attractions and travel experiences'], outcomeCodes: ['E8.7.R1'] },
            ],
          },
          {
            name: 'Unit 8 — Chores',
            topics: [
              { name: 'Obligations, Rules and Responsibilities', outcomes: ['Expresses obligations and responsibilities using must / have to'], outcomeCodes: ['E8.8.R1'] },
            ],
          },
          {
            name: 'Unit 9 — Science',
            topics: [
              { name: 'Scientific Achievements and Inventors', outcomes: ['Understands texts about scientific developments and discoveries'], outcomeCodes: ['E8.9.R1'] },
            ],
          },
          {
            name: 'Unit 10 — Natural Forces',
            topics: [
              { name: 'Natural Disasters and Predictions', outcomes: ['Understands texts and predictions about natural disasters and precautions'], outcomeCodes: ['E8.10.R1'] },
            ],
          },
        ],
      },
    ],
  },
]
