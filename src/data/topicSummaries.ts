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

/**
 * Konu kimliğine bağlı özetler; ada göre eşleşen TOPIC_SUMMARIES listesinden önce gelir.
 * İki sınıfta aynı adı taşıyan konular (ör. Besin Zinciri) karışmasın diye yeni özetler buraya eklenir.
 */
export const TOPIC_SUMMARIES_BY_TOPIC_ID: Record<string, TopicSummary> = {
  '7-din-u1-t4': {
    points: [
      'Varlıklar âlemi görünen (insan, hayvan, bitki) ve görünmeyen (melek, cin, şeytan) varlıklardan oluşur.',
      'Melekler nurdan yaratılmıştır; yemez, içmez, uyumaz ve Allah\'ın emirlerini eksiksiz yerine getirirler.',
      'Dört büyük melek: Cebrail (vahiy getirir), Mikâil (tabiat olaylarıyla görevlidir), İsrafil (sûra üfler), Azrail (can alır).',
      'Kirâmen Kâtibîn insanın yaptıklarını yazar, Hafaza melekleri insanı korur, Münker ve Nekir kabirde soru sorar.',
    ],
    tip: 'Nâs suresinde insanlardan ve cinlerden gelen kötü düşüncelere karşı Allah\'a sığınmak öğretilir.',
  },
  '7-din-u1-t5': {
    points: [
      'Dünya hayatı geçicidir ve bir imtihan yeridir; ahiret hayatı ise sonsuzdur.',
      'Aşamalar: ölüm, kabir (berzah), kıyamet (İsrafil\'in sûra üflemesi), yeniden diriliş (ba\'s), mahşerde toplanma (haşr), hesap, mizan, cennet veya cehennem.',
      'Amel defteri insanın dünyada yaptıklarının kaydıdır; mizan iyilik ve kötülüklerin tartılmasıdır.',
      'Hesap gününde kimseye haksızlık yapılmaz, herkes yaptığının karşılığını görür.',
    ],
    tip: 'Sıralamayı aklında tut: ölüm → kabir → kıyamet → diriliş → mahşer → hesap ve mizan → cennet / cehennem.',
  },
  '7-din-u1-t6': {
    points: [
      'Her davranışının meleklerce kaydedildiğine inanan kişi, yalnızken de doğru davranmaya özen gösterir.',
      'Ahirete inanan insan sorumluluk sahibi olur; kul hakkından ve haksızlıktan sakınır.',
      'Ahiret inancı zorluklar ve kayıplar karşısında insana umut ve sabır verir.',
      'İyiliğin karşılıksız kalmayacağını bilmek, insanı yardımlaşmaya ve iyilik yapmaya teşvik eder.',
    ],
    tip: 'Sorularda "inancın davranışa etkisi" istenir: verilen örnekteki davranışı (dürüstlük, sabır, yardımlaşma) bul.',
  },
  '7-din-u2-t1': {
    points: [
      'Hz. Muhammed\'e ilk vahiy 610 yılında Hira Mağarası\'nda, Alak suresinin ilk ayetleriyle ("Oku!") geldi.',
      'İlk Müslümanlar: Hz. Hatice, Hz. Ali, Hz. Zeyd ve Hz. Ebu Bekir\'dir.',
      'Yaklaşık üç yıl yakın çevreyi gizlice davetten sonra Safa Tepesi\'nde açık davet başladı.',
      'Mekkeliler Müslümanlara baskı ve boykot uyguladı; bir grup Müslüman 615\'te Habeşistan\'a hicret etti.',
      'Hz. Hatice ile Ebu Talib\'in vefat ettiği yıla Hüzün Yılı denir; ardından Taif yolculuğu ile İsra ve Miraç olayı yaşandı.',
    ],
    tip: 'Mekke döneminde daha çok iman ve ahlak konuları öne çıkar.',
  },
  '7-din-u2-t2': {
    points: [
      'Hicret, Müslümanların 622 yılında Mekke\'den Medine\'ye (o zamanki adıyla Yesrib) göç etmesidir.',
      'Akabe Biatları ile Medineliler Hz. Muhammed\'i ve Müslümanları koruyacaklarına söz verdi.',
      'Hz. Muhammed yola çıkarken yanındaki emanetleri sahiplerine vermesi için Hz. Ali\'yi görevlendirdi.',
      'Yol arkadaşı Hz. Ebu Bekir\'di; Sevr Mağarası\'nda gizlendiler ve Kuba\'da ilk mescidi yaptılar.',
    ],
    tip: 'Hicret eden Mekkelilere muhacir, onlara kucak açan Medinelilere ensar denir. Hicret, hicri takvimin başlangıcı kabul edilmiştir.',
  },
  '7-din-u2-t4': {
    points: [
      'Mescid-i Nebi ibadet, eğitim ve danışma merkezi olarak yapıldı; Suffe\'de öğrenciler yetişti.',
      'Muhacir ile ensar kardeş ilan edildi; Medine Sözleşmesi ile farklı inançtan topluluklar birlikte yaşama kuralları belirledi.',
      'Bedir (624), Uhud (625) ve Hendek (627) savaşlarını Hudeybiye Barışı (628) ve Mekke\'nin Fethi (630) izledi.',
      '632\'deki Veda Hutbesi\'nde can, mal ve onur dokunulmazlığı, eşitlik ve kadın hakları vurgulandı; Hz. Muhammed aynı yıl Medine\'de vefat etti.',
    ],
    tip: 'Nasr suresi Allah\'ın yardımını ve fethi, Kâfirun suresi inanç konusundaki kararlılığı anlatır.',
  },
  '7-din-u3-t5': {
    points: [
      'Kurban, Allah\'a yaklaşmak amacıyla Kurban Bayramı günlerinde belirli hayvanları usulüne uygun kesmektir.',
      'Dinen zengin sayılan, akıllı ve ergenlik çağına ulaşmış Müslümanlar kurban keser.',
      'Koyun ve keçi bir kişi için; sığır ve deve yedi kişiye kadar ortak kesilebilir.',
      'Etin bir kısmı yoksullara, bir kısmı akraba ve komşulara verilir, bir kısmı eve ayrılır. Hayvana eziyet edilmez, çevre temiz tutulur.',
    ],
    tip: 'Adak kurbanı, bir dileğe bağlı olarak verilen söz üzerine kesilir. Kurbanda aslolan takva, yani Allah\'a saygıdır.',
  },
  '7-din-u3-t6': {
    points: [
      'Hacca gidenler dualarla uğurlanır, dönüşte karşılanır; hac dönüşünde zemzem ve hurma ikram edilir.',
      'Kurban Bayramı\'nda bayramlaşma, büyükleri ziyaret ve et paylaşımı akrabalık ve komşuluk bağlarını güçlendirir.',
      'Hac ve kurban; türkülerimize, ilahilerimize, atasözlerimize ve el sanatlarımıza da yansımıştır.',
      'Osmanlı\'da her yıl Mekke ve Medine\'ye hediyeler götüren Surre Alayı düzenlenirdi.',
    ],
    tip: 'Bu gelenekler ibadetin kendisi değil, kültürümüzdeki yansımalarıdır.',
  },
  '7-din-u5-t1': {
    points: [
      'Din vahye dayanır; din anlayışı ise insanların dini anlama ve yorumlama biçimidir, bu yüzden farklılaşabilir.',
      'Farklılığın sebepleri: insanın yapısı, kültür, coğrafya, toplumsal değişim ve metinlerin farklı anlaşılması.',
      'İnançla ilgili (itikadi) yorumlar: Mâtürîdîlik ve Eş\'arîlik.',
      'Fıkhi (amelî) yorumlar: Hanefilik, Şafiilik, Malikilik, Hanbelilik ve Caferilik.',
    ],
    tip: 'Yorum farklılıkları dinin özünde değil, anlaşılmasındadır; bir zenginlik ve kolaylık olarak görülür.',
  },
  '7-din-u5-t2': {
    points: [
      'Tasavvuf, kalbi kötü huylardan arındırıp güzel ahlaka ve Allah sevgisine ulaşmayı amaçlayan yoldur.',
      'Yesevilik: Ahmet Yesevi, Divan-ı Hikmet. Mevlevilik: Mevlânâ, Mesnevi ve sema.',
      'Kadirilik: Abdülkadir Geylani. Nakşibendilik: Bahaeddin Nakşibend.',
      'Tasavvuf büyükleri hoşgörü, tevazu ve insan sevgisiyle Anadolu\'nun kültürünü derinden etkilemiştir.',
    ],
    tip: 'Öncü ile yorumu eşleştir: Yesevi–Yesevilik, Mevlânâ–Mevlevilik, Geylani–Kadirilik.',
  },
  '7-din-u5-t3': {
    points: [
      'Alevilik; Hz. Muhammed ve Ehl-i Beyt sevgisini, Hz. Ali\'ye bağlılığı esas alan İslam içindeki bir yorumdur.',
      'Bektaşilik, Hacı Bektaş Veli\'nin görüşleri etrafında oluşmuştur; Makalat onun bilinen eseridir.',
      'Cem, dedenin yönetiminde toplu yapılır; on iki hizmet görülür, semah dönülür, rızalık alınır.',
      'Muharrem ayında oruç tutulur, ardından aşure paylaşılır. "Eline, beline, diline sahip ol" temel ahlak ilkesidir.',
    ],
    tip: 'Dört Kapı Kırk Makam: şeriat, tarikat, marifet, hakikat.',
  },
  '7-din-u6-t1': {
    points: [
      'Yahudilik: Peygamberi Hz. Musa, kutsal kitabı Tevrat (Tanah içinde Tora), ibadet yeri sinagog (havra), kutsal günü cumartesidir (Şabat).',
      'Hristiyanlık: Hz. İsa etrafında gelişmiştir; kutsal kitabı İncil\'i de içeren Kitab-ı Mukaddes, ibadet yeri kilisedir.',
      'Hristiyanlıkta pazar ayini, vaftiz ve Noel, Paskalya gibi bayramlar vardır; başlıca mezhepler Katoliklik, Ortodoksluk ve Protestanlıktır.',
      'Yahudilik, Hristiyanlık ve İslam vahye dayanan (ilahi) dinler olarak anılır.',
    ],
    tip: 'Semboller: Yahudilikte Davut yıldızı ve menora, Hristiyanlıkta haç.',
  },
  '7-din-u6-t2': {
    points: [
      'Hinduizm Hindistan\'da doğmuştur; belirli bir kurucusu yoktur. Kutsal metinleri Vedalar, ibadet yeri tapınaktır (mandir).',
      'Hinduizmde karma (yapılanların karşılığını görme) ve ruhun yeniden doğması inancı vardır; Ganj Nehri kutsal sayılır.',
      'Budizm, Buda (Siddhartha Gautama) tarafından Hindistan\'da ortaya konmuştur; kutsal metinleri Tripitaka\'dır (Üç Sepet).',
      'Budizmin amacı, istek ve bencilliği yenerek acıdan kurtulmak yani Nirvana\'ya ulaşmaktır.',
    ],
    tip: 'Tüm dinlerde ortak ahlak ilkeleri vardır: doğruluk, iyilik, öldürmemek, çalmamak.',
  },
  '7-fen-u3-t1': {
    points: [
      'Bir cisme kuvvet uygulandığında cisim kuvvet doğrultusunda yol alıyorsa fiziksel anlamda iş yapılmış olur.',
      'Kuvvet veya alınan yol artarsa yapılan iş de artar. İş ve enerjinin birimi joule\'dür (J).',
      'Duvarı itmek (yol yok) ya da çantayla yatay yolda yürümek (taşıma kuvveti yola dik) fiziksel iş değildir.',
      'Enerji, iş yapabilme yeteneğidir; iş yapıldığında enerji aktarılır.',
    ],
    formula: 'İş = Kuvvet × Yol (W = F · x)',
    tip: 'Kuvvet newton, yol metre alınırsa iş joule çıkar.',
  },
  '7-fen-u4-t1': {
    points: [
      'Element aynı cins atomlardan oluşan saf maddedir; demir (Fe), oksijen (O₂) gibi. Sembolle gösterilir.',
      'Bileşik farklı cins atomların belirli oranda birleşmesiyle oluşan saf maddedir; su (H₂O), tuz (NaCl) gibi. Formülle gösterilir.',
      'Bileşik, kendisini oluşturan elementlerin özelliklerini taşımaz ve ancak kimyasal yolla ayrıştırılır.',
      'Molekül, iki ya da daha fazla atomun bağ yaparak oluşturduğu atom grubudur; aynı cins atomlardan da oluşabilir (O₂).',
    ],
    tip: 'Formülde element sembolünün sağ altındaki sayı, o elementin atom sayısını gösterir: CO₂ → 1 C, 2 O.',
  },
  '7-fen-u4-t5': {
    points: [
      'Atom, çekirdek ve çevresindeki elektronlardan oluşur. Çekirdekte proton (+) ve nötron (yüksüz) bulunur.',
      'Elektronlar (−) çekirdeğin çevresinde katmanlarda hareket eder; kütleleri proton ve nötrona göre çok küçüktür.',
      'Nötr atomda proton sayısı elektron sayısına eşittir. Proton sayısı atomun türünü belirler (atom numarası).',
      'Atom fikri zamanla gelişti: Dalton (içi dolu küre), Thomson (üzümlü kek), Rutherford (çekirdekli atom), Bohr (katmanlar), elektron bulutu modeli.',
    ],
    formula: 'Kütle numarası = proton sayısı + nötron sayısı',
    tip: 'Atomun kütlesinin neredeyse tamamı çekirdekte toplanır, hacminin çoğu ise boşluktur.',
  },
  '7-fen-u4-t6': {
    points: [
      'Periyodik tabloda elementler artan atom numarasına göre dizilir; yatay sıralara periyot, düşey sütunlara grup denir.',
      'İlk 18: H, He, Li, Be, B, C, N, O, F, Ne, Na, Mg, Al, Si, P, S, Cl, Ar.',
      'Sembolde ilk harf büyük, varsa ikinci harf küçüktür: Na (sodyum), Mg (magnezyum), Al (alüminyum), Si (silisyum).',
      'Sıra ipuçları: K potasyum, Fe demir, Cu bakır, Ag gümüş, Au altındır; bunlar ilk 18 içinde değildir.',
    ],
    tip: 'Karışanlar: N azot, Na sodyum; P fosfor, K potasyum; C karbon, Cl klor.',
  },
  '7-fen-u5-t4': {
    points: [
      'İnce kenarlı (yakınsak) mercek ortası kalın, kenarları incedir; paralel ışınları odakta toplar.',
      'Kalın kenarlı (ıraksak) mercek ortası ince, kenarları kalındır; paralel ışınları dağıtır.',
      'Hipermetrop (yakını net görememe) ince kenarlı, miyop (uzağı net görememe) kalın kenarlı mercekle düzeltilir.',
      'Mercekler büyüteç, gözlük, mikroskop, teleskop, fotoğraf makinesi ve projeksiyonda kullanılır.',
    ],
    tip: 'Ormana atılan cam şişe ince kenarlı mercek gibi ışığı toplayıp yangına yol açabilir.',
  },
  '7-fen-u6-t5': {
    points: [
      'Yıldızlar, kendi ışığını üreten çok sıcak gaz küreleridir. Rengi sıcaklığını gösterir: mavi en sıcak, kırmızı en soğuk.',
      'Yıldızlar bulutsularda (nebula) doğar; kütlesine göre beyaz cüce, nötron yıldızı ya da kara deliğe dönüşebilir.',
      'Galaksi, yıldızların ve gaz-toz bulutlarının oluşturduğu dev topluluktur. Güneş Sistemi Samanyolu Galaksisi\'ndedir.',
      'Işık yılı, ışığın bir yılda aldığı yoldur; zaman değil uzaklık birimidir.',
    ],
    tip: 'Küçükten büyüğe: gezegen → yıldız → yıldız sistemi → galaksi → evren.',
  },
  '7-fen-u6-t6': {
    points: [
      'Uzay kirliliği; görevi biten uydular, roket parçaları ve çarpışma artıklarının yörüngede kalmasıyla oluşur.',
      'Uzay çöpleri çok hızlı hareket ettiğinden çalışan uydulara ve uzay istasyonlarına zarar verebilir.',
      'Teleskop, uzaktaki gök cisimlerini gözlemlemeye yarar. Mercekli (kırılmalı) ve aynalı (yansıtmalı) türleri vardır.',
      'Gözlemevleri şehir ışıklarından ve nemden uzak, yüksek yerlere kurulur; çünkü ışık kirliliği gözlemi zorlaştırır.',
    ],
    tip: 'Hubble ve James Webb gibi uzay teleskopları atmosferin bozucu etkisinden kurtulmak için uzaydadır.',
  },
  '7-fen-u7-t1': {
    points: [
      'Yol: ağız → yutak → yemek borusu → mide → ince bağırsak → kalın bağırsak → anüs.',
      'Mekanik (fiziksel) sindirim besini küçültür: çiğneme, mide kasılması, safranın yağları parçalaması.',
      'Kimyasal sindirim enzimlerle olur: karbonhidrat ağızda, protein midede, yağ ince bağırsakta başlar.',
      'Besinler ince bağırsaktaki villuslardan kana ve lenfe geçer; suyun geri emilimi kalın bağırsakta yapılır.',
    ],
    tip: 'Karaciğer (safra) ve pankreas (enzim) yardımcı organlardır; besin bu organların içinden geçmez.',
  },
  '7-fen-u7-t2': {
    points: [
      'Kalp dört odacıklıdır: üstte kulakçıklar, altta karıncıklar. Sağ tarafta kirli, sol tarafta temiz kan bulunur.',
      'Atardamar kanı kalpten götürür, toplardamar kalbe getirir, kılcal damarlar hücrelerle madde alışverişi yapar.',
      'Küçük dolaşım kalp–akciğer arasında kanı temizler; büyük dolaşım kalp–vücut arasında oksijen ve besin taşır.',
      'Alyuvar oksijen taşır, akyuvar savunma yapar, kan pulcukları pıhtılaşmayı sağlar.',
    ],
    tip: 'Akciğer atardamarı kirli, akciğer toplardamarı temiz kan taşır. 0 grubu genel verici, AB grubu genel alıcıdır.',
  },
  '7-fen-u7-t3': {
    points: [
      'Yol: burun → yutak → gırtlak → soluk borusu → bronş → bronşçuk → alveol.',
      'Burun havayı ısıtır, nemlendirir ve süzer. Gaz alışverişi alveollerle kılcal damarlar arasında olur.',
      'Soluk alırken diyafram kasılıp düzleşir, göğüs boşluğu genişler, akciğer içi basınç azalır.',
      'Soluk verirken diyafram gevşeyip kubbeleşir, göğüs boşluğu daralır.',
    ],
    tip: 'Alveolden kana oksijen, kandan alveole karbondioksit geçer.',
  },
  '7-fen-u7-t4': {
    points: [
      'Boşaltım, hücrelerde oluşan zararlı atıkların vücuttan uzaklaştırılmasıdır.',
      'İdrarın yolu: böbrek → üreter (idrar borusu) → idrar kesesi → üretra (idrar kanalı).',
      'Böbreğin süzme birimi nefrondur; kan burada süzülür, yararlı maddeler geri emilir.',
      'Akciğer karbondioksit ve su buharı, deri ter, karaciğer zararlı maddeleri dönüştürerek boşaltıma katkı sağlar.',
    ],
    tip: 'Böbrek sağlığı için yeterli su iç, tuzu azalt. Böbrekleri çalışmayan hastalara diyaliz uygulanır.',
  },
  '7-fen-u7-t5': {
    points: [
      'Organ bağışı, kişinin organ veya dokularının tedavi amacıyla başkasına nakledilmesine kendi iradesiyle izin vermesidir.',
      'Ülkemizde 18 yaşını doldurmuş ve akli dengesi yerinde olan herkes bağışçı olabilir.',
      'Kalp, akciğer, karaciğer, böbrek, pankreas ve ince bağırsak ile kornea, kemik iliği gibi dokular nakledilebilir.',
      'Dengeli beslenme, düzenli egzersiz, yeterli uyku ve sigaradan uzak durmak sistemleri korur.',
    ],
    tip: 'Böbreğin biri ve karaciğerin bir bölümü canlı vericiden de alınabilir.',
  },
  '7-fen-u8-t1': {
    points: [
      'Pozitif (+) ve negatif (−) olmak üzere iki tür elektrik yükü vardır.',
      'Aynı cins yükler birbirini iter, zıt cins yükler birbirini çeker.',
      'Nötr cisimde pozitif ve negatif yük sayısı eşittir; yüksüz demek değildir.',
      'Elektron alan cisim negatif, elektron veren cisim pozitif yüklenir. Protonlar cisimden cisme geçmez.',
    ],
    tip: 'Yüklü bir cisim nötr bir cismi de çeker.',
  },
  '7-fen-u8-t2': {
    points: [
      'Sürtünme ile elektriklenme: iki cisim birbirine sürtülür, elektron alan negatif, veren pozitif olur; yükler zıttır.',
      'Dokunma ile elektriklenme: yüklü cisim nötr cisme dokunur, ikisi de aynı cins yükle yüklenir.',
      'Etki ile elektriklenme: yüklü cisim yaklaştırıldığında, dokunmadan nötr cisimdeki yükler ayrışır.',
      'Şimşek, yıldırım, taranan saçın kabarması ve kazak çıkarırken duyulan çıtırtı bu olayın örnekleridir.',
    ],
    tip: 'Ebonit çubuk yün kumaşa sürtülünce negatif, cam çubuk ipek kumaşa sürtülünce pozitif yüklenir.',
  },
  '7-fen-u9-t1': {
    points: [
      'Üreticiler (bitkiler, algler) kendi besinini üretir; tüketiciler besinini diğer canlılardan alır.',
      'Besin zinciri üretici ile başlar: ot → çekirge → kurbağa → yılan → kartal. Ok, enerjinin gittiği yönü gösterir.',
      'Bir basamaktan diğerine enerjinin yaklaşık %10\'u aktarılır; üst basamaklara çıkıldıkça enerji azalır.',
      'Ayrıştırıcılar (bakteri ve mantarlar) ölü canlıları parçalar, her basamakta görev yapar.',
    ],
    tip: 'Zincirdeki bir türün azalması; besinini artırır, onunla beslenenleri azaltır.',
  },
  '7-fen-u9-t2': {
    points: [
      'Su ayak izi, bir kişinin ya da ürünün doğrudan ve dolaylı kullandığı toplam tatlı su miktarıdır.',
      'Mavi: yer altı ve yer üstü suları, yeşil: yağmur suyu, gri: kirlenen suyu temizlemek için gereken su.',
      'Et, pamuk ve kâğıt gibi ürünlerin üretiminde çok su harcanır; israfı azaltmak su ayak izini küçültür.',
      'Damla sulama, muslukları kapatmak, dolu makine çalıştırmak ve geri dönüşüm tasarruf sağlar.',
    ],
    tip: 'Yenilenebilir kaynaklar (güneş, rüzgâr, jeotermal, hidroelektrik) çevreye daha az zarar verir.',
  },
  '7-ingilizce-u8-t1': {
    points: [
      'School subjects and places: maths, science, library, laboratory, gym, canteen.',
      'Simple present for routines: "Our lessons start at nine. She doesn\'t walk to school."',
      'Frequency adverbs: always, usually, often, sometimes, never → before the main verb.',
      'Likes: "I enjoy playing chess in the chess club."',
    ],
    tip: 'Frequency adverbs come after "be": "He is always on time."',
  },
  '7-ingilizce-u9-t1': {
    points: [
      'Classroom objects: board, desk, notebook, ruler, pencil case, projector.',
      'Classroom language: "May I come in?", "Can you repeat that, please?", "How do you spell it?"',
      'Rules: "You must listen to your teacher. You mustn\'t shout."',
      'There is + singular, there are + plural: "There are two maps on the wall."',
    ],
    tip: '"Can I borrow your pen?" = ödünç almak; "Can you lend me your pen?" = ödünç vermek.',
  },
  '7-ingilizce-u10-t1': {
    points: [
      'Healthy habits: eat balanced meals, get enough sleep, do exercise, drink water.',
      'Health problems: "I have a headache / a sore throat / a stomachache."',
      'Advice with should: "You should see a doctor. You shouldn\'t eat junk food."',
      'Feelings: happy, stressed, tired, proud, worried.',
    ],
    tip: 'should + verb (yalın hâl): "She should rest", "should rests" yanlıştır.',
  },
  '7-ingilizce-u11-t1': {
    points: [
      'Family members: aunt, uncle, cousin, nephew, niece, grandparents.',
      'Rooms and furniture: kitchen, living room, armchair, cupboard, shelf.',
      'Household chores: do the dishes, make the bed, set the table, take out the rubbish.',
      'Present continuous for now: "My father is cooking dinner at the moment."',
    ],
    tip: 'Possessive \'s: "Ali\'s sister" = Ali\'nin kız kardeşi.',
  },
  '7-ingilizce-u12-t1': {
    points: [
      'Places: post office, bakery, pharmacy, bus station, city hall, museum.',
      'Prepositions of place: next to, between, opposite, behind, in front of.',
      'Comparing: "The city is more crowded than the village." "This street is quieter."',
      'Polite requests: "Excuse me, is there a bank near here?"',
    ],
    tip: 'Short adjectives take -er (bigger), long adjectives take more (more modern).',
  },
  '7-ingilizce-u4-t1': {
    points: [
      'Countries, nationalities and languages: Japan – Japanese, Spain – Spanish.',
      'Festivals and traditions: celebrate, costume, parade, traditional dance, local food.',
      'Past simple: "We visited Mardin last summer. They ate local dishes."',
      'Superlatives: "It is the oldest city in the region."',
    ],
    tip: 'Past simple questions use did + yalın fiil: "Did you see the parade?"',
  },
  '7-matematik-u6-t4': {
    points: [
      'Algoritma, bir problemi çözmek için sırayla izlenen, sonlu sayıda açık adımdır.',
      'Akış şemasında başla/bitir elips, giriş-çıkış paralelkenar, işlem dikdörtgen, karar eşkenar dörtgenle gösterilir.',
      'Bir iddianın her zaman doğru olduğunu göstermek için genel bir gerekçe (ispat) gerekir; birkaç örnek yetmez.',
      'Bir iddianın yanlış olduğunu göstermek için tek bir karşıt örnek yeterlidir.',
    ],
    formula: 'Çift sayı: 2n | Tek sayı: 2n + 1 | Ardışık sayılar: n, n + 1, n + 2',
    tip: 'İki tek sayının toplamı çifttir: (2a + 1) + (2b + 1) = 2(a + b + 1).',
  },
  '7-matematik-u7-t4': {
    points: [
      'Yansıma, bir şeklin simetri doğrusuna göre ayna görüntüsünün alınmasıdır.',
      'Bir nokta ile görüntüsünün simetri doğrusuna uzaklıkları eşittir; bu iki noktayı birleştiren doğru parçası simetri doğrusuna diktir.',
      'Şeklin kenar uzunlukları, açıları ve alanı değişmez; şekil ile görüntüsü eştir. Yalnız yönü ters döner.',
      'Simetri doğrusu üzerindeki noktaların görüntüsü kendisidir.',
    ],
    tip: 'Kareli kâğıtta noktaların doğruya uzaklığını birim birim say, karşı tarafta aynı sayıda ilerle.',
  },
  '7-matematik-u7-t6': {
    points: [
      'Orta dikme, bir doğru parçasını orta noktasından dik kesen doğrudur.',
      'Orta dikme üzerindeki her nokta doğru parçasının uçlarına eşit uzaklıktadır.',
      'Açıortay, bir açıyı iki eş açıya ayıran ışındır; üzerindeki her nokta açının kollarına eşit uzaklıktadır.',
      'Orta dikme için pergel, doğru parçasının yarısından fazla açılır; iki uçtan yaylar çizilip kesişimler birleştirilir.',
    ],
    tip: 'İki yere eşit uzaklıkta nokta aranıyorsa orta dikme, iki yola eşit uzaklıkta nokta aranıyorsa açıortay düşün.',
  },
  '7-matematik-u8-t4': {
    points: [
      'Kategorik veri gruplara ayrılan veridir: göz rengi, sevilen spor. Nicel veri sayısaldır.',
      'Nicel veri ikiye ayrılır: sayılarak elde edilen kesikli (kardeş sayısı), ölçülerek elde edilen sürekli (boy, sıcaklık).',
      'Kategorik veri sütun veya daire grafiğiyle gösterilir; zamanla değişim için çizgi grafiği kullanılır.',
      'Sürekli veri eşit aralıklı gruplara ayrılıp histogramla gösterilir; histogramda sütunlar bitişiktir.',
    ],
    formula: 'Daire grafiğinde açı = (veri / toplam) × 360°',
    tip: 'Ölçüyorsan sürekli, sayıyorsan kesikli veridir.',
  },
  '7-matematik-u9-t1': {
    points: [
      'Bir cismin önden, üstten, sağdan ve soldan görünümleri iki boyutlu çizimlerdir.',
      'Eş küplerle oluşan yapıda önden görünümde her sütunun yüksekliği, o sütundaki en yüksek kule kadardır.',
      'Üstten görünüm, yapının zemine oturduğu kareleri gösterir; yüksekliği göstermez.',
      'Aynı görünümlere sahip farklı yapılar olabilir; küp sayısı için bütün görünümler birlikte incelenir.',
    ],
    tip: 'Üstten görünümdeki karelere kule yüksekliklerini yaz, toplamı küp sayısını verir.',
  },
  '7-matematik-u9-t2': {
    points: [
      'Dikdörtgenler prizmasının 6 yüzü, 12 ayrıtı, 8 köşesi vardır; karşılıklı yüzler eştir.',
      'Yüzey alanı, açınımındaki altı dikdörtgenin alanları toplamıdır.',
      'Küpün altı yüzü de eş karelerden oluşur.',
      'Üstü açık kutularda üst yüzün alanı toplama katılmaz.',
    ],
    formula: 'Prizma: 2(ab + ac + bc) | Küp: 6a²',
    tip: 'Boyama ve kaplama soruları yüzey alanı, doldurma soruları hacim sorusudur.',
  },
  '7-matematik-u9-t3': {
    points: [
      'Hacim, bir cismin uzayda kapladığı yerdir; birim küp sayısıyla ölçülür.',
      'Hacim birimleri biner büyür: 1 m³ = 1000 dm³, 1 dm³ = 1000 cm³, 1 cm³ = 1000 mm³.',
      'Sıvı ölçüleriyle ilişkisi: 1 dm³ = 1 L, 1 cm³ = 1 mL, 1 m³ = 1000 L.',
      'Hacim hesaplanırken bütün ayrıtlar aynı birime çevrilir.',
    ],
    formula: 'Prizma: V = a · b · c | Küp: V = a³',
    tip: 'Küpün ayrıtı 2 katına çıkarsa hacmi 8 katına çıkar.',
  },
  '7-matematik-u10-t1': {
    points: [
      'Eşkenar dörtgenin köşegenleri dik kesişir ve birbirini ortalar; alanı köşegenler çarpımının yarısıdır.',
      'Eşkenar dörtgen aynı zamanda paralelkenardır; alanı taban × yükseklik ile de bulunur.',
      'Yamukta yalnızca iki kenar paraleldir; bunlara alt ve üst taban denir.',
      'Yamuğun alanı, tabanların toplamı ile yüksekliğin çarpımının yarısıdır.',
    ],
    formula: 'Eşkenar dörtgen: (e · f) / 2 = a · h | Yamuk: ((a + c) · h) / 2',
    tip: 'Yükseklik her zaman tabana diktir; eğik kenarı yükseklik sanma.',
  },
  '7-matematik-u10-t2': {
    points: [
      'Dairenin alanı, yarıçapın karesi ile π\'nin çarpımıdır.',
      'Daire dilimi, iki yarıçap ile bir yay arasında kalan bölgedir.',
      'Dilimin alanı, merkez açısının 360°\'ye oranı kadardır: 90° → çeyrek, 180° → yarım daire.',
      'Halka alanı, büyük dairenin alanından küçük dairenin alanı çıkarılarak bulunur.',
    ],
    formula: 'Daire: πr² | Dilim: πr² · (α / 360°)',
    tip: 'Soruda çap verilmişse önce ikiye böl. Yarıçap 2 katına çıkarsa alan 4 katına çıkar.',
  },
  '7-sosyal-u1-t4': {
    points: [
      'Özel gereksinimli bireyler, engel ya da farklılıkları nedeniyle ek desteğe ihtiyaç duyan kişilerdir.',
      'Fırsat eşitliği, herkesin eğitim, sağlık, iş ve ulaşım gibi haklardan engelsiz yararlanabilmesidir.',
      'Rampa, asansör, sesli trafik ışığı, hissedilebilir yüzey ve işaret dili tercümesi erişilebilirliği sağlar.',
      'Ön yargı ve dışlama birlikte yaşamayı zedeler; empati, saygı ve iş birliği güçlendirir.',
    ],
    tip: 'Amaç acımak değil, engelleri kaldırıp toplumsal yaşama eşit katılımı sağlamaktır.',
  },
  '7-sosyal-u1-t5': {
    points: [
      'Millî meseleler; bağımsızlık, vatan bütünlüğü, millî birlik gibi toplumun tamamını ilgilendiren konulardır.',
      'Türk toplumu Çanakkale\'de, Millî Mücadele\'de ve 15 Temmuz 2016 gecesinde ortak bir duruş göstermiştir.',
      'Tekâlif-i Milliye\'de halk elindeki yiyecek, giyecek ve araçları ordusuyla paylaşmıştır.',
      'Afetlerde kurulan yardım köprüleri de dayanışmanın ve birlik ruhunun örneğidir.',
    ],
    tip: 'Ortak değerler: vatanseverlik, dayanışma, fedakârlık, bağımsızlık.',
  },
  '7-sosyal-u2-t3': {
    points: [
      'Osmanlı, 1299 dolaylarında Söğüt ve çevresinde bir uç beyliği olarak kuruldu; sınırlarını Rumeli\'ye doğru genişletti.',
      'İskân politikası: fethedilen yerlere Türkmen aileleri yerleştirilerek bölgenin Türkleşmesi ve kalıcılık sağlandı.',
      'İstimâlet (hoşgörü) politikası: halkın dinine, diline ve malına dokunulmadı, adil vergi alındı.',
      '1453\'te İstanbul\'un fethiyle Osmanlı cihan devleti hâline geldi; Yavuz ve Kanuni dönemlerinde üç kıtaya yayıldı.',
    ],
    tip: 'Tımar sistemi: devlet hazineden para harcamadan asker yetiştirdi, üretimin sürekliliğini sağladı.',
  },
  '7-sosyal-u2-t5': {
    points: [
      'Coğrafi Keşifler, Rönesans, Reform ve Sanayi İnkılabı Avrupa\'yı güçlendirdi; Osmanlı yenilik yapma gereği duydu.',
      'Lale Devri\'nde (1718–1730) ilk Türk matbaası kuruldu, Avrupa\'ya elçiler gönderildi.',
      'III. Selim Nizam-ı Cedit ordusunu kurdu; II. Mahmut Yeniçeri Ocağı\'nı kaldırdı (1826), Takvim-i Vekayi\'yi çıkardı.',
      '1839 Tanzimat ve 1856 Islahat fermanlarını, 1876\'da Kanun-i Esasi ve I. Meşrutiyet izledi.',
    ],
    tip: 'Kanun-i Esasi ilk anayasadır; halk ilk kez padişahın yanında yönetime katılmıştır.',
  },
  '7-sosyal-u4-t1': {
    points: [
      'Üretim mal ve hizmet ortaya koymak, dağıtım bunları tüketiciye ulaştırmak, tüketim ise ihtiyaç için kullanmaktır.',
      'Üretimin temel unsurları doğal kaynak, emek, sermaye ve girişimcidir.',
      'Ekonomik faaliyetler: birincil (tarım, madencilik), ikincil (sanayi), üçüncül (hizmet) olarak gruplanır.',
      'Üretim, dağıtım ve tüketimden birinde aksama olursa diğerleri de etkilenir.',
    ],
    tip: 'Örnek zincir: buğday tarlası → un fabrikası → fırın → sofra.',
  },
  '7-sosyal-u4-t4': {
    points: [
      'Kalkınma; üretim, eğitim, sağlık ve teknolojide ilerleyerek yaşam düzeyinin yükselmesidir.',
      '1923\'te İzmir İktisat Kongresi toplandı; Cumhuriyet\'in ilk yıllarında şeker ve dokuma fabrikaları, demir yolları yapıldı.',
      'Günümüzde savunma sanayii, yerli otomobil, uzay ve enerji projeleri millî kalkınma hamlelerine örnektir.',
      'GAP gibi bölgesel projeler sulama ve enerji ile üretimi artırmayı amaçlar.',
    ],
    tip: 'Yerli ve millî üretim dışa bağımlılığı azaltır, istihdamı artırır.',
  },
  '7-sosyal-u5-t2': {
    points: [
      '1808 Sened-i İttifak padişahın yetkilerinin sınırlandığı ilk belgelerdendir; 1876\'da Kanun-i Esasi ilan edildi.',
      '23 Nisan 1920\'de TBMM açıldı, 29 Ekim 1923\'te Cumhuriyet ilan edildi.',
      'Kadınlar 1930\'da belediye, 1934\'te milletvekili seçme ve seçilme hakkı kazandı.',
      '1946\'da ilk çok partili genel seçim yapıldı, 1950\'de iktidar seçimle el değiştirdi.',
    ],
    tip: 'Millî egemenlik: "Egemenlik kayıtsız şartsız milletindir."',
  },
  '7-sosyal-u5-t4': {
    points: [
      'Anayasa\'nın 2. maddesine göre Türkiye Cumhuriyeti demokratik, laik ve sosyal bir hukuk devletidir.',
      'Hukuk devleti: herkes ve devletin kendisi yasalara bağlıdır.',
      'Sosyal devlet: vatandaşının eğitim, sağlık ve sosyal güvenlik ihtiyacını gözetir.',
      'Laik devlet: din ve vicdan özgürlüğünü güvence altına alır, bütün inançlara eşit uzaklıktadır.',
    ],
    tip: 'Ücretsiz ders kitabı ve yaşlı aylığı → sosyal devlet; yargı yolunun açık olması → hukuk devleti.',
  },
  '7-sosyal-u5-t5': {
    points: [
      'Yasama yetkisi TBMM\'dedir; yasa yapar, değiştirir ve kaldırır. 600 milletvekili beş yıl için seçilir.',
      'Yürütme yetkisi Cumhurbaşkanına aittir; bakanları atar, yasaları uygular.',
      'Yargı yetkisini bağımsız ve tarafsız mahkemeler millet adına kullanır.',
      'İllerde vali, ilçelerde kaymakam merkezî yönetimi; belediye başkanı ve muhtar yerel yönetimi temsil eder.',
    ],
    tip: 'Güçler ayrılığı, yetkinin tek elde toplanmasını önler. Vali atanır, belediye başkanı seçilir.',
  },
  '7-sosyal-u5-t6': {
    points: [
      'Demokrasinin işlemesini zorlaştıran sorunlar: seçimlere ilgisizlik, ön yargı, ayrımcılık, bilgi kirliliği, düşünceye saygısızlık.',
      'Demokrasi dışı müdahaleler (darbeler) millî iradeyi ve hak ve özgürlükleri ortadan kaldırır.',
      'Çözüm; eğitim, hukukun üstünlüğü, farklı görüşlere saygı ve etkin katılımla sağlanır.',
      'Vatandaş dilekçe, sivil toplum kuruluşu ve oy yoluyla yönetime katılır.',
    ],
    tip: 'Çoğunluğun yönetimi, azınlıkta kalanların haklarının yok sayılması demek değildir.',
  },
  '7-sosyal-u6-t3': {
    points: [
      'İklim değişikliği, göç, terör, salgın, açlık ve su kıtlığı birçok ülkeyi ilgilendiren sorunlardır.',
      'Türkiye; AFAD, Kızılay ve TİKA aracılığıyla başka ülkelere insani yardım ve kalkınma desteği verir.',
      'Türkiye BM, NATO, Türk Devletleri Teşkilatı ve İslam İşbirliği Teşkilatı üyesidir; arabuluculuk çalışmaları yürütür.',
      'Coğrafi konumu Türkiye\'ye enerji, ticaret ve göç yollarında önemli bir rol kazandırır.',
    ],
    tip: 'Küresel sorunlar tek bir ülkenin çabasıyla değil, uluslararası iş birliğiyle çözülür.',
  },
  '7-sosyal-u8-t1': {
    points: [
      'Yapay zekâ, robotik, biyoteknoloji ve uzay teknolojileri geleceğin yaşamını ve mesleklerini değiştiriyor.',
      'Yeni teknolojiler bazı meslekleri azaltırken veri uzmanlığı, siber güvenlik gibi yeni meslekler doğurur.',
      'Teknoloji sağlık ve iletişimi kolaylaştırır; gizlilik, bağımlılık ve bilgi kirliliği gibi riskler de getirir.',
      'Geleceğe hazırlanmak için merak, eleştirel düşünme ve sürekli öğrenme önemlidir.',
    ],
    tip: 'Bir teknolojiyi değerlendirirken hem yararını hem olası zararını düşün.',
  },
  '7-sosyal-u8-t2': {
    points: [
      'Tarih geçmişteki olayları belgelerle, coğrafya insan ve çevre ilişkisini inceler.',
      'Sosyoloji toplumu, psikoloji insan davranışlarını, antropoloji insanı ve kültürleri, arkeoloji kalıntıları araştırır.',
      'Ekonomi üretim ve tüketimi, siyaset bilimi yönetimi, hukuk toplum kurallarını konu edinir.',
      'Bir olay birden çok sosyal bilimin ortak çalışmasıyla daha iyi anlaşılır.',
    ],
    tip: 'Örnek: göçün nedenini sosyoloji, yönünü coğrafya, geçmişini tarih inceler.',
  },
  '7-sosyal-u8-t3': {
    points: [
      'Basamaklar: problemi belirleme → bilgi toplama → çözüm önerileri üretme → uygulama → değerlendirme.',
      'Problem açık yazılır; anket, görüşme ve gözlemle güvenilir kanıt toplanır.',
      'Öneriler uygulanabilirlik, maliyet ve toplumsal yarar açısından karşılaştırılır.',
      'Sivil toplum kuruluşları, belediyeler ve okullar çözümde iş birliği yapabilir.',
    ],
    tip: 'Bilgi toplamadan çözüm seçmek en sık yapılan hatadır.',
  },
  '7-turkce-u2-t4': {
    points: [
      'Açık ifadede anlatılmak istenen doğrudan söylenir: "Bu kitabı beğenmedim."',
      'Örtük ifadede anlam sezdirilir: "Kitabı yarıda bıraktım." (beğenmediği anlaşılır)',
      '"de, bile, yine, artık, sadece" gibi sözcükler örtük anlam taşır: "Bu yıl da kazandı." → daha önce de kazanmıştır.',
      'Örtük anlam, cümledeki ipuçlarından çıkarılır; cümlede olmayan bilgi eklenmez.',
    ],
    tip: 'Kendine sor: "Bu cümle doğruysa başka ne kesin olarak doğrudur?"',
  },
  '7-turkce-u3-t5': {
    points: [
      'Özetleme, metnin ana düşüncesini ve önemli noktalarını kendi cümlelerimizle kısaca anlatmaktır.',
      'Özette örnekler, tekrarlar ve ayrıntılar yer almaz; kişisel yorum eklenmez, olay sırası korunur.',
      'Metin yapıları: olay sıralama, neden-sonuç, karşılaştırma, problem-çözüm, tanımlama.',
      '"Önce, sonra" sıralamayı; "bu yüzden" neden-sonucu; "oysa, ise" karşılaştırmayı gösterir.',
    ],
    tip: 'İyi özet ölçütü: metni okumayan biri, özeti okuyunca konuyu ve ana düşünceyi anlayabilmelidir.',
  },
  '7-turkce-u3-t6': {
    points: [
      'Geçiş ve bağlantı ifadeleri cümle ve paragrafları anlamca birbirine bağlar.',
      'Ekleme: ayrıca, üstelik, bunun yanında. Karşıtlık: ama, ancak, oysa, buna karşın.',
      'Neden-sonuç: çünkü, bu nedenle, dolayısıyla. Örnekleme: örneğin, söz gelimi.',
      'Özetleme: kısacası, sonuç olarak, özetle. Zaman: önce, ardından, sonunda.',
    ],
    tip: 'Boşluğa ifade seçerken önceki ve sonraki cümlenin ilişkisini bul: ekleme mi, karşıtlık mı, sonuç mu?',
  },
  '7-turkce-u7-t1': {
    points: [
      'İletişimin ögeleri: gönderici, alıcı, ileti, kanal, dönüt ve ortam.',
      'Medya okuryazarlığı; iletinin kim tarafından, hangi amaçla ve hangi kaynağa dayanarak hazırlandığını sorgulamaktır.',
      'Güvenilir haber kaynak gösterir, tarihi bellidir ve başka kaynaklarla doğrulanabilir.',
      'Kişisel verileri paylaşmamak ve başkasının görüntüsünü izinsiz yayımlamamak bir hak ve sorumluluktur.',
    ],
    tip: 'Olgu kanıtlanabilir bilgidir; görüş kişiden kişiye değişir. Reklam ve haberi karıştırma.',
  },
  '8-din-u2-t3': {
    points: [
      'Hz. Muhammed, peygamberliğinden önce de doğruluğuyla tanınmış, kendisine "Muhammedü\'l-Emin" (güvenilir) denmiştir.',
      'Merhametli ve affediciydi; Mekke\'nin Fethi\'nde kendisine kötülük edenleri bağışladı.',
      'İstişareye (danışmaya) önem verir, işlerini arkadaşlarına danışarak yapardı.',
      'Cesaretli ve kararlıydı, hakkı gözetir, insanlara eşit ve adil davranırdı; "Kolaylaştırınız, zorlaştırmayınız." buyurmuştur.',
    ],
    tip: 'Kureyş suresinde Allah\'ın verdiği güven ve nimetlere karşı yalnız O\'na kulluk etmek öğütlenir.',
  },
  '8-din-u3-t2': {
    points: [
      'Din, Allah\'ın peygamberler aracılığıyla bildirdiği, insanı iyiye ve güzele yönelten ilahi kurallar bütünüdür.',
      'Din bireye yaşamının anlamını gösterir; güven, umut ve sorumluluk duygusu kazandırır.',
      'Din toplumda birlik, yardımlaşma ve adaleti güçlendirir; bayramlar ve toplu ibadetler kaynaştırır.',
      'Hurafe, dinde yeri olmayan batıl inançtır; din doğru kaynaklardan (Kur\'an ve sünnet) öğrenilmelidir.',
    ],
    tip: 'Soruda bireysel yarar (huzur, umut) ile toplumsal yararı (dayanışma, barış) ayırt et.',
  },
  '8-din-u4-t3': {
    points: [
      'İslam\'ın temel gayesi insanın dünya ve ahiret mutluluğudur; bunun için beş temel değer korunur.',
      'Canın korunması: insan hayatı dokunulmazdır. Neslin korunması: aile kurumu ve çocuğun hakları gözetilir.',
      'Aklın korunması: içki ve uyuşturucu yasaktır, ilim öğütlenir. Malın korunması: hırsızlık, rüşvet ve faiz yasaktır.',
      'Dinin korunması: herkes inancını özgürce öğrenir ve yaşar; dinde zorlama yoktur.',
    ],
    tip: 'Beş değer: can, nesil, akıl, mal, din. Soruda yasağın hangi değeri koruduğunu bul.',
  },
  '8-din-u5-t1': {
    points: [
      'Zekât, dinen zengin olan Müslümanın yılda bir kez malının belirli bölümünü ihtiyaç sahiplerine vermesidir; farzdır.',
      'Zenginlik ölçüsüne nisap denir: 80,18 gram altın veya değeri; malın üzerinden bir yıl geçmesi gerekir.',
      'Oranlar: para, altın ve ticaret malında 1/40; toprak ürünlerinde 1/10 (masrafla sulanıyorsa 1/20).',
      'Sadaka, Allah rızası için yapılan her türlü iyiliktir. Fıtır sadakası (fitre) ramazanda verilir; vakıf gibi eserler sadaka-i cariyedir.',
    ],
    tip: 'Zekât anne, baba, dede, nine, eş, çocuk ve torunlara verilmez; kardeş, amca gibi yoksul akrabaya verilebilir.',
  },
  '8-din-u5-t2': {
    points: [
      'İslam paylaşmayı ve yardımlaşmayı teşvik eder; "Komşusu açken tok yatan bizden değildir." hadisi buna örnektir.',
      'Bireye yararı: cimrilikten ve bencillikten korur, şükretmeyi öğretir, gönül huzuru verir.',
      'Topluma yararı: zengin ile yoksul arasındaki farkı azaltır, kardeşlik ve güven duygusunu güçlendirir.',
      'Yardım gösteriş için değil Allah rızası için, incitmeden ve başa kakmadan yapılmalıdır.',
    ],
    tip: 'İnfak, malı Allah yolunda harcamaktır. Maun suresi yoksulu gözetmemeyi ve gösterişi kınar.',
  },
  '8-din-u7-t1': {
    points: [
      'İslam\'ın ilk ve temel kaynağı Kur\'an\'dır; Hz. Muhammed\'e 610–632 yılları arasında vahyedilmiştir.',
      'Kur\'an Hz. Ebu Bekir döneminde kitap hâline getirilmiş, Hz. Osman döneminde çoğaltılmıştır.',
      'Sünnet, Hz. Muhammed\'in sözleri (hadis), davranışları ve onaylarıdır; ikinci temel kaynaktır.',
      'Sünnet Kur\'an\'ı açıklar ve uygulamasını gösterir: namazın nasıl kılınacağı sünnetten öğrenilir.',
    ],
    tip: 'Kur\'an 114 suredir. Kur\'an\'ın Arapça olarak yüzünden okunmasına tilavet, anlamına meal, açıklamasına tefsir denir.',
  },
  '8-din-u7-t2': {
    points: [
      'Ana konular: inanç, ibadet, ahlak, sosyal hayat (muamelat) ve kıssalar (geçmiş toplumların öğretici öyküleri).',
      '"Allah birdir." inanç; "Namazı kılın, zekâtı verin." ibadet; "Birbirinizle alay etmeyin." ahlak örneğidir.',
      'Alışveriş, borç, miras ve aile ile ilgili ayetler sosyal hayatı düzenler.',
      'Özellikleri: doğru yola iletir, doğruyu yanlıştan ayırır (Furkan), insanlara öğüt ve şifadır, evrenseldir, son kitaptır.',
    ],
    tip: 'Ayetin konusunu bulurken ayette neyin emredildiğine ya da anlatıldığına bak.',
  },
  '8-fen-u2-t5': {
    points: [
      'Biyoteknoloji, canlılardan yararlanarak insanlığa yararlı ürün ve teknoloji geliştirmektir.',
      'Genetik mühendisliği genlerle çalışır: gen aktarımı, gen tedavisi, klonlama, DNA parmak izi.',
      'İnsülin geni bakteriye aktarılarak insülin üretilir; zararlıya dayanıklı bitkiler (GDO) geliştirilir.',
      'Islah, istenen özellikteki canlıların seçilip çaprazlanmasıdır; genlere doğrudan müdahale edilmez.',
    ],
    tip: 'Yararı kadar olası zararı da sorulur: doğal çeşitliliğin azalması, etik sorunlar.',
  },
  '8-fen-u2-t6': {
    points: [
      'Adaptasyon, canlının yaşadığı çevrede yaşama ve üreme şansını artıran kalıtsal özellikleridir.',
      'Örnekler: kutup ayısının kalın yağ tabakası, kaktüsün dikensi yaprakları, devenin hörgücü.',
      'Doğal seçilim: çevreye uyumlu bireyler yaşar ve özelliklerini yavrularına aktarır.',
      'Varyasyon, aynı türün bireyleri arasındaki kalıtsal çeşitliliktir. Sıcak bölge tilkisinin kulağı uzun, kutup tilkisininki kısadır.',
    ],
    tip: 'Adaptasyon bireyin isteğiyle değil, çok uzun sürede ve kuşaklar boyunca gerçekleşir; modifikasyonla karıştırma.',
  },
  '8-fen-u2-t7': {
    points: [
      'Baskın gen büyük (A), çekinik gen küçük harfle (a) gösterilir. AA ve aa saf (homozigot), Aa melezdir (heterozigot).',
      'Genotip gen yapısı, fenotip dış görünüştür; AA ile Aa aynı fenotiptedir.',
      'Aa × Aa: genotip 1 AA : 2 Aa : 1 aa; fenotip 3 baskın : 1 çekinik.',
      'Aa × aa: yarı yarıya baskın ve çekinik. İnsanda cinsiyeti babadan gelen X veya Y kromozomu belirler.',
    ],
    formula: 'Aa × Aa → %75 baskın, %25 çekinik',
    tip: 'Çekinik özellikli çocuğu olan baskın görünüşlü anne ve baba kesinlikle melezdir. Her doğumda kız ya da erkek olasılığı %50\'dir.',
  },
  '8-fen-u4-t5': {
    points: [
      'Elementler artan atom numarasına göre dizilir: 7 periyot (yatay), 18 grup (düşey) vardır.',
      'Metaller parlak, iletken, işlenebilir; ametaller genellikle mat, kırılgan ve yalıtkandır; yarı metaller ara özellik gösterir.',
      'Soygazlar 8A grubundadır, kararlıdır ve oda sıcaklığında gazdır.',
      'Katman sayısı periyodu, son katmandaki elektron sayısı A grubunu verir (He hariç).',
    ],
    tip: 'Örnek: ₁₁Na 2-8-1 → 3. periyot, 1A grubu. Hidrojen 1A\'dadır ama ametaldir.',
  },
  '8-fen-u4-t6': {
    points: [
      'Öz ısı, bir maddenin 1 gramının sıcaklığını 1 °C artırmak için gereken ısıdır; ayırt edici özelliktir.',
      'Isı alışverişi sıcaklığı yüksek maddeden düşük olana doğrudur; ısıl dengede sıcaklıklar eşitlenir.',
      'Hâl değişimi sırasında saf maddenin sıcaklığı değişmez; alınan ısı hâl değişimine harcanır.',
      'Aynı ısı verildiğinde öz ısısı büyük olan ya da kütlesi fazla olan maddenin sıcaklığı daha az artar.',
    ],
    tip: 'Isınma grafiğinde yatay bölümler hâl değişimidir. Erime ve buharlaşmada ısı alınır, donma ve yoğuşmada verilir.',
  },
  '8-fen-u4-t7': {
    points: [
      'Fiziksel değişimde maddenin yalnız görünümü değişir, kimliği değişmez: yırtma, erime, çözünme, kırılma.',
      'Kimyasal değişimde yeni maddeler oluşur: yanma, paslanma, mayalanma, çürüme, pişme.',
      'Kimyasal değişimin ipuçları: gaz çıkışı, renk ve koku değişimi, çökelti oluşması, ısı ve ışık yayılması.',
      'Hâl değişimleri fizikseldir; bağların kopup yeni bağların oluşması kimyasaldır.',
    ],
    tip: 'Aynı olayda ikisi de olabilir: mumun erimesi fiziksel, yanması kimyasaldır.',
  },
  '8-fen-u5-t4': {
    points: [
      'Elektrik enerjisi ısıya (ütü, fırın), ışığa (ampul), harekete (vantilatör), sese (hoparlör) dönüşür.',
      'Santrallerde başka enerjiler elektriğe dönüşür: hidroelektrik, rüzgâr, güneş, jeotermal, termik, nükleer.',
      'Termik ve nükleer santraller yenilenemez; rüzgâr, güneş, jeotermal ve hidroelektrik yenilenebilir kaynak kullanır.',
      'Direnci büyük iletkenler ısınır; sigorta, fazla akımda eriyerek veya atarak devreyi korur.',
    ],
    tip: 'Enerji tasarrufu: LED ampul, A sınıfı cihaz, kullanılmayan cihazı fişten çekmek.',
  },
  '8-fen-u5-t5': {
    points: [
      'Aynı cins yükler birbirini iter, zıt cins yükler birbirini çeker. Yüklü cisim nötr cismi de çeker.',
      'Sürtünmeyle elektriklenmede cisimler eşit miktarda ve zıt cins yüklenir; elektron alan negatif olur.',
      'Dokunmayla elektriklenmede cisimlerin son yükleri aynı cinstir; toplam yük korunur.',
      'Etkiyle elektriklenmede yüklü cisim dokunmadan, nötr cismin yüklerini ayrıştırır.',
    ],
    tip: 'Yalnızca elektronlar hareket eder; pozitif yüklenme elektron kaybetmektir. Birbirini çeken iki cisimden biri nötr olabilir, birbirini iten iki cismin ikisi de aynı cins yüklüdür.',
  },
  '8-fen-u5-t6': {
    points: [
      'Nötr cisimde + ve − yükler eşittir; pozitif yüklü cisimde proton, negatif yüklü cisimde elektron sayısı fazladır.',
      'Elektroskop, cismin yüklü olup olmadığını ve yükünün cinsini anlamaya yarar.',
      'Yüklü elektroskoba aynı yüklü cisim yaklaştırılırsa yapraklar daha çok açılır, zıt yüklüde kapanır.',
      'Topraklama, yüklü cismin toprağa bağlanarak nötrlenmesidir: negatif yüklüden toprağa, topraktan pozitif yüklüye elektron geçer.',
    ],
    tip: 'Paratoner, üçlü priz ve yakıt tankerindeki zincir topraklama örnekleridir.',
  },
  '8-fen-u9-t1': {
    points: [
      'Üretici → birincil (otçul) → ikincil → üçüncül tüketici. Ayrıştırıcılar her basamakta görev yapar.',
      'Üst basamağa enerjinin yaklaşık %10\'u aktarılır; kalanı yaşam olaylarında ve ısı olarak harcanır.',
      'Üst basamaklara çıkıldıkça aktarılan enerji, birey sayısı ve toplam kütle azalır.',
      'Yağda biriken zehirli maddeler (biyolojik birikim) üst basamaklarda artar.',
    ],
    tip: 'Enerji ve biyokütle yukarı doğru azalır, vücut büyüklüğü genellikle ve biyolojik birikim artar.',
  },
  '8-fen-u9-t2': {
    points: [
      'Fotosentez kloroplastta, ışık varken gerçekleşir; ışık enerjisi besindeki kimyasal enerjiye dönüşür.',
      'Oksijenli solunumda besin, sitoplazma ve mitokondride oksijenle parçalanır; gece gündüz sürer ve çok enerji verir.',
      'Oksijensiz solunumda (mayalanma) enerji azdır; yoğurtta ve kasta laktik asit, hamurda alkol ve karbondioksit oluşur.',
      'Fotosentez hızını ışık şiddeti ve rengi, karbondioksit miktarı, sıcaklık ve su etkiler.',
    ],
    formula: 'Karbondioksit + su —(ışık, klorofil)→ besin (glikoz) + oksijen',
    tip: 'Solunum bütün canlı hücrelerde olur; bitkiler gündüz de solunum yapar.',
  },
  '8-fen-u9-t3': {
    points: [
      'Su döngüsü: buharlaşma, terleme, yoğuşma, yağış. Enerji kaynağı Güneş\'tir.',
      'Karbon döngüsü: fotosentez havadaki CO₂\'yi azaltır; solunum, yanma ve çürüme artırır.',
      'Oksijen döngüsü: fotosentezle havaya verilir, solunum ve yanmayla kullanılır. Azot döngüsünde bakteriler ve yıldırım rol oynar.',
      'Sürdürülebilir yaşam; kaynakları tasarruflu kullanmak, geri dönüşüm ve ekolojik ayak izini küçültmektir.',
    ],
    tip: 'Fosil yakıt kullanımı ve ormanların yok edilmesi sera etkisini artırır; ozon tabakası ise morötesi ışınları süzer.',
  },
  '8-ingilizce-u7-t2': {
    points: [
      'Tourism vocabulary: historic sites, ancient, all-inclusive, countryside, resort, destination.',
      'Present perfect for experience: "Have you ever been to Ephesus? Yes, I have been there twice."',
      'Expressing preference: "I prefer seaside holidays to city breaks because…" / "I would rather go camping."',
      'Past simple with a time: "I visited Rome last year." (geçmiş zaman belirteci → V2)',
    ],
    tip: '"have been to" gidip dönmüş, "have gone to" gitmiş ve hâlâ oradadır.',
  },
  '8-ingilizce-u11-t1': {
    points: [
      'Starting a call: "Hello, this is Ece. May I speak to Kerem, please?"',
      'Answering: "Hold on, please. I\'ll put you through." / "I\'m afraid he isn\'t available at the moment."',
      'Messages: "Would you like to leave a message?" / "Can I take a message?" / "I\'ll call back later."',
      'Vocabulary: hang up, dial, engaged (busy), connect, memo.',
    ],
    tip: 'will is used for quick decisions on the phone: "I\'ll tell him that you called."',
  },
  '8-ingilizce-u12-t1': {
    points: [
      'Extreme sports: skydiving, bungee jumping, rafting, canoeing, hang-gliding, scuba diving, rock climbing.',
      'Comparing: "Rafting is more challenging than canoeing."',
      'Preferences: "I would rather go caving than skydiving." / "I prefer canoeing to rafting."',
      'Adjectives: thrilling, entertaining, challenging, risky, fascinating.',
    ],
    tip: 'would rather + V1 + than; prefer + V-ing + to.',
  },
  '8-ingilizce-u13-t1': {
    points: [
      'Tenses: simple present (habits), present continuous (now), past simple (yesterday), present perfect (experience), will (future).',
      'Modals: can (ability), must / have to (obligation), should (advice), may / might (possibility).',
      'Conditionals: "If you heat ice, it melts." / "If it rains, we will stay at home."',
      'Connectors: because (reason), so (result), but (contrast), and (addition).',
    ],
    tip: 'First look for the time word in the sentence, then choose the tense.',
  },
  '8-ingilizce-u14-t1': {
    points: [
      'Inviting: "Would you like to come to my party?" / "Shall we go to the cinema?" / "How about joining us?"',
      'Accepting: "Sure, that sounds great!" / "I\'d love to." / "Yes, why not?"',
      'Refusing with an excuse: "I\'d love to, but I can\'t. I have to study for my exam."',
      'True friends: reliable, honest, supportive, get on well with, back up, count on.',
    ],
    tip: 'In invitation questions check two things: accept or refuse? Is there a reason (excuse)?',
  },
  '8-matematik-u10-t2': {
    points: [
      'Silindirin iki eş daire tabanı vardır; yan yüzü açıldığında dikdörtgen olur, bir kenarı tabanın çevresidir (2πr).',
      'Silindirin hacmi taban alanı ile yüksekliğin çarpımıdır.',
      'Koninin bir daire tabanı ve bir tepe noktası vardır; yan yüzünün açınımı daire dilimidir.',
      'Dik konide yarıçap (r), yükseklik (h) ve ana doğru (l) bir dik üçgen oluşturur.',
    ],
    formula: 'Silindir: V = πr²h, yanal alan = 2πrh, yüzey alanı = 2πrh + 2πr² | Koni: l² = r² + h²',
    tip: 'LGS\'de koninin hacmi değil; elemanları ve açınımı sorulur.',
  },
  '8-matematik-u10-t3': {
    points: [
      'Dik piramidin tabanı çokgen, yan yüzleri tepe noktasında birleşen üçgenlerdir.',
      'Tabanı n kenarlı piramidin n + 1 yüzü, n + 1 köşesi ve 2n ayrıtı vardır.',
      'Piramit tabanına göre adlandırılır: kare piramit, üçgen piramit. Kare dik piramidin yan yüzleri eş ikizkenar üçgenlerdir.',
      'Cisim yüksekliği tepeden taban merkezine, yan yüz yüksekliği taban ayrıtının ortasına iner.',
    ],
    formula: 'Kare dik piramit: (yan yüz yüksekliği)² = h² + (a / 2)²',
    tip: 'Kare piramidin açınımı: 1 kare ve 4 eş ikizkenar üçgen.',
  },
  '8-matematik-u12-t1': {
    points: [
      'Öteleme, şeklin belirli bir yönde ve uzaklıkta kaydırılmasıdır; şeklin biçimi, boyutu ve duruşu değişmez.',
      '(x, y) noktası sağa a birim: (x + a, y), sola: (x − a, y), yukarı b birim: (x, y + b), aşağı: (x, y − b).',
      'Yansıma, şeklin bir doğruya göre ayna görüntüsüdür; şekil eş kalır ama yönü ters döner.',
      'Birden fazla dönüşüm art arda uygulanabilir; sırayla işlem yapılır.',
    ],
    formula: 'x eksenine göre: (x, y) → (x, −y) | y eksenine göre: (x, y) → (−x, y)',
    tip: 'Hangi eksene göre yansıtılıyorsa o eksenin koordinatı aynı kalır, diğeri işaret değiştirir.',
  },
  '8-matematik-u3-t3': {
    points: [
      'Rasyonel sayılar a/b biçiminde yazılabilen (b ≠ 0) sayılardır; ondalık açılımları sonlu ya da devirlidir.',
      'İrrasyonel sayılar bu şekilde yazılamaz; ondalık açılımları sonsuz ve devirsizdir: √2, √3, π.',
      'Tam kare sayıların karekökü rasyoneldir: √49 = 7, √0,25 = 0,5.',
      'Rasyonel ve irrasyonel sayıların birleşimi gerçek sayılardır (R).',
    ],
    formula: 'N ⊂ Z ⊂ Q ⊂ R ve Q ∩ I = ∅',
    tip: 'Önce kökün içine bak: tam kare ise rasyoneldir. √12 = 2√3 irrasyoneldir.',
  },
  '8-matematik-u5-t3': {
    points: [
      'Eşitliğin her iki yanına aynı işlem uygulanırsa eşitlik bozulmaz.',
      'Parantez varsa önce dağılma özelliği uygulanır; kesirli denklemde paydalar eşitlenir ya da içler dışlar çarpımı yapılır.',
      'Bilinmeyenler bir yana, sayılar diğer yana toplanır; terim karşıya geçerken işareti değişir.',
      'Problemde bilinmeyene x denir, verilen ilişki denkleme çevrilir ve bulunan sonuç soruda denenir.',
    ],
    formula: 'ax + b = c → x = (c − b) / a (a ≠ 0)',
    tip: '3x − 5 = x + 7 → 2x = 12 → x = 6. Sonucu yerine yazıp kontrol et: 13 = 13.',
  },
  '8-matematik-u5-t4': {
    points: [
      'Koordinat sistemi, başlangıç noktasında (0, 0) dik kesişen yatay x ekseni ile düşey y ekseninden oluşur.',
      'Nokta (x, y) sıralı ikilisiyle gösterilir; önce apsis (x), sonra ordinat (y) yazılır.',
      'Bölgeler: I (+, +), II (−, +), III (−, −), IV (+, −).',
      'x ekseni üzerindeki noktaların ordinatı 0, y ekseni üzerindekilerin apsisi 0\'dır.',
    ],
    tip: 'Noktanın x eksenine uzaklığı |y|, y eksenine uzaklığı |x| kadardır.',
  },
  '8-matematik-u6-t2': {
    points: [
      'Aralarında doğrusal ilişki olan iki değişkenin grafiği bir doğrudur: y = mx + n.',
      'Doğru x eksenini y = 0 için, y eksenini x = 0 için bulunan noktada keser; n = 0 ise orijinden geçer.',
      'Eğim, dikey uzunluğun yatay uzunluğa oranıdır; sağa yukarı doğruda pozitif, sağa aşağı doğruda negatiftir.',
      'x eksenine paralel doğrunun eğimi 0, y eksenine paralel doğrunun eğimi tanımsızdır.',
    ],
    formula: 'Eğim m = dikey / yatay = (y₂ − y₁) / (x₂ − x₁)',
    tip: 'ax + by + c = 0 denkleminde y\'yi yalnız bırak; x\'in katsayısı eğimdir (m = −a / b).',
  },
  '8-matematik-u7-t5': {
    points: [
      'Üçgen eşitsizliği: bir kenarın uzunluğu diğer iki kenarın toplamından küçük, farkından büyüktür.',
      'Bir üçgende büyük açı karşısında uzun kenar, küçük açı karşısında kısa kenar bulunur.',
      'Eş açıların karşısındaki kenarlar da eştir.',
      'Dik üçgende en uzun kenar hipotenüstür; geniş açılı üçgende geniş açının karşısındaki kenardır.',
    ],
    formula: '|b − c| < a < b + c',
    tip: 'Kenarları 5 cm ve 8 cm olan üçgende üçüncü kenar 3 ile 13 arasındadır; tam sayıysa 4, 5, …, 12 olabilir.',
  },
  '8-matematik-u7-t6': {
    points: [
      'Kenarortay, köşeyi karşı kenarın orta noktasına birleştirir; üçgeni alanları eşit iki üçgene ayırır.',
      'Açıortay, bir iç açıyı iki eş açıya ayırır.',
      'Yükseklik, köşeden karşı kenara (ya da uzantısına) inen dikmedir.',
      'İkizkenar üçgende tepe açısından çizilen kenarortay, açıortay ve yükseklik aynı doğru parçasıdır; eşkenar üçgende bu üç köşe için de geçerlidir.',
    ],
    tip: 'Dik üçgende iki yükseklik dik kenarlardır; geniş açılı üçgende iki yükseklik üçgenin dışındadır.',
  },
  '8-tarih-u1-t4': {
    points: [
      'Osmanlı\'nın son döneminde devleti kurtarmak için Osmanlıcılık, İslamcılık, Türkçülük ve Batıcılık akımları ortaya çıktı.',
      'Osmanlıcılık bütün halkı eşit saymayı, İslamcılık Müslümanların birliğini, Türkçülük Türklerin birliğini savundu.',
      'Fransız İhtilali\'nin yaydığı milliyetçilik, çok uluslu Osmanlı Devleti\'nin dağılmasını hızlandırdı.',
      'Trablusgarp (1911–1912) ve Balkan Savaşları (1912–1913) büyük toprak kayıplarına yol açtı.',
    ],
    tip: 'Balkan Savaşları Osmanlıcılık düşüncesini, Arapların ayrılması İslamcılık düşüncesini zayıflattı.',
  },
  '8-tarih-u3-t4': {
    points: [
      'Millî Mücadele roman, şiir, resim, müzik ve sinemaya konu olmuştur.',
      'Eserler: Halide Edip Adıvar "Ateşten Gömlek", Yakup Kadri Karaosmanoğlu "Yaban", Tarık Buğra "Küçük Ağa".',
      'Mehmet Âkif Ersoy\'un yazdığı İstiklal Marşı 12 Mart 1921\'de TBMM\'de kabul edildi.',
      'Bu eserler bağımsızlık ruhunu yansıtır ve millî bilincin sonraki kuşaklara aktarılmasını sağlar.',
    ],
    tip: 'Sorularda eserin hangi duyguyu ya da olayı yansıttığı istenir; metindeki ipucunu izle.',
  },
  '8-tarih-u6-t1': {
    points: [
      'Cumhuriyet Halk Fırkası (1923) Mustafa Kemal tarafından kurulan ilk siyasi partidir.',
      'Terakkiperver Cumhuriyet Fırkası (1924) ilk muhalefet partisidir; Kâzım Karabekir ve arkadaşları kurdu, 1925\'te kapatıldı.',
      'Serbest Cumhuriyet Fırkası (1930), Mustafa Kemal\'in isteğiyle Fethi Okyar tarafından kuruldu ve aynı yıl kendini feshetti.',
      'Amaç millî iradeyi tam yansıtmak, hükûmeti denetlemek ve farklı görüşlerin mecliste temsilini sağlamaktı.',
    ],
    tip: 'Denemeler rejim karşıtlarının partilere sızması nedeniyle sonuçsuz kaldı; çok partili hayata 1945–1946\'da kalıcı olarak geçildi.',
  },
  '8-tarih-u6-t2': {
    points: [
      'Şeyh Sait İsyanı (Şubat 1925) Doğu Anadolu\'da çıktı; Takrir-i Sükûn Kanunu çıkarıldı ve İstiklal Mahkemeleri kuruldu.',
      'İsyan, Musul sorununda Türkiye\'nin elini zayıflattı ve Terakkiperver Cumhuriyet Fırkası\'nın kapatılmasında etkili oldu.',
      'İzmir Suikastı girişimi (Haziran 1926) Mustafa Kemal\'i hedef aldı, gerçekleşmeden ortaya çıkarıldı.',
      'Menemen Olayı\'nda (23 Aralık 1930) yedek subay ve öğretmen Kubilay şehit edildi.',
    ],
    tip: 'Ortak yön: Cumhuriyet yönetimini ve inkılapları hedef almaları.',
  },
  '8-tarih-u8-t1': {
    points: [
      'Mustafa Kemal Atatürk 10 Kasım 1938\'de saat 09.05\'te Dolmabahçe Sarayı\'nda vefat etti.',
      'Naaşı önce Etnografya Müzesi\'ne, 10 Kasım 1953\'te Anıtkabir\'e taşındı.',
      'Vefatı dünyada da derin üzüntü yarattı; yabancı basın onun barışçı ve büyük bir lider olduğunu yazdı.',
      '11 Kasım 1938\'de TBMM, İsmet İnönü\'yü ikinci Cumhurbaşkanı seçti.',
    ],
    tip: 'Eserleri: Nutuk, Geometri, Vatandaş İçin Medeni Bilgiler, Zabit ve Kumandan ile Hasbihâl.',
  },
  '8-tarih-u8-t2': {
    points: [
      'II. Dünya Savaşı 1 Eylül 1939\'da Almanya\'nın Polonya\'ya saldırmasıyla başladı, 1945\'te bitti.',
      'Türkiye savaşa fiilen katılmadı; denge politikası izledi. Adana (1943) ve Kahire (1943) görüşmelerinde savaşa çekilmek istendi.',
      'Savaşın etkileri: erkeklerin silah altına alınması, üretimin düşmesi, ekmek karnesi, karaborsa, Varlık Vergisi, Millî Korunma Kanunu.',
      'Türkiye Şubat 1945\'te Almanya ve Japonya\'ya savaş ilan ederek Birleşmiş Milletlerin kurucu üyeleri arasında yer aldı.',
    ],
    tip: 'Savaş sonrası demokratikleşme hızlandı: 1945\'te Millî Kalkınma Partisi, 1946\'da Demokrat Parti kuruldu.',
  },
  '8-turkce-u1-t5': {
    points: [
      'Benzetme: aralarında ortak yön olan iki şeyden zayıfı güçlüye benzetmektir: "Pamuk gibi elleri vardı."',
      'Kişileştirme: insan dışındaki varlığa insan özelliği vermektir: "Rüzgâr türkü söylüyordu."',
      'Konuşturma: insan dışındaki varlığı konuşturmaktır: "Dere, \'Beni kirletmeyin.\' dedi."',
      'Abartma: olduğundan çok ya da az göstermektir: "Bir ah çeksem dağı taşı eritir." Karşıtlık (tezat): zıt kavramları bir arada kullanmaktır.',
    ],
    tip: 'Konuşturma varsa kişileştirme de vardır; ama her kişileştirmede konuşturma yoktur.',
  },
  '8-turkce-u4-t6': {
    points: [
      'Fiilimsi, fiilden türeyip isim, sıfat ya da zarf görevinde kullanılan sözcüktür; olumsuzu yapılabilir ama çekime girmez.',
      'İsim-fiil ekleri: -ma, -ış, -mak (okuma, geliş, gezmek).',
      'Sıfat-fiil ekleri: -an, -ası, -mez, -ar, -dik, -ecek, -miş (gelen kişi, okunacak kitap).',
      'Zarf-fiil ekleri: -ken, -alı, -madan, -ince, -ip, -arak, -dıkça, -diğinde (gülerek, gelince).',
    ],
    tip: 'Şifreler: "ma-ış-mak" ve "anası mezar dikecekmiş". "Dolma, çakmak, dondurma" gibi kalıcı adlar fiilimsi değildir.',
  },
  '8-turkce-u4-t7': {
    points: [
      'Yüklemin türüne göre: fiil cümlesi (yüklem çekimli fiil), isim cümlesi (yüklem isim soylu).',
      'Yüklemin yerine göre: kurallı (yüklem sonda), devrik (yüklem sonda değil), eksiltili (yüklem yok).',
      'Anlamına göre: olumlu, olumsuz, soru, ünlem.',
      'Yapısına göre: basit, birleşik, sıralı, bağlı cümle.',
    ],
    tip: 'Biçimce olumsuz bir cümle anlamca olumlu olabilir: "Seni sevmiyor değilim." → seviyorum.',
  },
  '8-turkce-u5-t5': {
    points: [
      'Sözel mantıkta verilen bilgilerden kesin olan sonuç, akıl yürütülerek bulunur.',
      'Önce kişi, gün, yer gibi değişkenlerle bir tablo çiz; kesin bilgileri hemen yerleştir.',
      'Sonra "hemen önce, en az, yalnızca" gibi ifadeleri kullanarak seçenekleri ele.',
      'Birden çok durum oluşuyorsa hepsini yaz; "kesinlikle doğrudur" sorusunda her durumda doğru olanı seç.',
    ],
    tip: 'Metinde söylenmeyeni varsayma; "olabilir" ile "kesinlikle" aynı şey değildir.',
  },
}

export function getTopicSummary(topicName: string, topicId?: string): TopicSummary | null {
  if (topicId && TOPIC_SUMMARIES_BY_TOPIC_ID[topicId]) return TOPIC_SUMMARIES_BY_TOPIC_ID[topicId]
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
