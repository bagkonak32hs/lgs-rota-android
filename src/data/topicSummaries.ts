/**
 * Konu özet kartları — her konu için kilit formüller, kurallar, hatırlatıcılar.
 * Anahtar: normTr(topicName) ile üretilmiş lowercase string.
 */
export interface TopicSummary {
  points: string[]       // madde madde özet
  formula?: string       // varsa ana formül
  tip?: string           // kısa hatırlatıcı
}

export const TOPIC_SUMMARIES: Record<string, TopicSummary> = {

  // ── 7. Sınıf Matematik ──────────────────────────────────────────────────────
  'tam sayilarla toplama ve cikarma': {
    points: [
      'Aynı işaretli tam sayılar toplanır, ortak işaret yazılır.',
      'Farklı işaretli tam sayılarda mutlak değerce büyüğün işareti alınır, fark yazılır.',
      'Eksi sayı çıkarmak, o sayının tersini toplamaya eşittir: a − (−b) = a + b',
    ],
    tip: '−3 + (−5) = −8 ama −3 − (−5) = −3 + 5 = +2',
  },
  'tam sayilarla carpma ve bolme': {
    points: [
      'Aynı işaretli iki tam sayının çarpımı / bölümü pozitiftir.',
      'Farklı işaretli iki tam sayının çarpımı / bölümü negatiftir.',
      'Sıfırı herhangi bir sayı ile çarpmak sıfır verir; sıfıra bölmek tanımsızdır.',
    ],
    formula: '(+) × (+) = (+) | (−) × (−) = (+) | (+) × (−) = (−)',
    tip: 'Çift sayıda eksi → pozitif sonuç',
  },
  'islem onceligi': {
    points: [
      '1. Parantez içi',
      '2. Üslü ifadeler',
      '3. Çarpma ve bölme (soldan sağa)',
      '4. Toplama ve çıkarma (soldan sağa)',
    ],
    formula: 'P → Ü → ÇB → TÇ',
    tip: '"PÜÇBTCl" sırası: Parantez, Üs, Çarp/Böl, Topla/Çıkar',
  },
  'rasyonel sayi kavrami': {
    points: [
      'Rasyonel sayı: a/b biçiminde yazılabilen sayı (a, b ∈ ℤ, b ≠ 0).',
      'Her tam sayı ve her ondalık sayı bir rasyonel sayıdır.',
      'Kesir çubuğu bölme işareti demektir: 3/4 = 3 ÷ 4 = 0,75',
    ],
    tip: 'Negatif kesirde eksi işareti payda, paydaya veya tamamına yazılabilir.',
  },
  'rasyonel sayilarda toplama ve cikarma': {
    points: [
      'Paydalar eşitse: payları topla / çıkar, payda değişmez.',
      'Paydalar farklıysa: OKEK\'i bul, paydaları eşitle, sonra işlem yap.',
    ],
    formula: 'a/c ± b/c = (a ± b)/c',
    tip: 'Sonucu daima sadeleştirmeyi unut ma.',
  },
  'rasyonel sayilarda carpma ve bolme': {
    points: [
      'Çarpma: pay × pay, payda × payda.',
      'Bölme: birinci kesri yaz, ikinci kesrin tersini al, çarp.',
    ],
    formula: '(a/b) × (c/d) = ac/bd | (a/b) ÷ (c/d) = (a/b) × (d/c)',
    tip: 'Bölmeden önce çapraz sadeleştirme işlemi kolaylaştırır.',
  },
  'rasyonel sayilari siralama': {
    points: [
      'Pozitif kesirler: payda büyükse kesir küçüktür (1/5 < 1/3).',
      'Farklı paydalı kesirleri karşılaştırmak için OKEK\'e göre eşitleyin.',
      'Negatif kesirler: mutlak değerce büyük olan negatif sayı daha küçüktür.',
    ],
    tip: 'Sayı doğrusunda sağa gidildikçe sayı büyür.',
  },
  'us kavrami ve gosterimi': {
    points: [
      'aⁿ: a sayısının n kez kendisiyle çarpımı (n ∈ ℕ)',
      'a⁰ = 1 (a ≠ 0)',
      'Negatif taban çift üslüyse pozitif, tek üslüyse negatif sonuç verir.',
    ],
    formula: 'aⁿ = a × a × … × a (n defa)',
    tip: '(−2)⁴ = +16 ama −2⁴ = −16 — paranteze dikkat!',
  },
  'buyuk ve kucuk sayilarin bilimsel gosterimi': {
    points: [
      'Bilimsel gösterim: a × 10ⁿ biçimi, 1 ≤ a < 10.',
      'Büyük sayılar için n pozitif: 3 400 000 = 3,4 × 10⁶',
      'Küçük sayılar için n negatif: 0,0034 = 3,4 × 10⁻³',
    ],
    formula: 'a × 10ⁿ (1 ≤ a < 10)',
    tip: 'Virgülü sağa kaydırdıkça üs azalır, sola kaydırdıkça üs artar.',
  },
  'karekok kavrami': {
    points: [
      '√a: a sayısının pozitif karekökü (a ≥ 0).',
      'Tam kare sayıların karekökleri tam sayıdır: √9 = 3',
      'Karekök sonucu daima pozitif alınır (aritmetik karekök).',
    ],
    formula: '(√a)² = a ve √(a²) = |a|',
    tip: '√2 ≈ 1,41 | √3 ≈ 1,73 | √5 ≈ 2,24 — yaklaşık değerleri ezberle.',
  },
  'karekok hesaplamalari': {
    points: [
      '√(a × b) = √a × √b',
      '√(a/b) = √a / √b',
      'Karekök içi tam kare çarpanlar dışarı çıkarılır: √12 = √(4×3) = 2√3',
    ],
    formula: '√(ab) = √a · √b',
    tip: 'Önce tam kare çarpana böl, sonra karekökü al.',
  },
  'oran kavrami': {
    points: [
      'Oran: aynı veya farklı cins iki büyüklüğün bölümü.',
      'a/b veya a:b biçiminde gösterilir.',
      'Oran bir birimli veya birimsiz olabilir (hız, yoğunluk, …)',
    ],
    tip: '6 elma 3 portakal → 6:3 = 2:1 oranı',
  },
  'oranti ve dogru oranti': {
    points: [
      'Doğru orantı: iki nicelik aynı yönde değişiyorsa (x artınca y artar).',
      'x/y = k (sabit) veya x₁/y₁ = x₂/y₂',
    ],
    formula: 'x₁/y₁ = x₂/y₂  →  x₁ · y₂ = x₂ · y₁',
    tip: 'Birleştirilmiş oran tablosu: İÇLER = DIŞLAR',
  },
  'ters oranti': {
    points: [
      'Ters orantı: iki nicelik zıt yönde değişiyorsa (x artınca y azalır).',
      'x × y = k (sabit) veya x₁ × y₁ = x₂ × y₂',
    ],
    formula: 'x₁ · y₁ = x₂ · y₂',
    tip: '3 işçi 10 günde bitirirse 5 işçi kaç günde? → 3×10 = 5×? → 6 gün',
  },
  'yuzde hesaplamalari': {
    points: [
      'Yüzde: 100 üzerinden oran.',
      'a\'nın %b\'si = a × b/100',
      'Artış: yeni = eski × (1 + oran) | Azalma: yeni = eski × (1 − oran)',
    ],
    formula: 'Yüzde = (Miktar / Toplam) × 100',
    tip: '%15 zam uygulandıktan sonra %15 indirim = %2,25 net zarar!',
  },
  'faiz hesaplamalari': {
    points: [
      'Faiz = Anapara × Faiz Oranı × Süre (yıl olarak)',
      'Yıllık faiz: F = A × r × t',
      'Aylık faiz: r\'yi 12\'ye böl',
    ],
    formula: 'F = A × r × t / 100',
    tip: '1000 TL için %20 yıllık faiz = 1 yılda 200 TL faiz',
  },
  'cebirsel ifadeler': {
    points: [
      'Terim: sayı, değişken veya bunların çarpımı.',
      'Benzer terimler: aynı değişken(ler)e sahip terimler toplanabilir.',
      'Dağılma özelliği: a(b + c) = ab + ac',
    ],
    tip: '3x + 5x = 8x ama 3x + 5y = 3x + 5y (birleştirilemez)',
  },
  'birinci dereceden bir bilinmeyenli denklemler': {
    points: [
      'Denklem: iki tarafın birbirine eşit olduğu ifade.',
      'Çözüm: her iki tarafı dengeyi bozmadan değiştirme.',
      'Bilinmeyeni bir tarafa topla, sayıları öbür tarafa at.',
    ],
    formula: 'ax + b = 0  →  x = −b/a',
    tip: 'Kontrol: bulduğun değeri denkleme yerine koy, her iki taraf eşit mi?',
  },
  'cokgenler': {
    points: [
      'n-gen: n kenarlı kapalı düzlem şekli.',
      'İç açılar toplamı: (n − 2) × 180°',
      'Dış açılar toplamı: her zaman 360°',
    ],
    formula: 'İç açılar toplamı = (n − 2) × 180°',
    tip: 'Dörtgenin iç açılar toplamı 360°, beşgenin 540°',
  },
  'ucgenler': {
    points: [
      'İç açılar toplamı = 180°',
      'Herhangi iki kenar toplamı üçüncü kenardan büyük olmalı.',
      'Dış açı = kendisiyle komşu olmayan iki iç açının toplamı.',
    ],
    formula: 'A + B + C = 180°',
    tip: 'Bir dış açı, en uzak iki iç açının toplamına eşit.',
  },
  'ucgenin ozel dogrulari': {
    points: [
      'Kenarortay: köşeyi karşı kenarın orta noktasına bağlar. 3\'ü kesişim noktası (ağırlık merkezi).',
      'Yükseklik: köşeden karşı kenara dik iner.',
      'Açıortay: açıyı ikiye böler. 3\'ü kesişimi iç teğet çemberin merkezi.',
      'Kenar orta dikme: kenarın orta noktasından dik. 3\'ü kesişimi dış teğet çemberin merkezi.',
    ],
    tip: 'Ağırlık merkezi, kenarortayı 2:1 oranında böler.',
  },
  'donusum geometrisi': {
    points: [
      'Öteleme: şekli kaydır, boyutu değişmez.',
      'Yansıma: bir eksenin diğer tarafına aynalama.',
      'Dönme: bir nokta etrafında belirli açıyla döndürme.',
    ],
    tip: 'Dönüşümlerde şeklin boyutu ve şekli değişmez; sadece konumu değişir.',
  },
  'koordinat sistemi': {
    points: [
      'Nokta: (x, y) koordinatları ile belirlenir.',
      'x-ekseni: yatay, y-ekseni: dikey.',
      'Bölgeler: I. (+, +) | II. (−, +) | III. (−, −) | IV. (+, −)',
    ],
    tip: 'Orijin: (0, 0). Eksen üzerindeki noktaların bir koordinatı sıfırdır.',
  },
  'merkezi egilim olculeri': {
    points: [
      'Ortalama (x̄): verilerin toplamı / veri sayısı.',
      'Ortanca (medyan): sıralı verinin orta değeri.',
      'Tepe değer (mod): en sık tekrar eden değer.',
    ],
    formula: 'x̄ = (x₁ + x₂ + … + xₙ) / n',
    tip: 'Uç değer varsa ortalama yerine ortanca daha temsil edici olur.',
  },
  'yayilim olculeri': {
    points: [
      'Ranj: en büyük − en küçük değer.',
      'Çeyrekler açıklığı: Q₃ − Q₁',
      'Ortalamadan sapma: her verinin ortalamadan uzaklıklarının ortalaması.',
    ],
    formula: 'Ranj = Maks − Min',
    tip: 'Küçük ranj → veriler birbirine yakın; büyük ranj → veriler dağınık.',
  },

  // ── 8. Sınıf Matematik ──────────────────────────────────────────────────────
  'uslu sayi kavrami': {
    points: [
      'aᵐ · aⁿ = aᵐ⁺ⁿ',
      'aᵐ / aⁿ = aᵐ⁻ⁿ (a ≠ 0)',
      '(aᵐ)ⁿ = aᵐⁿ',
      'a⁰ = 1 (a ≠ 0) | a⁻ⁿ = 1/aⁿ',
    ],
    formula: 'aᵐ · aⁿ = aᵐ⁺ⁿ',
    tip: 'Üs kuralları yalnızca aynı taban için geçerlidir.',
  },
  'bilimsel gosterim': {
    points: [
      'a × 10ⁿ (1 ≤ a < 10)',
      'İşlemde önce katsayılar, sonra üsler ayrı ayrı işlenir.',
    ],
    formula: 'a × 10ⁿ · b × 10ᵐ = (a·b) × 10ⁿ⁺ᵐ',
    tip: 'Toplama/çıkarmada önce üsleri eşit hale getir.',
  },
  'karekok ve kupkok': {
    points: [
      '∛a: a\'nın küpkökü — ∛(a³) = a',
      '√a · √b = √(ab)',
      'Küpkök tüm gerçel sayılar için tanımlıdır (negatifler de).',
    ],
    formula: '(∛a)³ = a',
    tip: '∛(−8) = −2 çünkü (−2)³ = −8',
  },
  'carpma ozdeslikleri': {
    points: [
      '(a + b)² = a² + 2ab + b²',
      '(a − b)² = a² − 2ab + b²',
      '(a + b)(a − b) = a² − b²',
    ],
    formula: '(a ± b)² = a² ± 2ab + b²',
    tip: 'a² − b² = (a+b)(a−b) — fark-çarpanlarına ayır.',
  },
  'pisagor teoremi': {
    points: [
      'Dik üçgende: a² + b² = c² (c: hipotenüs)',
      'Pythagor üçlüleri: (3,4,5), (5,12,13), (8,15,17)',
      'Hipotenüs en uzun kenardır ve dik açının karşısındadır.',
    ],
    formula: 'a² + b² = c²',
    tip: 'İpucu: (3,4,5) ailesinin katları da Pythagor üçlüsüdür: (6,8,10)',
  },
  'birinci dereceden bir bilinmeyenli esitsizlikler': {
    points: [
      'Eşitsizliğin her iki tarafı aynı sayıyla çarpılır / bölünürse eşitsizlik yönü değişmez.',
      'Negatif sayıyla çarpma/bölmede eşitsizlik yönü TERSINE döner!',
      'Çözüm kümesi genellikle bir aralık: x > 3 → (3, +∞)',
    ],
    formula: 'ax > b, a > 0 → x > b/a | a < 0 → x < b/a',
    tip: '−2x < 8 → her iki tarafı −2\'ye böl ve YÖN DEĞİŞİR → x > −4',
  },
  'fonksiyon kavrami': {
    points: [
      'Her x için yalnızca bir y değeri vardır.',
      'Tanım kümesi (D): fonksiyonun tanımlı olduğu x değerleri.',
      'Görüntü kümesi (G): çıkan y değerlerinin kümesi.',
    ],
    formula: 'f: A → B, x ↦ f(x)',
    tip: 'Dikey doğru testi: her x için yalnızca bir kesişim → fonksiyon.',
  },
  'dogrusal fonksiyonlar': {
    points: [
      'f(x) = ax + b biçimi.',
      'a: eğim (doğrunun yatkınlığı). b: y-eksenini kestiği yer.',
      'a > 0 → artan | a < 0 → azalan | a = 0 → sabit',
    ],
    formula: 'f(x) = ax + b',
    tip: 'Grafik çizmek için iki nokta yeterli (x=0 ve y=0 noktaları kolay).',
  },

  // ── Fen Bilimleri (seçili önemli konular) ───────────────────────────────────
  'hucre yapisi ve organeller': {
    points: [
      'Bitki hücresinde hücre duvarı, kloroplast ve büyük koful; hayvan hücresinde yoktur.',
      'Mitokondri: enerji üretimi (ATP).',
      'Ribozom: protein sentezi. ER: madde taşıma.',
    ],
    tip: 'Lizozom yalnızca hayvan hücrelerinde bulunur.',
  },
  'kuvvet kavrami ve newton yasalari': {
    points: [
      '1. Yasa (Eylemsizlik): Cisimler kuvvet etkisi olmaksızın hareketi değiştirmez.',
      '2. Yasa: F = m · a',
      '3. Yasa: Etki-tepki kuvvetleri eşit büyüklükte, zıt yönde ve farklı cisimlere uygulanır.',
    ],
    formula: 'F = m · a',
    tip: '10 kg cisim 5 m/s² ivme alıyorsa F = 50 N',
  },
  // ── Matematik genel ─────────────────────────────────────────────────────────
  'oran ve oranti': {
    points: ['Oran: iki niceliğin bölümü.', 'Orantı: iki oranın eşitliği.'],
    formula: 'a/b = c/d  →  ad = bc',
  },

  // ── 7. Sınıf Türkçe ─────────────────────────────────────────────────────────
  'gercek mecaz ve yan anlam': { points: ['Gerçek anlam: sözcüğün ilk, temel anlamı.', 'Mecaz anlam: sözcüğün bağlama göre kazandığı örtmeceli anlam.', 'Yan anlam: sözcüğün gerçek anlamından türemiş ikincil anlam.'], tip: '"Ayak" sözcüğü: dağın eteği (yan anlam), taş gibi kalp (mecaz anlam).' },
  'es anlam ve yakin anlam': { points: ['Eş anlamlı sözcükler: aynı anlamı taşıyan farklı sözcükler (ev-konut).', 'Yakın anlamlı sözcükler: birbirine benzer ama ayrı nüansı olan sözcükler (bakmak-seyretmek).'] },
  'karsit anlam': { points: ['Karşıt anlam: zıt kavramları karşılayan sözcükler (sıcak↔soğuk, gelmek↔gitmek).', 'Karşıtlık sözcüklerin kök anlamlarından kaynaklanır.'] },
  'sestes (es sesli) sozcukler': { points: ['Sesteş sözcükler: yazılışı ve okunuşu aynı, anlamı farklı sözcükler.', 'Bağlam sesteş sözcüğün hangi anlamda kullanıldığını belirler.'], tip: '"Yüz" = sayı 100 / insan yüzü / suya girmek.' },
  'deyimler ve atasozleri': { points: ['Deyim: birden fazla sözcükten oluşan, kalıplaşmış mecazlı anlatım.', 'Atasözü: uzun deneyimlerden çıkmış, öğüt veren kalıp söz.', 'Deyimler genellikle eylemsiz; atasözleri cümle yapısındadır.'] },
  'soz sanatlari': { points: ['Benzetme (teşbih): iki şeyi benzetme yoluyla anlatma.', 'Kişileştirme (teşhis): cansız varlıklara insan özelliği verme.', 'Abartma (mübalağa): gerçeği aşan ifade. İroni: söylenenin tersini kastetme.'] },
  'cumle turleri': { points: ['Anlamına göre: olumlu/olumsuz, soru, ünlem, emir.', 'Yükleminin yerine göre: kurallı (yüklem sonda) / devrik (yüklem başta veya ortada).'] },
  'anlamina gore cumle': { points: ['Öznel cümle: kişiden kişiye değişen yargı (güzel, çirkin, iyi gibi yargılar içerir).', 'Nesnel cümle: herkes tarafından doğrulanabilir, ölçülebilir yargı.', 'Gerçek cümle: ispatlanabilir. Varsayım cümlesi: "sanki, gibi" içerir.'] },
  'konu ve ana dusunce': { points: ['Konu: paragrafın ne hakkında olduğu (genellikle bir isim).', 'Ana düşünce: konuyla ilgili verilmek istenen temel mesaj (genellikle bir yargı cümlesi).'], tip: 'Ana düşünce çoğunlukla giriş veya sonuç cümlesindedir.' },
  'paragraf yapisi': { points: ['Giriş cümlesi: paragrafın açılış, ana fikri sunar.', 'Gelişme cümleleri: ana fikri destekleyen ayrıntılar.', 'Sonuç cümlesi: paragrafı toparlar.'] },
  'dusunceyi gelistirme yollari': { points: ['Tanımlama: kavramı açıklama (X, Y\'dir).', 'Örnekleme: somut örnek verme (Örneğin…).', 'Karşılaştırma: benzer/farklı unsurları yan yana koyma.', 'Tanık gösterme: uzman görüşüne başvurma.'] },
  'paragrafta anlam iliskileri': { points: ['Neden-sonuç: bir olay başka bir olayın sebebidir.', 'Amaç-sonuç: bir eylem belirli bir sonuç için yapılır.', 'Koşul ilişkisi: bir durum gerçekleşirse başka durum olur.'] },
  'oykuleyici ve betimleyici metinler': { points: ['Öyküleyici: olay örgüsü, kişi, zaman, mekân; sürükleyici anlatım (hikâye, roman).', 'Betimleyici: duyular aracılığıyla bir nesneyi/kişiyi ayrıntılı anlatma.'] },
  'aciklayici ve tartismaci metinler': { points: ['Açıklayıcı: bilgi vermek amacıyla yazılan nesnel metin (makale, ansiklopedi).', 'Tartışmacı: bir iddiayı kanıtlarla savunma (deneme, eleştiri).'] },
  'siir': { points: ['Şiirde ses: uyak, redif, aliterasyon, asonans.', 'Şiirde anlam: imge, simge, sembol.', 'Biçim: dize, bent, nazım biçimleri (dörtlük, sone vb.).'] },
  'sozcuk turleri — isim ve sifat': { points: ['İsim: varlık ve kavramları karşılar. Özel/tür isim; somut/soyut isim.', 'Sıfat: isimleri niteler veya belirtir; isimden önce gelir, hâl eki almaz.'] },
  'sozcuk turleri — zamir zarf baglac unlem edat': { points: ['Zamir: ismin yerini tutar (ben, sen, bu, kim…).', 'Zarf: fiili, sıfatı veya zarfı niteler (hızlı, çok, burada).', 'Bağlaç: sözcük/cümle bağlar (ve, ama, ya da).', 'Edat: sözcükler arası ilişki kurar (için, gibi, kadar).'] },
  'fiil ve fiil cekimleri': { points: ['Fiil: eylem veya oluş bildirir, yüklem görevindedir.', 'Kip ekleri: haber kipleri (di\'li, miş\'li, geniş, şimdiki, gelecek) ve dilek kipleri.', 'Edilgen: özne yok, işi yapan belirsiz. Ettirgen: başkasına yaptırma.'] },
  'cumle ogeleri': { points: ['Özne: eylemi yapan veya yüklemi gerçekleştiren (kim/ne sorusu).', 'Yüklem: cümlenin çekirdeği, özneyi bildirir.', 'Nesne: yüklemi doğrudan/dolaylı etkileyen (kimi/neyi, kime/neye).', 'Tümleç: zaman, yer, neden soruları ile bulunur.'] },
  'anlatim bozukluklari': { points: ['Gereksiz sözcük kullanımı: "geri dön" yerine "dön".', 'Anlam belirsizliği: cümle birden fazla anlama gelmemeli.', 'Deyim bozukluğu: deyimler kalıp olarak kullanılmalı.', 'Özne-yüklem uyumsuzluğu.'] },
  'buyuk harf kullanimi': { points: ['Özel isimler: kişi, ülke, şehir, kurum, dergi adları büyük harfle başlar.', 'Cümle başı, alıntı başlangıcı büyük harfle.', 'Unvanlar isimle kullanılınca büyük harfle.'] },
  'yazim kurallari': { points: ['Bitişik yazılanlar: bileşik fiiller (uyuyakalmak), bazı bileşik isimler.', 'Ayrı yazılanlar: sıfat tamlamaları, zarf öbekleri.', 'Sayıların yazımı: otuz beş (yazıyla), 35 (rakamla).'] },
  'noktalama isaretleri': { points: ['Nokta: cümle sonu, kısaltmalar.', 'Virgül: sıralama, açıklama, yan cümle.', 'Noktalı virgül: bağımsız ama ilişkili cümleler.', 'Tırnak: alıntı, özel ad vurgusu.', 'İki nokta: açıklama, liste başı.'] },

  // ── 7. Sınıf Fen Bilimleri (kalan konular) ──────────────────────────────────
  'mitoz bolunme': { points: ['Eşeysiz üremede ve büyüme-onarımda gerçekleşir.', 'Aşamalar: interfaz, profaz, metafaz, anafaz, telofaz.', 'Sonuç: ana hücreyle aynı kromozom sayısına sahip 2 yavru hücre.'], tip: 'Mitoz = aynı kopya (2n → 2n).' },
  'mayoz bolunme': { points: ['Üreme hücrelerinin (gamet) oluşumunda gerçekleşir.', 'İki aşamalıdır: mayoz I ve mayoz II.', 'Sonuç: 4 haploid (n) yavru hücre oluşur, genetik çeşitlilik sağlanır.'], tip: 'Mayoz = yarı bölünme (2n → n).' },
  'eseyli ve eseysiz ureme': { points: ['Eşeysiz: tek ebeveyn, mitoz, yavru özdeş (tomurcuklanma, bölünme).', 'Eşeyli: iki ebeveyn, mayoz, yavru farklı (çekirdek birleşimi).', 'Eşeyli üreme genetik çeşitliliği artırır.'] },
  'kalitimin temelleri': { points: ['Gen: belirli bir özelliği kodlayan DNA dizisi.', 'Alel: aynı gen lokusundaki farklı versiyonlar (dominant/resesif).', 'Genotip: genetik yapı (AA, Aa, aa). Fenotip: görünen özellik.'], formula: 'DNA → Gen → Kromozom' },
  'baskin ve cekinik karakterler': { points: ['Baskın (dominant) alel: tek kopyada bile etkisini gösterir (büyük harf: A).', 'Çekinik (resesif) alel: etkisi için iki kopya gerekir (küçük harf: a).', 'Homozigot: AA veya aa. Heterozigot: Aa.'] },
  'kalitim problemleri': { points: ['Punnet karesi: olası genotipleri hesaplar.', 'Monohibrit çaprazlama: tek gen çifti incelenir.', 'Aa × Aa → 1AA : 2Aa : 1aa (fenotip 3:1).'], formula: 'Aa × Aa → 3 dominant : 1 çekinik' },
  'enerji turleri ve donusumleri': { points: ['Kinetik enerji: hareket eden cismin sahip olduğu enerji (Ek = ½mv²).', 'Potansiyel enerji: konumdan kaynaklanan enerji (Ep = mgh).', 'Enerjinin korunumu: enerji dönüşür, yoktan var/vardan yok olmaz.'], formula: 'Ek = ½mv²  |  Ep = mgh' },
  'basit makineler': { points: ['Kaldıraç: güç noktası, direnç noktası, destek noktası.', 'Makara: yükü kaldırırken yön veya kuvvet avantajı sağlar.', 'Eğik düzlem ve çark da basit makine örnekleridir.'], tip: 'Basit makineler işi kolaylaştırır ama yapılan iş değişmez.' },
  'saf madde': { points: ['Element: tek tür atomdan oluşur (Au, Fe, O₂).', 'Bileşik: farklı elementlerin belirli oranlarda birleşimiyle oluşur (H₂O, NaCl).', 'Her ikisi de saf maddedir; sabit özellik gösterir.'] },
  'homojen ve heterojen karisimlar': { points: ['Homojen (çözelti): her yerde aynı bileşim (şekerli su, hava).', 'Heterojen: bileşim her yerde farklı (salata, granit).', 'Çözünürlük: sıcaklık ve basıncla değişir.'] },
  'karisimlari ayirma yontemleri': { points: ['Süzme: çözünmeyen katıyı sıvıdan ayırır.', 'Damıtma: farklı kaynama noktalarındaki sıvıları ayırır.', 'Mıknatısla ayırma: manyetik maddeyi karışımdan uzaklaştırır.', 'Kristalizasyon/buharlaştırma: çözünmüş katıyı ayırır.'] },
  'asitler ve bazlar': { points: ['Asit: H⁺ iyonu verir, pH < 7 (limon suyu, sirke).', 'Baz: OH⁻ iyonu verir, pH > 7 (sabun, çamaşır sodası).', 'Nötr: pH = 7 (saf su). Asit + Baz → Tuz + Su (nötrleşme).'], formula: 'pH < 7 → asit | pH = 7 → nötr | pH > 7 → baz' },
  'isigin yayilmasi ve yansimasi': { points: ['Işık düz ortamda doğrusal yayılır.', 'Yansıma yasası: yansıma açısı = gelme açısı.', 'Düzlem ayna: sanal, dik, eşit büyüklükte görüntü oluşturur.'] },
  'isigin kirilmasi': { points: ['Işık farklı yoğunluktaki ortama geçerken yön değiştirir.', 'Yoğun ortama geçişte normale yaklaşır (açı küçülür).', 'Seyrek ortama geçişte normalden uzaklaşır (açı büyür).'], tip: 'Bardaktaki kaşığın kırık görünmesi kırılma örneğidir.' },
  'ses ve ozellikleri': { points: ['Ses titreşimle oluşur, madde ortamda yayılır (vakumda yayılmaz).', 'Frekans: titreşim hızı → tiz/pes ses. Genlik: titreşim büyüklüğü → ses şiddeti.', 'Rezonans: doğal frekanslarda titreşimi artırma.'] },
  'gunes sistemi': { points: ['8 gezegen: Merkür, Venüs, Dünya, Mars, Jüpiter, Satürn, Uranüs, Neptün.', 'İç gezegenler: Merkür-Mars (kayalık). Dış gezegenler: Jüpiter-Neptün (gaz).', 'Güneş sistemi: Güneş + gezegenler + uydular + asteroidler + kuyruklu yıldızlar.'] },
  'dunyanin hareketleri': { points: ['Günlük hareket (dönme): 24 saatte bir, gündüz-gece oluşur.', 'Yıllık hareket (yörünge): 365,25 günde bir, mevsimleri oluşturur.', 'Eksen eğikliği (23,5°) mevsim farklılıklarının asıl nedenidir.'] },
  'ayin hareketleri ve tutulmalar': { points: ['Ay Dünya etrafında 27,3 günde döner; Ay evreleri oluşur.', 'Ay tutulması: Dünya Güneş ile Ay arasına girer.', 'Güneş tutulması: Ay Güneş ile Dünya arasına girer.'] },
  'uzay arastirmalari': { points: ['Yapay uydu: haberleşme, hava durumu, GPS için kullanılır.', 'Uzay istasyonları: uzun süreli uzay araştırması sağlar (ISS).', 'Türkiye uzay ajansı (TUA) ulusal uzay programını yürütür.'] },

  // ── 7. Sınıf Sosyal Bilgiler ─────────────────────────────────────────────────
  'iletisim turleri': { points: ['Sözlü iletişim: konuşma, sesli mesaj.', 'Sözsüz iletişim: beden dili, mimik, jest.', 'Yazılı iletişim: mektup, e-posta, mesaj.'] },
  'kitle iletisim araclari': { points: ['Gazete, radyo, TV, internet kitleye ulaşan araçlardır.', 'Sosyal medya hızlı yayılım sağlar; dezenformasyon riski taşır.', 'Kitle iletişimi toplumsal bilinç oluşturabilir veya manipüle edebilir.'] },
  'empati ve insan iliskileri': { points: ['Empati: başkasının duygularını anlama ve paylaşma.', 'Olumlu ilişkiler için saygı, güven, iletişim temeldir.', 'Çatışma çözümünde empati uzlaşmayı kolaylaştırır.'] },
  'turklerin islamiyeti kabulu': { points: ['Talas Savaşı (751): Müslüman Araplarla temas.', '10. yüzyılda Karahanlılar İslam\'ı devlet dini ilan etti.', 'Dini kabulde ticaret yolları ve Türk-Arap ilişkileri belirleyiciydi.'] },
  'anadolunun turklesmesi': { points: ['Malazgirt Savaşı (1071): Türklerin Anadolu kapısını açtı.', 'Anadolu Selçuklu Devleti kuruldu.', 'Türk göçleri ile dil, kültür ve din yayıldı.'] },
  'osmanli devletinin kurulusu ve yukselisi': { points: ['1299: Osman Bey öncülüğünde Osmanlı Beyliği kuruldu.', 'Fatih Sultan Mehmet 1453\'te İstanbul\'u fethetti.', 'Yükseliş döneminde Balkanlar ve Orta Doğu fethedildi.'] },
  'osmanlida kultur ve uygarlik': { points: ['Mimari: Mimar Sinan camii ve kervansaraylar.', 'Bilim: medreseler, astronomi ve matematik alanında ilerleme.', 'Sanat: tezhip, hat sanatı, Osmanlı minyatürü gelişti.'] },
  'nufusun temel kavramlari': { points: ['Nüfus yoğunluğu: km² başına düşen kişi sayısı.', 'Doğum oranı - ölüm oranı = doğal nüfus artışı.', 'Nüfus sayımı verileri politika planlamada kullanılır.'], formula: 'Doğal Artış = Doğum − Ölüm' },
  'turkiyenin nufus ozellikleri': { points: ['Türkiye genç ve büyüyen nüfusa sahiptir.', 'Batı ve kıyı bölgeler daha yoğun nüfuslu.', 'Nüfus piramidi yaş-cinsiyet dağılımını gösterir.'] },
  'nufusu etkileyen faktorler': { points: ['İklim: ılıman iklim nüfusu çeker.', 'Yer şekilleri: dağlık alan seyrek, ova yoğun nüfuslu.', 'Ekonomi: sanayileşme ve istihdam göç çeker.'] },
  'goc ve kentlesme': { points: ['İç göç: ülke içi yer değiştirme (kırdan şehre).', 'Dış göç: ülkeler arası yer değiştirme.', 'Kentleşme: nüfusun şehirlerde yoğunlaşması; gecekondu ve altyapı sorunlarına yol açar.'] },
  'ekonominin temel kavramlari': { points: ['Üretim: mal ve hizmet üretimi.', 'Tüketim: ihtiyacı karşılamak için kullanım.', 'Arz: sunulan miktar. Talep: istenen miktar. Denge fiyatı: arz = talep.'] },
  'turkiye ekonomisinin temel sektorleri': { points: ['Tarım: tahıl, pamuk, çay, fındık.', 'Sanayi: tekstil, otomotiv, çelik.', 'Hizmet: turizm, finans, ticaret — en büyük sektör.'] },
  'tasarruf ve bilincli tuketim': { points: ['Tasarruf: gelir - harcama.', 'Bilinçli tüketim: ihtiyaca göre alışveriş, karşılaştırmalı seçim.', 'Sürdürülebilir tüketim çevreye duyarlı satın alma tercihini içerir.'] },
  'demokrasinin temel ilkeleri': { points: ['Egemenlik: halk adına devlet yönetimi.', 'Özgürlük: temel haklar güvence altında.', 'Eşitlik: yasa önünde herkes eşit.', 'Hukukun üstünlüğü: devlet de yasalara uyar.'] },
  'turkiyede demokratik hayat': { points: ['Türkiye cumhuriyetçi parlamenter sistemle yönetilir.', 'Temel haklar Anayasa\'da güvence altında.', 'Vatandaş görevi: vergi, askerlik, seçime katılım.'] },
  'secim ve katilim': { points: ['Seçimler belirli dönemlerde gerçekleşir (milletvekili, cumhurbaşkanlığı, yerel).', 'Sivil toplum kuruluşları (STK) demokratik katılımı güçlendirir.', 'Seçme hakkı 18 yaşında başlar.'] },
  'kuresellesme': { points: ['Küreselleşme: ülkeler arası ekonomik, sosyal, kültürel entegrasyon.', 'Olumlu: ticaret artışı, teknoloji transferi.', 'Olumsuz: kültürel erozyon, ekonomik bağımlılık.'] },
  'uluslararasi kuruluslar': { points: ['BM: dünya barışı ve insan hakları.', 'NATO: ortak savunma ittifakı.', 'AB: Avrupa ekonomik ve siyasi birliği.', 'Türkiye BM ve NATO üyesidir.'] },
  'turkiyenin uluslararasi iliskileri': { points: ['Türkiye iki kıta arasında köprü konumundadır.', 'Avrupa, Orta Doğu, Kafkasya ve Balkanlarla sınır komşuluğu.', 'Dış politika: bölgesel liderlik, NATO üyeliği, AB adaylığı.'] },
  'dogal afet turleri': { points: ['Deprem: yer kabuğu hareketlerinden.', 'Sel: aşırı yağış/taşkın.', 'Heyelan: eğimli arazide toprak kayması.', 'Fırtına ve kuraklık da doğal afetlerdir.'] },
  'turkiyede dogal afetler': { points: ['Türkiye Alp-Himalaya deprem kuşağındadır.', '1999 Marmara depremi büyük yıkıma yol açtı.', 'Karadeniz ve Ege kıyıları sel riskiyle karşı karşıyadır.'] },
  'afete hazirlik ve onlemler': { points: ['Öncesi: deprem çantası, tahliye planı, bina sağlamlığı.', 'Sırası: güvenli yere sığınma, paniklememe.', 'Sonrası: yardım kuruluşlarına ulaşma, sağlık kontrolü.'] },
  'cevre sorunlari ve surdurulebilirlik': { points: ['Hava kirliliği: fosil yakıtlar, sanayi emisyonları.', 'Su kirliliği: endüstriyel atıklar, tarım kimyasalları.', 'Sürdürülebilirlik: gelecek nesilleri düşünerek tüketim.'] },

  // ── 7. Sınıf İngilizce ───────────────────────────────────────────────────────
  'describing relationships': { points: ['Vocabulary: friend, colleague, family, neighbour, acquaintance.', 'Adjectives: close, supportive, trustworthy, caring.', 'Use present simple to describe ongoing relationships.'] },
  'communication in relationships': { points: ['Phrases: "I agree/disagree", "In my opinion", "Could you repeat that?".', 'Modal verbs for advice: should, ought to.', 'Active listening and empathy are key communication skills.'] },
  'adventure stories': { points: ['Adventure texts have a clear hero, conflict and resolution.', 'Settings: jungle, mountain, sea, caves.', 'Key vocabulary: expedition, survive, challenge, discover.'] },
  'past events and narratives': { points: ['Simple past for completed actions: walked, saw, found.', 'Past continuous for background action: was raining.', 'Time connectors: first, then, after that, finally.'] },
  'science and nature vocabulary': { points: ['Topics: ecosystem, organism, habitat, photosynthesis.', 'Describe processes using present simple passive: "oxygen is produced".', 'Use scientific nouns and verbs accurately.'] },
  'scientific texts': { points: ['Scientific texts are formal and objective.', 'Look for topic sentence, evidence, and conclusion.', 'Vocabulary: research, experiment, result, hypothesis.'] },
  'travel and sightseeing': { points: ['Recommend places using "You should visit / I suggest".', 'Tourist vocabulary: landmark, attraction, guided tour, souvenir.', 'Directions: turn left/right, go straight, it\'s on the corner.'] },
  'giving directions': { points: ['Imperatives: "Turn left at the traffic lights."', 'Prepositions of place: next to, opposite, between, behind.', 'Useful phrases: "How do I get to…?", "It\'s about 5 minutes away."'] },
  'natural events': { points: ['Vocabulary: earthquake, volcano, flood, drought, hurricane.', 'Describe causes with "because of / due to".', 'Present passive for processes: "Energy is released."'] },
  'cause and effect': { points: ['Cause connectors: because, since, as, due to, owing to.', 'Effect connectors: therefore, so, as a result, consequently.', 'Practice: identify cause and effect in a given text.'] },
  'heroes and heroism': { points: ['A hero shows courage, sacrifice, and determination.', 'Historical and mythological heroes (Atatürk, Odysseus).', 'Narrative tenses: past simple and past continuous.'] },
  'character descriptions': { points: ['Physical: tall, slim, curly hair, blue eyes.', 'Personality: brave, generous, stubborn, ambitious.', 'Use "He/She is known for…" and "He/She tends to…".'] },
  'technology and ai': { points: ['AI (Artificial Intelligence): machines that simulate human thinking.', 'Applications: chatbots, recommendation systems, image recognition.', 'Express opinions: "I think AI will…", "In my view…".'] },
  'opinion language': { points: ['Expressing opinions: "I believe / In my opinion / As far as I can tell".', 'Agreeing: "That\'s a good point / Exactly / I couldn\'t agree more."', 'Disagreeing politely: "I see your point, but… / I\'m not sure about that."'] },

  // ── 7. Sınıf Din Kültürü ─────────────────────────────────────────────────────
  'evrenin ve insanin yaratilisi': { points: ['İslam\'a göre evren Allah tarafından yaratılmıştır.', 'İnsan, maddi (beden) ve manevi (ruh) boyutlarıyla yaratılmıştır.', 'İnsan Allah\'ın yeryüzündeki halifesidir.'] },
  'kuran-i kerimin nuzulu ve onemi': { points: ['Kur\'an 610-632 yılları arasında Hz. Muhammed\'e vahiy yoluyla geldi.', 'İlk vahiy "Oku!" anlamındaki Alak suresiyle başladı.', 'Kur\'an İslam\'ın temel kaynağıdır; değişmeden korunmuştur.'] },
  'kurani anlama ve yorumlama': { points: ['Tefsir: Kur\'an\'ı ayet ayet açıklama bilimi.', 'Kur\'an\'ı anlamak için Arapça bilgisi ve bağlam gereklidir.', 'Hadisler Kur\'an\'ın anlaşılmasına yardımcı olur.'] },
  'dogumdan peygamberlige': { points: ['Hz. Muhammed 571\'de Mekke\'de doğdu.', 'Gençliğinde "el-Emin" (güvenilir) lakabını aldı.', '40 yaşında ilk vahyi aldı.'] },
  'hicret ve medine donemi': { points: ['622\'de Mekke\'den Medine\'ye hicret edildi; İslam takviminin başlangıcı.', 'Medine\'de İslam devleti kuruldu, Medine Sözleşmesi yapıldı.', 'Bedir, Uhud ve Hendek gibi önemli savaşlar yaşandı.'] },
  'hz. muhammedin aile hayati': { points: ['İlk evliliği Hz. Hatice ile (25 yaşında); ticaret ortağı.', 'Hz. Aişe hadislerin aktarımında önemli rol oynadı.', 'Aile hayatını Hz. Peygamber\'in hadisleri düzenler.'] },
  'veda hacci ve vefati': { points: ['632\'de gerçekleşen Veda Haccı\'nda Veda Hutbesi okundu.', '"Bugün dininizi kemale erdirdim" ayeti indi.', 'Hz. Peygamber aynı yıl vefat etti; Medine\'de defnedildi.'] },
  'namaz': { points: ['Günde 5 vakit farz namazdır: sabah, öğle, ikindi, akşam, yatsı.', 'Namaz kılmak için abdest şarttır.', 'Namaz Müslümanı her gün yenileyen bir ibadet ve Allah\'a yakınlaşma yoludur.'] },
  'oruc': { points: ['Ramazan ayında oruç tutmak farzdır.', 'Sahurdan iftar vaktine kadar yeme-içme ve kötü davranışlardan kaçınılır.', 'Oruç sabır ve şükrü pekiştiren bir ibadettir.'] },
  'zekat ve sadaka': { points: ['Zekât: belirli nisap miktarına sahip Müslümanın vermesi gereken mali ibadet.', 'Mal üzerinden %2,5 oranında hesaplanır.', 'Sadaka: farz olmayan, gönüllü yapılan yardım.'] },
  'hac ve umre': { points: ['Hac: gücü yeten Müslümana ömürde bir kez farzdır; Zilhicce ayında yapılır.', 'Umre: her zaman yapılabilen, farz olmayan ziyaret.', 'İhram, tavaf, say hac ibadetinin temel rükünlerindendir.'] },
  'islam ahlaki': { points: ['Temel erdemler: doğruluk, dürüstlük, adalet, sabır, şükür.', 'Hz. Peygamber\'in güzel ahlak örneği Kur\'an\'da vurgulanır.', 'Güzel ahlak imanın tamamlayıcısıdır.'] },
  'sosyal sorumluluk ve dayanisma': { points: ['İslam toplumsal yardımlaşmayı emreder.', 'Komşu hakları, yetim/fakir hakları İslam\'da önemlidir.', 'Vakıflar ve bağışlar İslam dayanışmasının kurumsal yansımasıdır.'] },
  'cevre ve insan': { points: ['İslam çevreyi emanet olarak tanımlar; korumak sorumluluğu vardır.', 'Savurganlık (israf) yasaklanmıştır.', 'Doğayı kirletmek haramdır.'] },

  // ── 8. Sınıf Matematik (kalan konular) ─────────────────────────────────────
  'asal sayilar ve asal carpanlara ayirma': { points: ['Asal sayı: 1 ve kendisinden başka böleni olmayan (2, 3, 5, 7, 11…).', 'Asal çarpanlara ayırma: sayıyı asal çarpanlarının çarpımı olarak yazma.', '24 = 2³ × 3'], formula: '360 = 2³ × 3² × 5' },
  'obeb ve okek': { points: ['OBEB: iki sayının ortak bölenlerinin en büyüğü.', 'OKEK: iki sayının ortak katlarının en küçüğü.', 'OBEB × OKEK = a × b'], formula: 'OBEB(a,b) × OKEK(a,b) = a × b', tip: 'OBEB için bölen, OKEK için kat düşün.' },
  'uslu ifadelerle islemler': { points: ['aᵐ × aⁿ = aᵐ⁺ⁿ | aᵐ ÷ aⁿ = aᵐ⁻ⁿ', '(aᵐ)ⁿ = aᵐⁿ | (ab)ⁿ = aⁿ × bⁿ', 'a⁻ⁿ = 1/aⁿ (negatif üs çevrimsallık).'] },
  'koklu ifadelerle islemler': { points: ['√a × √b = √(ab) | √a / √b = √(a/b)', '√a + √b ≠ √(a+b) — sadece benzer köklü terimler toplanır.', 'Köklü ifadeyi sadeleştirmek için tam kare çarpana bölme yapılır.'] },
  'cebirsel ifadelerde carpanlara ayirma': { points: ['Ortak çarpan: ax + ay = a(x+y).', 'Özdeşliklerle: a² − b² = (a+b)(a−b).', 'a² + 2ab + b² = (a+b)² | a² − 2ab + b² = (a−b)².'], formula: 'a² − b² = (a+b)(a−b)' },
  'iki bilinmeyenli denklem sistemleri': { points: ['Yerine koyma: bir değişkeni diğerine göre yaz, yerine koy.', 'Eşitleme: iki denklemden aynı katsayılı terimi çıkar.', 'Grafik: iki doğrunun kesişim noktası çözümü verir.'] },
  'ucgenlerde eslik': { points: ['KKK: üç kenar eşit.', 'KAK: iki kenar ve aralarındaki açı eşit.', 'AAK: iki açı ve aralarındaki kenar eşit.', 'Eşlik → şekil ve boyut tamamen aynı.'] },
  'ucgenlerde benzerlik': { points: ['AA: iki açı eşit olursa üçgenler benzerdir.', 'KAK: iki kenar oranı eşit ve aralarındaki açı eşit.', 'KKK: üç kenar oranı eşit.', 'Benzer üçgenlerde alanlar oranı, kenar oranının karesidir.'] },
  'uzaklik ve orta nokta': { points: ['İki nokta arası uzaklık: d = √[(x₂−x₁)² + (y₂−y₁)²]', 'Orta nokta: M = ((x₁+x₂)/2, (y₁+y₂)/2)'], formula: 'd = √[(x₂−x₁)² + (y₂−y₁)²]' },
  'paralelkenar ve dikdortgen': { points: ['Paralelkenar: karşılıklı kenarlar paralel ve eşit; karşılıklı açılar eşit.', 'Dikdörtgen: 4 dik açı; köşegenler eşit ve birbirini ikiye böler.', 'Dikdörtgen bir özel paralelkenardır.'] },
  'kare ve eskenar dortgen': { points: ['Kare: 4 eşit kenar + 4 dik açı; köşegenler eşit, dik ve açıortay.', 'Eşkenar dörtgen: 4 eşit kenar; köşegenler dik, birbirini ikiye böler.', 'Kare bir özel eşkenar dörtgendir.'] },
  'yamuk': { points: ['Yamuk: yalnızca bir çifti paralel kenar.', 'İkizkenar yamuk: paralel olmayan kenarları eşit; köşegenler eşit.', 'Alan = ((a+b)/2) × h (a, b: paralel kenarlar; h: yükseklik).'], formula: 'A = ½ × (a+b) × h' },
  'cember ve daire kavramlari': { points: ['Çember: merkeze eşit uzaklıktaki noktalar kümesi.', 'Yarıçap (r), çap (d = 2r), kiriş, yay, teğet temel kavramlardır.', 'Daire: çember + içi.'] },
  'cemberde acilar': { points: ['Merkez açısı: merkeze sahip açı.', 'Çevre açısı: çember üzerindeki bir noktadan çizilen açı.', 'Çevre açısı = ½ × merkez açısı (aynı yayı gören açılar için).'], formula: 'Çevre açısı = ½ × merkez açısı' },
  'cevre ve alan hesaplamalari': { points: ['Daire çevresi: C = 2πr', 'Daire alanı: A = πr²', 'Daire dilimi alanı: A = (α/360°) × πr²'], formula: 'C = 2πr  |  A = πr²' },
  'prizmalar': { points: ['Prizma: iki paralel eş taban ve dikdörtgen yan yüzler.', 'Yanal alan = taban çevresi × yükseklik.', 'Hacim = taban alanı × yükseklik.'], formula: 'V = A_taban × h' },
  'silindir koni ve kure': { points: ['Silindir: V = πr²h | Yanal A = 2πrh.', 'Koni: V = ⅓πr²h | Yanal A = πrl (l: eğik yükseklik).', 'Küre: V = (4/3)πr³ | Yüzey A = 4πr².'], formula: 'V_silindir = πr²h | V_küre = (4/3)πr³' },
  'sayma yontemleri': { points: ['Çarpma ilkesi: art arda seçim sayıları çarpılır.', 'n nesneden r seçim: permütasyon veya kombinasyon.', 'Ağaç diyagramı tüm olasılıkları sistematik listeler.'] },
  'permutasyon ve kombinasyon': { points: ['Permütasyon (sıra önemli): P(n,r) = n!/(n−r)!', 'Kombinasyon (sıra önemsiz): C(n,r) = n! / (r! × (n−r)!)'], formula: 'C(n,r) = n! / (r!(n-r)!)' },
  'olasilik': { points: ['Klasik olasılık: P(A) = (olumlu sonuç) / (toplam eşit olası sonuç).', 'P(A) ∈ [0, 1]; P(imkânsız) = 0, P(kesin) = 1.', 'Bileşik olaylar: P(A ve B), P(A veya B) = P(A) + P(B) − P(A∩B).'], formula: 'P(A) = n(A)/n(S)' },
  'istatistik ve veri yorumlama': { points: ['Ortalama: Σx/n. Ortanca: sıralı listenin ortası. Tepe değer: en sık tekrar eden.', 'Standart sapma: verilerin ortalamadan ne kadar saptığını gösterir.', 'Histogram, çizgi grafiği, kutu-bıkıyık grafiği kullanılır.'] },

  // ── 8. Sınıf Türkçe ─────────────────────────────────────────────────────────
  'gercek mecaz yan ve terim anlam': { points: ['Gerçek anlam: sözcüğün temel anlamı.', 'Mecaz anlam: bağlamda kazanılan örtmeceli anlam.', 'Yan anlam: gerçek anlamdan türeyen ikincil anlam.', 'Terim anlam: bir bilim dalına özgü sabit anlam (açı, hücre).'] },
  'sozcuk iliskileri': { points: ['Eş anlam: aynı kavramı karşılar (hız = sürat).', 'Yakın anlam: nüanslı ayrım (korku, panik, kaygı).', 'Karşıt anlam: zıt kavram. Sesteş: yazılış aynı, anlam farklı.'] },
  'deyim ve atasozu': { points: ['Deyim: kalıplaşmış mecazlı anlatım; cümleye dahil edilir.', 'Atasözü: toplumsal deneyimden doğan yargı cümlesi.', 'İkisi de sözlükte anlam kazanmış sabit ifadelerdir.'] },
  'kaliplasmis soz gruplari': { points: ['İkileme: aynı veya yakın sözcüklerin tekrarı (gide gide, ağır başlı).', 'Kalıp söz: selamlama, vedalaşma ifadeleri (güle güle, geçmiş olsun).', 'Anlamları sabittir, değiştirilemez.'] },
  'oznel ve nesnel yargilar': { points: ['Öznel yargı: kişiden kişiye değişen, kanıtlanamaz (güzel, iyi).', 'Nesnel yargı: doğrulanabilir, ölçülebilir, kişisel olmayan.', 'Test: "Herkes aynı şeyi söyler mi?" → nesnel. Hayır → öznel.'] },
  'nedensellik ve kosul iliskileri': { points: ['Neden-sonuç: "çünkü, bu nedenle, dolayısıyla" bağlacı.', 'Koşul: "eğer, -se/-sa, meğer" sözcükleri.', 'Amaç-sonuç: "için, diye, amacıyla" sözcükleri.'] },
  'ana dusunce ve yardimci dusunceler': { points: ['Ana düşünce: metnin verilmek istediği temel mesaj.', 'Yardımcı düşünce: ana düşünceyi destekleyen ayrıntı.', 'Ana düşünce çoğunlukla bir yargı cümlesiyle ifade edilir.'] },
  'paragraf turleri': { points: ['Giriş paragrafı: konuyu tanıtır, ilgi çeker.', 'Gelişme paragrafı: ana düşünceyi kanıt ve örneklerle geliştirir.', 'Sonuç paragrafı: metnin ana mesajını toparlar.'] },
  'roman ve hikaye': { points: ['Hikâye (kısa): tek olay örgüsü, az karakter, kısa zaman.', 'Roman: birden fazla olay örgüsü, geniş karakter kadrosu, uzun süreç.', 'Ortak ögeler: kişi, mekân, zaman, olay.'] },
  'makale ve deneme': { points: ['Makale: bilimsel verilerle desteklenen nesnel metin; kanıtlama amacı.', 'Deneme: yazarın öznel görüşünü yansıtır, kanıtlama zorunluluğu yok.', 'İkisi de düşünce yazısıdır ama tonları farklıdır.'] },
  'haber ve biyografi': { points: ['Haber metni: kim, ne, nerede, ne zaman, neden, nasıl sorularını yanıtlar.', 'Biyografi: başka birinin hayatını anlatan nesnel metin.', 'Otobiyografi: yazarın kendi yaşamını anlattığı öznel metin.'] },
  'sozcuk turleri (kapsamli tekrar)': { points: ['İsim, sıfat, zamir, zarf, fiil, bağlaç, edat, ünlem.', 'Sözcük türü cümledeki kullanıma göre belirlenir.', 'Bir sözcük farklı bağlamlarda farklı türde olabilir.'] },
  'fiil catilari': { points: ['Etken: özne eylemi yapar. Edilgen: özne belirsiz, -(ı)l/-in eki.', 'Dönüşlü: özne kendi kendine yapar. İşteş: karşılıklı/birlikte.', 'Oldurgan/ettirgen: özne eylemi başkasına yaptırır.'] },
  'cumle donusumleri': { points: ['Birden fazla cümleyi birleştirme: bağlaç kullanımı.', 'Cümle türünü değiştirme: etken↔edilgen, olumlu↔olumsuz.', 'Kısa cümleleri birleştirirken anlam kayması olmamalı.'] },
  'paragraf tamamlama ve siralama': { points: ['Dağınık cümleleri mantık sırasına göre diz.', 'Bağlaç ve zamirler sıralama ipucu verir (sonra, bu nedenle, ayrıca).', 'Konu bütünlüğüne dikkat et.'] },
  'grafik ve tablo yorumlama': { points: ['Grafikte eksenleri, ölçeği ve başlığı oku.', 'En yüksek/düşük değer, eğilim ve karşılaştırma sorularına bak.', 'Tablo yorumlarken yüzde ve oran hesabı yapılabilir.'] },

  // ── 8. Sınıf Fen Bilimleri ───────────────────────────────────────────────────
  'dunyanin hareketleri ve mevsimlerin olusumu': { points: ['Eksen eğikliği (23,5°) ve yıllık hareket mevsimleri oluşturur.', 'Yaz: Kuzey Yarımküre Güneş\'e yakın — sıcak.', 'Kış: Kuzey Yarımküre Güneş\'e uzak — soğuk.'], tip: 'Mevsimler Dünya\'nın Güneş\'e uzaklığından değil, eksen eğikliğinden kaynaklanır.' },
  'iklim elemanlari': { points: ['Sıcaklık, nem, yağış, rüzgâr ve basınç iklim elemanlarıdır.', 'Enleme bağlı sıcaklık değişimi en önemli etkendir.', 'İklim elemanları birbirini etkiler (nem → yağış).'] },
  'iklim degisikligi ve kuresel isinma': { points: ['Küresel ısınma: sera gazlarının (CO₂, CH₄) artmasıyla sıcaklık artışı.', 'Sera etkisi: atmosferin ısıyı tutması doğal bir süreçtir; aşırıya kaçmak tehlikelidir.', 'Sonuçlar: buzul erimesi, deniz seviyesi yükselişi, aşırı hava olayları.'] },
  'dna yapisi ve nukleotitler': { points: ['DNA çift sarmal yapıda; şeker, fosfat ve baz birimlerinden oluşur.', 'Bazlar: Adenin (A), Timin (T), Guanin (G), Sitozin (C).', 'A-T ve G-C çiftleri oluşur; bu kural Chargaff Kuralı.'], formula: 'A ile T | G ile C eşleşir' },
  'gen kavrami ve protein sentezi': { points: ['Gen: belirli bir proteini kodlayan DNA bölgesi.', 'mRNA: DNA\'dan okunan mesaj RNA.', 'Ribozomda mRNA şifresine göre amino asitler dizilerek protein oluşur.'] },
  'mutasyon ve modifikasyon': { points: ['Mutasyon: DNA dizisinde kalıcı değişiklik → aktarılabilir.', 'Modifikasyon: çevre etkisiyle geçici değişiklik → aktarılmaz.', 'Radyasyon, kimyasal maddeler, UV mutasyona neden olabilir.'] },
  'kalitsal hastaliklar': { points: ['Down sendromu: 21. kromozom trisomisi.', 'Renk körlüğü: X\'e bağlı çekinik; erkeklerde sık.', 'Orak hücreli anemi: hemoglobin genindeki mutasyon.', 'Genetik danışmanlık aile planlamasına yardımcı olur.'] },
  'katilarda basinc': { points: ['Basınç: birim alana uygulanan kuvvet.', 'P = F/A (Pa = N/m²)', 'Keskin aletler az yüzey → yüksek basınç.'], formula: 'P = F/A' },
  'sivi basinci': { points: ['Sıvı basıncı derinlikle artar.', 'P = d × g × h (d: yoğunluk, g: 10 m/s², h: derinlik).', 'Arşimet: sıvıya batırılan cisim, yerinden ettiği sıvının ağırlığı kadar kaldırma kuvveti alır.'], formula: 'P = d × g × h  |  F_kaldırma = d_sıvı × V × g' },
  'hava basinci ve atmosfer': { points: ['Atmosfer basıncı 1 atm = 101 325 Pa.', 'Yükseldikçe hava basıncı azalır.', 'Barometre hava basıncını ölçer.'] },
  'kimyasal tepkimeler': { points: ['Sentez: A + B → AB. Ayrışma: AB → A + B.', 'Yanma: yakıt + O₂ → CO₂ + H₂O + enerji.', 'Yer değiştirme: A + BC → AC + B.'] },
  'endustride kimya': { points: ['Gübre: amonyak sentezi (Haber–Bosch); tarımsal verim.', 'Plastik: polimer; petrol türevi.', 'İlaç: organik kimya; aktif madde sentezi.'] },
  'kimyasal gubre ve temizlik malzemeleri': { points: ['Kimyasal gübre toprak verimliliğini artırır; aşırı kullanım su kirliliğine yol açar.', 'Deterjan: yüzey gerilimini düşürerek yağı suya karıştırır.', 'Fosfatlı deterjanlara bağlı alg patlaması (ötrofikasyon) sorunu.'] },
  'elektrik akimi ve gerilim': { points: ['Elektrik akımı: elektron akışı; birimi Amper (A).', 'Gerilim: potansiyel fark; birimi Volt (V).', 'Bir devrede akım olması için kapalı devre gereklidir.'] },
  'direnc ve ohm yasasi': { points: ['Direnç: akım akışına karşı koyma; birimi Ohm (Ω).', 'Ohm Yasası: V = I × R', 'Direnç malzemeye, uzunluğa ve kesit alanına bağlıdır.'], formula: 'V = I × R' },
  'seri ve paralel devreler': { points: ['Seri: akım aynı, gerilim bölüşülür; R_toplam = R₁+R₂.', 'Paralel: gerilim aynı, akım bölüşülür; 1/R_toplam = 1/R₁+1/R₂.'], formula: 'Seri: R_t = R₁+R₂ | Paralel: 1/R_t = 1/R₁+1/R₂' },
  'elektrik enerjisi ve guc': { points: ['Güç: birim zamanda harcanan enerji; P = V × I (Watt).', 'Enerji: E = P × t (Joule veya kWh).', '1 kWh = 3 600 000 J; elektrik faturasında kWh kullanılır.'], formula: 'P = V × I  |  E = P × t' },
  'duzlem aynalar': { points: ['Görüntü: sanal, dik, cisimle eşit boyutta.', 'Nesne-ayna uzaklığı = ayna-görüntü uzaklığı.', 'Sol-sağ ters görünür (yan ters görüntü).'] },
  'kuresel aynalar': { points: ['Çukur ayna (konkav): ışıkları odak noktasında toplar; projeksiyon, teleskop.', 'Tümsek ayna (konveks): ışıkları yayar; geniş görüş alanı, dikiz aynası.', 'Ayna formülü: 1/f = 1/u + 1/v.'], formula: '1/f = 1/u + 1/v' },
  'ince mercekler': { points: ['Toplayıcı (konveks): uzaktaki nesneleri odak noktasında toplar; büyüteç, gözlük (+).', 'Dağıtıcı (konkav): ışıkları yayar; miyopluk gözlüğü (−).', 'Mercek formülü: 1/f = 1/u + 1/v.'] },
  'isigin kirilmasi ve snell yasasi': { points: ['Snell Yasası: n₁ sin θ₁ = n₂ sin θ₂', 'Yoğun ortama geçişte kırılma açısı küçülür.', 'Tam iç yansıma: ışık yoğun → seyrek ortam ve açı kritik açıyı geçince geri yansır.'], formula: 'n₁ sin θ₁ = n₂ sin θ₂' },

  // ── 8. Sınıf T.C. İnkılap Tarihi ────────────────────────────────────────────
  'mustafa kemalin hayati ve egitimi': { points: ['1881\'de Selanik\'te doğdu.', 'Askeri okullarda eğitim aldı: Selanik Askeri Rüşdiyesi → Manastır → Harb Okulu.', 'Çanakkale\'de Anafartalar komutanlığıyla ün kazandı.'] },
  'i. dunya savasi ve osmanli': { points: ['Osmanlı Almanya safında savaşa girdi (1914).', 'Çanakkale: İngiliz-Fransız kuvvetleri püskürtüldü (1915).', 'Savaşın sonu: Osmanlı yenildi, toprak kayıpları başladı.'] },
  'mondros ateskesi ve sonuclari': { points: ['1918\'de imzalanan Mondros Ateşkesi Osmanlı\'yı savunmasız bıraktı.', 'İtilaf devletleri stratejik noktaları işgal etti.', 'Toplumda "Ya istiklal ya ölüm" ruhu doğdu.'] },
  'milli cemiyetler ve kuvayi milliye': { points: ['Müdafaa-i Hukuk cemiyetleri işgale karşı halkı örgütledi.', 'Kuvayı Milliye: düzenli ordu kurulana kadar işgale direnen halk kuvvetleri.', 'Batı Anadolu\'da Yunan işgaline karşı ilk direnişler başladı.'] },
  'kongreler': { points: ['Havza Genelgesi (1919): ulusal direniş çağrısı.', 'Erzurum Kongresi (1919): doğu illerinin savunması için bölgesel kararlar.', 'Sivas Kongresi (1919): ulusal birlik kararları alındı; Heyet-i Temsiliye kuruldu.'] },
  'tbmmnin acilmasi': { points: ['23 Nisan 1920\'de Ankara\'da TBMM açıldı.', '"Egemenlik kayıtsız şartsız milletindir."', 'TBMM hem yasama hem yürütme yetkisini üstlendi.'] },
  'kurtulus savasi cepheleri': { points: ['Doğu Cephesi: Ermeni saldırıları püskürtüldü (Kars Antlaşması 1921).', 'Güney Cephesi: Fransızlarla Ankara Antlaşması (1921).', 'Batı Cephesi: Yunan ordusuna karşı İnönü, Sakarya ve Büyük Taarruz.'] },
  'buyuk taarruz ve mudanya': { points: ['Büyük Taarruz 26 Ağustos 1922\'de başladı; 9 Eylül\'de İzmir\'e ulaşıldı.', 'Mudanya Ateşkesi (11 Ekim 1922): Doğu Trakya geri alındı.', 'Savaşın fiilî sona ermesi.'] },
  'lozan baris antlasmasi': { points: ['24 Temmuz 1923\'te imzalandı.', 'Kapitülasyonlar kaldırıldı; Türk egemenliği tanındı.', 'Boğazlar Türkiye\'ye bırakıldı; nüfus mübadelesi yapıldı.'], tip: 'Lozan, Sevr\'in reddi ve yeni devletin uluslararası tanınmasıdır.' },
  'siyasi inkilaplar': { points: ['Saltanat 1 Kasım 1922\'de kaldırıldı.', 'Cumhuriyet 29 Ekim 1923\'te ilan edildi.', 'Halifelik 3 Mart 1924\'te kaldırıldı.'] },
  'hukuk inkilaplari': { points: ['Medeni Kanun (1926): Avrupa\'dan alındı; herkese eşit hukuki statü.', 'Ceza Kanunu ve Ticaret Kanunu da Avrupa\'dan uyarlandı.', 'Kadınlara medeni haklar verildi.'] },
  'egitim ve kultur inkilaplari': { points: ['Tevhid-i Tedrisat (1924): tüm eğitim tek çatı altında.', 'Harf İnkılabı (1928): Latin alfabesi benimsendi.', 'Üniversite Reformu (1933): çağdaş üniversite anlayışı.'] },
  'toplumsal ve ekonomik inkilaplar': { points: ['Kıyafet İnkılabı (1925): şapka zorunlu, sarık yasaklandı.', 'İzmir İktisat Kongresi (1923): milli ekonomi modeli.', 'Devletçilik: KİT\'ler kuruldu; demiryolu, fabrika yatırımları.'] },
  'ataturk ilkeleri': { points: ['Cumhuriyetçilik: egemenlik milletin.', 'Milliyetçilik: Türk milli kimliği.', 'Halkçılık: kanun önünde eşitlik.', 'Devletçilik: devlet ekonomik kalkınmayı yönlendirir.', 'Laiklik: din ve devlet işlerinin ayrılması.', 'Devrimcilik (İnkılapçılık): değişimin sürekliliği.'] },
  'ataturkun kisiligi ve liderligi': { points: ['Stratejik öngörü, kararlılık ve güçlü iletişim yeteneği.', '"Ne mutlu Türküm diyene!" söylemi ulusal kimliği pekiştirdi.', 'Gençliğe güvenen, bilimi rehber edinen bir önder.'] },
  'ataturkun dis politikasi': { points: ['"Yurtta Sulh, Cihanda Sulh" temel ilkesi.', 'Milletler Cemiyeti\'ne üyelik (1932), komşularla anlaşmalar.', 'Balkan Antantı ve Sadabat Paktı bölgesel barışı hedefledi.'] },
  'ataturkun mirasi ve onemi': { points: ['Laik, demokratik Türkiye Cumhuriyeti\'nin kurucusu.', 'Kadın hakları, eğitim reformu, hukuk birliği kalıcı değişimler.', '10 Kasım anma törenleriyle hatırası yaşatılır.'] },

  // ── 8. Sınıf Din Kültürü ─────────────────────────────────────────────────────
  'kaza ve kader inanci': { points: ['Kader: Allah\'ın her şeyi önceden bilmesi.', 'Kaza: kaderin zamana bağlı gerçekleşmesi.', 'İman esaslarından biridir; insanı sorumluluktan kurtarmaz.'] },
  'insanin ozgur iradesi': { points: ['İnsan irade sahibidir; tercihler ona aittir.', 'Kader inancı özgür iradeyi ortadan kaldırmaz.', 'Kader bir rehberdir, kader kurbanı olmak yanlıştır.'] },
  'tevekkul ve sorumluluk': { points: ['Tevekkül: çalıştıktan sonra Allah\'a güvenmek.', '"Deveni bağla, sonra tevekkül et" hadisi özeti.', 'Tembellik tevekkül değildir; tevekkül eylemi destekler.'] },
  'peygamberlerin sifatlari': { points: ['Sıdk: doğruluk. Emanet: güvenilirlik. Fetanet: akıllılık.', 'İsmet: günahsızlık. Tebliğ: ilahi mesajı iletme.', 'Bu sıfatlar peygamberlik görevinin güvenilirliğini gösterir.'] },
  'secili peygamberlerin hayati': { points: ['Hz. İbrahim: tevhid inancının öncüsü, Kâbe\'nin inşası.', 'Hz. Musa: Tevrat, Firavun\'a karşı mücadele.', 'Hz. İsa: İncil, şefkat ve merhamet.', 'Hz. Muhammed: son peygamber, Kur\'an.'] },
  'peygamberlere iman': { points: ['Tüm peygamberlere inanmak iman şartıdır.', 'Peygamberler Allah\'ın mesajını eksiksiz iletmiştir.', 'Bir peygamberi reddetmek diğerlerini reddetmek gibidir.'] },
  'guzel ahlak ve erdemler': { points: ['Adalet: herkese hakkını vermek.', 'Dürüstlük: söz, fiil ve niyet uyumu.', 'Sabır: zorluklara rağmen doğruda kalmak.', 'Hz. Peygamber "Güzel ahlakı tamamlamak için gönderildim" buyurdu.'] },
  'toplumsal degerler': { points: ['Sosyal adalet: ekonomik eşitsizliği azaltma.', 'Dayanışma: zekât, sadaka, komşuluk hakkı.', 'Paylaşım: "Komşusu açken tok uyuyan bizden değildir" hadisi.'] },
  'kotu huylardan kacinma': { points: ['Kibir: kendini üstün görme, İslam\'da kesinlikle yasak.', 'Haset: başkasının nimetini çekememezlik.', 'Yalan: güvenin temelini yıkan davranış.', 'Bu huylar hem bireye hem topluma zarar verir.'] },
  'islamda yorum gelenegi': { points: ['Fıkıh: İslam hukukunu sistematize eden ilim.', 'Dört büyük mezhep: Hanefi, Maliki, Şafii, Hanbeli.', 'Mezhepler Kur\'an yorumunda oluşan farklı metodolojileri temsil eder.'] },
  'dini hosgoru ve diyalog': { points: ['İslam\'da "Sizin dininiz size, benimki bana" prensibi.', 'Farklı din mensuplarıyla saygı çerçevesinde diyalog.', 'Dinlerarası diyalog barışa katkı sağlar.'] },
  'gunumuz din anlayisi': { points: ['Dini istismar: dini kişisel çıkar için kullanma.', 'Sağlıklı din anlayışı: sevgiye ve barışa dayalı, akılcı.', 'Terör ve şiddeti meşrulaştırmak için din kullanılamaz.'] },

  // ── 8. Sınıf İngilizce ───────────────────────────────────────────────────────
  'household chores': { points: ['Vocabulary: do the dishes, vacuum, mop, take out the trash, do the laundry.', 'Use "have to / must" for obligations: "I have to tidy my room."', 'Discuss fair distribution of chores in a household.'] },
  'responsibilities and obligations': { points: ['Must: strong obligation. Have to: external rule. Should: advice.', 'Negative: mustn\'t (forbidden) vs. don\'t have to (not necessary).', 'Practice: "Students must attend class / don\'t have to wear a uniform."'] },
  'teenage issues': { points: ['Topics: peer pressure, social media, self-esteem, identity.', 'Express feelings: "I feel overwhelmed/anxious/confident."', 'Vocabulary: adolescence, independence, role model, conflict.'] },
  'expressing opinions': { points: ['Agreeing: "Absolutely, I agree with you."', 'Disagreeing: "I\'m afraid I disagree because…"', 'Neutral: "That\'s an interesting point, but…"', 'Opinion starters: "In my opinion / Personally / I believe…"'] },
  'internet and digital world': { points: ['Vocabulary: browsing, download, upload, social network, algorithm.', 'Describe online activities using present continuous: "She is streaming."', 'The internet connects billions globally.'] },
  'online safety': { points: ['Protect personal data: never share passwords or home address online.', 'Cyberbullying: report it, don\'t respond aggressively.', 'Digital footprint: every action online leaves a trace.'] },
  'food and recipes': { points: ['Sequence language: first, next, then, after that, finally.', 'Imperative for instructions: "Chop the onions. Add salt."', 'Measurements: a cup of, a tablespoon of, 200 grams of.'] },
  'quantities and measurements': { points: ['Countable vs uncountable: apples/sugar, eggs/flour.', 'Quantifiers: a few, a little, some, any, much, many.', 'Metric: grams, kilograms, litres, millilitres.'] },
  'types of disasters': { points: ['Natural: earthquake, tsunami, volcanic eruption, hurricane, flood, drought.', 'Describe using passive: "The city was destroyed by the earthquake."', 'Vocabulary: magnitude, epicentre, evacuation, relief.'] },
  'emergency and response': { points: ['Emergency phrases: "Call 112!", "Evacuate the building!"', 'Useful verbs: rescue, survive, shelter, evacuate, alert.', 'Giving instructions: "Don\'t panic. Stay calm and follow the signs."'] },
  'scientific discoveries': { points: ['Key vocabulary: discover, invent, breakthrough, experiment, theory.', 'Passive voice for discoveries: "Penicillin was discovered by Fleming."', 'Discuss famous scientists and their achievements.'] },
  'future predictions': { points: ['Will: definite prediction. Going to: planned future.', 'May/might: uncertain possibility.', '"In 2050, robots will do most factory jobs." (prediction with will)'] },
  'famous people and biographies': { points: ['Biography structure: birth, early life, achievements, legacy.', 'Past simple for completed events: "She was born in…"', 'Key vocabulary: pioneer, innovator, legacy, contribution.'] },
  'cultural exchange': { points: ['Discuss traditions, food, festivals from different countries.', 'Compare cultures: "In Turkey we celebrate…, whereas in Japan…"', 'Cultural respect: avoid stereotypes; focus on shared values.'] },
}

export function getTopicSummary(topicName: string): TopicSummary | null {
  const key = topicName
    .replace(/[ıİ]/g, 'i')
    .replace(/[şŞ]/g, 's')
    .replace(/[ğĞ]/g, 'g')
    .replace(/[üÜ]/g, 'u')
    .replace(/[öÖ]/g, 'o')
    .replace(/[çÇ]/g, 'c')
    .replace(/[âÂ]/g, 'a')
    .replace(/[îÎ]/g, 'i')
    .replace(/[ûÛ]/g, 'u')
    .replace(/['']/g, '')
    .replace(/,/g, '')
    .toLowerCase()
    .trim()
  return TOPIC_SUMMARIES[key] ?? null
}
