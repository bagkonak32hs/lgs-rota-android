# GÖREV: "LGS Rota / Sınav Koçum" — Birebir Android Uygulaması (Google Play Abonelikli)

Sen kıdemli bir mobil + web mühendisisin. Elimde React 19 + Vite 8 + TypeScript + Tailwind 4 +
Supabase + Dexie (IndexedDB) + Three.js ile yazılmış, PWA olarak çalışan bir LGS hazırlık uygulaması
var (proje kökü: `sinav-kocum/`). Bu uygulamanın Google Play'de yayınlanacak **birebir, eksiksiz**
bir Android sürümünü yapacaksın. Tek fark ödeme sistemi: Android'de ödeme **yalnızca Google Play
Billing aboneliği** ile olacak.

## 0. Altın kurallar (asla ihlal etme)
1. **Tek kod tabanı.** Ayrı bir Android projesi YAZMA. Mevcut React kodunu **Capacitor 7** ile sar.
   Web sürümü hiçbir şekilde bozulmayacak, davranışı değişmeyecek.
2. **Birebir eşitlik.** Web'deki her sayfa, rota, özellik, animasyon, 3D sahne, laboratuvar, oyun,
   rozet, veri ve hesaplama Android'de de aynı olacak. Hiçbir özelliği "mobilde gerek yok" diye
   çıkarma, sadeleştirme, yer tutucu bırakma. `routes.tsx` içindeki **tüm rotalar** çalışmalı.
3. **Platform ayrımı tek noktadan.** `src/platform/` klasörünü oluştur (vite.config.ts'de `@platform`
   alias'ı zaten tanımlı). `isNativeAndroid()` gibi yardımcılar burada olsun. Bileşenlerin içine
   dağınık `if (Capacitor...)` serpiştirme; platform farkları adaptörlerle çözülsün.
4. **Gizli anahtar sızdırma.** `.env`, `license_private_key.pem`, Google servis hesabı JSON'u,
   Supabase service_role anahtarı ASLA APK/AAB'ye veya git'e girmeyecek. Build sonrası paket
   içeriğini tarayıp bunu doğrula.
5. Her aşamadan sonra `npm run typecheck`, `npm run lint`, `npm test` geçmeli. Mevcut testleri
   bozma; yeni mantık için test yaz.

## 1. Önce keşif (kod yazmadan önce)
Aşağıdakileri oku ve bana kısa bir rapor ver:
- `src/app/routes.tsx` (tüm rotalar), `src/components/layout/*` (mobil gezinme),
- `src/engines/license/LicenseEngine.ts` → `FREE_FEATURES`, `PRO_FEATURES`, `FULL_FEATURES`,
  `getFeaturesForEdition`, `evaluateStoredLicense`,
- `src/hooks/useLicense.ts`, `src/components/ui/LicenseGate.tsx` ve **LicenseGate / useLicense /
  features.* / maxDailyQuestions kullanılan her yer** (grep ile tam liste çıkar),
- `src/features/license/LicensePage.tsx`, `src/engines/license/PaymentReceiptService.ts`,
- `src/features/auth/AuthPage.tsx` + `AuthCallback.tsx` (Google OAuth akışı),
- `src/hooks/usePWA.ts`, `components/pwa/*`, `vite.config.ts` (VitePWA),
- Tarayıcıya bağlı API'ler: `window.open` (MistakesPage yazdırma), `navigator.clipboard`,
  `speechSynthesis`/`AudioContext` (FocusAudioService, ambientFocusAudio), `<input type="file">`,
  `beforeinstallprompt`, `useTVNavigation`.
Rapor: "Ücretsiz katman tam olarak şunları içeriyor / şunlar kilitli" tablosu + taşıma riski listesi.

## 2. Ücretsiz kullanım (web ile BİREBİR aynı)
- Android'de aboneliği olmayan kullanıcı, **web'de lisanssız bir kullanıcının yapabildiği her şeyi
  aynen** yapabilir; ne fazla ne eksik. Kaynak her zaman `FREE_FEATURES` ve mevcut `LicenseGate`
  kullanımlarıdır. Ücretsiz sınırları ikinci bir yerde KOPYALAMA; aynı sabitleri kullan.
- Günlük soru sınırı (`maxDailyQuestions`), profil sınırı (`maxStudents`) ve kilitli özellikler
  web'deki mantıkla, aynı kodla sayılır.
- Kilitli bir özelliğe dokunulduğunda `LicenseGate` Android'de "Lisans Sayfasına Git" yerine
  **"Premium'a Geç"** der ve yerel abonelik ekranını (Paywall) açar. Metinlerdeki "lisans anahtarı /
  öğretmeninden-velinden al" ifadeleri Android'de abonelik diline çevrilir (web metni değişmez).

## 3. Google Play abonelik sistemi
### 3.1 Ürünler (Play Console'da oluşturulacak; kodda sabit olarak tanımla)
Mevcut sürüm yapısını koru:
| Abonelik ID | Karşılığı | Base plan'lar |
|---|---|---|
| `lgsrota_pro` | `edition: 'pro'` → `PRO_FEATURES` | `monthly` (P1M), `yearly` (P1Y) |
| `lgsrota_premium` | `edition: 'premium'` → `FULL_FEATURES` | `monthly` (P1M), `yearly` (P1Y) |
- İsteğe bağlı teklif: yeni kullanıcıya 7 gün ücretsiz deneme (`free-trial-7d`), sadece ilk kez alana.
- Fiyatlar koda yazılmaz; Play'den gelen yerelleştirilmiş fiyat (`formattedPrice`) gösterilir.
- Plan yükseltme/düşürme (Pro ↔ Premium, aylık ↔ yıllık) Play'in proration kurallarıyla desteklenir.

### 3.2 İstemci (Capacitor)
- Kütüphane: `@revenuecat/purchases-capacitor` (RevenueCat), Google Play Billing Library 7+ üzerinde.
  RevenueCat kullanıcı kimliği = **Supabase auth user id** (`Purchases.logIn(userId)`), anonim alım yok.
- `src/platform/billing/` altında `BillingService` arayüzü:
  `getOfferings()`, `purchase(productId, basePlanId)`, `restore()`, `getEntitlements()`,
  `openManageSubscription()` → Play abonelik yönetim sayfası
  (`https://play.google.com/store/account/subscriptions?sku=...&package=...`).
  Web'de bu servis no-op'tur.
- **Paywall ekranı** (`/subscribe`, sadece Android): uygulamanın mevcut tasarım diline
  (`DESIGN.md`, `src/styles/tokens.css`, mevcut Card/Button/Badge bileşenleri) %100 uygun;
  Pro vs Premium karşılaştırma tablosu (özellik listesi `PRO_FEATURES`/`FULL_FEATURES`'tan
  otomatik üretilir), aylık/yıllık geçişi, yıllıkta tasarruf rozeti, deneme bilgisi,
  "Satın Alımları Geri Yükle", "Aboneliği Yönet", Gizlilik Politikası + Kullanım Şartları linkleri,
  otomatik yenileme ve iptal açıklaması (Play politikasının zorunlu tuttuğu metinler).
- Durumlar: yükleniyor, ağ yok, kullanıcı iptal etti, ödeme bekliyor (pending), zaten sahip,
  hata — hepsi Türkçe, kullanıcı dostu mesajlarla.

### 3.3 Sunucu doğrulama (güvenlik — istemciye güvenme)
- RevenueCat webhook → **Supabase Edge Function** `billing-webhook` (imza/Authorization header
  doğrulamalı). Olaylar: INITIAL_PURCHASE, RENEWAL, CANCELLATION, UNCANCELLATION, BILLING_ISSUE,
  EXPIRATION, PRODUCT_CHANGE, SUBSCRIPTION_PAUSED, REFUND.
- Yeni tablo `subscriptions` (migration olarak `supabase/migrations/` altına):
  `user_id, platform ('google_play'), product_id, base_plan_id, edition, status
  ('active'|'in_grace'|'on_hold'|'paused'|'canceled'|'expired'|'refunded'), current_period_end,
  auto_renew, original_transaction_id, updated_at`.
  **RLS:** kullanıcı sadece kendi satırını OKUR; yazma sadece service_role (Edge Function).
- Hak (entitlement) çözümleme tek yerde: `LicenseEngine.getStatus()` genişletilir →
  aktif/grace durumundaki abonelik varsa `getFeaturesForEdition(edition)` döner;
  yoksa mevcut lisans mantığı (web lisansları) aynen çalışır; ikisi de varsa **daha yüksek
  edition** kazanır. `useLicense` ve `LicenseGate` imzaları DEĞİŞMEZ.
- Android'de mevcut "30 gün tolerans" mantığı abonelikler için UYGULANMAZ; bunun yerine Play'in
  grace period / account hold durumları kullanılır. Grace'te erişim sürer + "ödeme sorunu" bandı
  gösterilir; on_hold'da ücretsiz katmana düşer.
- Çevrimdışı: son doğrulanmış hak durumu cihazda imzalı/zaman damgalı önbelleğe alınır; en fazla
  `current_period_end` + 3 gün geçerli sayılır, sonra ağ gerekir.
- Abonelik **hesaba bağlıdır**: Android'de alınan Premium, aynı hesapla web'e girildiğinde de
  geçerlidir (web tarafı `subscriptions` tablosunu okur). Web'de alınmış eski lisanslar da
  Android'de aynı hesapla açılır.

### 3.4 Google Play politika uyumu (zorunlu)
Android sürümünde (`isNativeAndroid()` true iken):
- IBAN / havale / dekont yükleme ekranları (`LicensePage` ödeme kısmı, `PaymentReceiptService`
  istemci akışı) **tamamen gizlenir**. Web'de aynen kalır.
- Uygulama dışı ödemeye yönlendiren hiçbir link, buton, metin, e-posta yönlendirmesi yok.
- Lisans kodu girme alanı Android'de gösterilmez (hesaba önceden tanımlı lisanslar otomatik
  tanınır, bu serbesttir).
- `/license` rotası Android'de abonelik durum sayfasına dönüşür: mevcut plan, yenileme tarihi,
  "Aboneliği Yönet", "Geri Yükle".
- Hedef kitle 12–14 yaş → Play **Families / Hedef kitle ve içerik** gereksinimlerine uy:
  reklam SDK'sı yok, sadece Families uyumlu SDK'lar, veri toplama minimum; Data Safety formu
  için hangi verinin nereye gittiğini çıkaran bir `PLAY_DATA_SAFETY.md` hazırla.
- Uygulama içinden hesap silme talebi + web'den hesap silme URL'si (Play zorunluluğu).

## 4. Android platform uyarlamaları (özellik kaybı olmadan)
| Konu | Yapılacak |
|---|---|
| Google OAuth (`AuthPage.tsx`) | `redirectTo` Android'de deep link: `com.lgsrota.app://auth/callback`; `@capacitor/app` `appUrlOpen` ile yakala, `AuthCallback` mantığını çalıştır; Custom Tabs (`@capacitor/browser`) ile aç. Supabase redirect allow-list'e ekle. E-posta/şifre girişi aynen çalışsın. |
| Yönlendirme | `createBrowserRouter` korunur; Capacitor `androidScheme: 'https'` ile çalıştığını doğrula. Tüm derin linkler (ör. `/quiz/:mode`, `/lgs-arena`) App Links ile açılabilsin. |
| Android geri tuşu | `@capacitor/app` `backButton`: modal/overlay açıksa kapat → değilse router'da geri → ana sayfadaysa çift basışta çık. |
| Yazdırma (`MistakesPage` `window.open`) | Android'de HTML → PDF üret, `@capacitor/filesystem` + `@capacitor/share` ile paylaş/kaydet. Çıktının içeriği web'deki baskıyla aynı. |
| Panoya kopyalama / paylaşım | `@capacitor/clipboard`; `ParentDashboard` paylaşımı `@capacitor/share` ile yerel paylaşım menüsü. |
| Dosya/foto seçimi | Mevcut `<input type=file>` çalışmalı; gerekirse `@capacitor/camera`. |
| Ses (`speechSynthesis`, `AudioContext`) | WebView'de doğrula; TTS Türkçe ses yoksa `@capacitor-community/text-to-speech` ile yedekle. Odak sesleri arka plana geçince doğru dursun. |
| PWA | Android'de service worker kaydı, `InstallPrompt`, `UpdateBanner`, `beforeinstallprompt` devre dışı; web'de aynen kalır. |
| Çevrimdışı içerik | `public/lgs-pages`, `public/scientists`, soru verileri APK içinde paketlenir → tam çevrimdışı. `OfflineCenterPage` Android'de doğru durum gösterir. |
| Bildirimler | `notificationStore` + yayın bildirimleri: `@capacitor/local-notifications` (çalışma hatırlatıcıları), Android 13+ izin isteği akışıyla. |
| Ekran | Status bar / navigation bar renkleri tema ile senkron (`@capacitor/status-bar`), safe-area/edge-to-edge (Android 15) düzgün, klavye açılınca içerik kaymasın (`@capacitor/keyboard`). Dikey kilit (manifest'teki gibi). |
| Splash & ikon | `sinav_koçum_icon.png`'den adaptive icon + Android 12 splash (`@capacitor/splash-screen`), mevcut `SplashPage` ile kesintisiz geçiş. |
| TV modu (`useTVNavigation`, `build:tv`) | Telefon build'inde mevcut davranışı koru; kırma. |
| Performans | Three.js sahneleri (SolarSystem3D, RealisticStarfieldCanvas) orta seviye Android'de 50+ FPS; gerekirse cihaz gücüne göre kalite düşür, özelliği kaldırma. |
| Harici linkler | `topicVideos` vb. harici linkler sistem tarayıcısında/Custom Tab'da açılır, WebView'i ele geçirmez. |

## 5. Build & yayın
- `appId: com.lgsrota.app` (ben değiştirebilirim), `appName: LGS Rota`, minSdk 24, targetSdk = Play'in
  güncel zorunluluğu.
- Script'ler: `build:android` (vite build --mode android → `cap sync android`), `open:android`,
  `bundle:android` (imzalı AAB). `.env.android` ayrı; sadece public anahtarlar.
- Sürümleme: `versionCode` otomatik artan, `versionName` package.json'dan.
- İmzalama: Play App Signing; upload keystore yolu ve şifreleri `.gitignore`'da, README'de nasıl
  üretileceği yazılı.
- `.github/workflows/ci.yml`'e Android build job'u (AAB üretir, imzalamaz).
- ProGuard/R8 RevenueCat kurallarıyla uyumlu.

## 6. Test & kabul kriterleri
- **Eşitlik kontrol listesi:** `routes.tsx`'teki her rota için "web ✅ / android ✅" tablosu üret ve
  gerçek cihaz/emülatörde tek tek doğrula.
- Birim testleri: entitlement çözümleme (abonelik yok / pro / premium / grace / on_hold / expired /
  web lisansı + abonelik birlikte), ücretsiz günlük soru sınırı, Android'de ödeme UI gizleme.
- Play **License Testing** hesaplarıyla: satın alma, yenileme (hızlandırılmış test süreleri),
  iptal, grace, account hold, iade, plan değişimi, geri yükleme, cihaz değiştirme, çevrimdışı
  açılış senaryoları.
- Playwright e2e (`tests/e2e`) web'de hâlâ geçiyor.
- Paket taraması: AAB içinde `.env`, `.pem`, service_role yok.

## 7. Teslim edilecekler
1. Kod değişiklikleri (küçük, gözden geçirilebilir commit'ler halinde).
2. `ANDROID.md`: kurulum, build, imzalama, test, yayın adımları.
3. `PLAY_CONSOLE_SETUP.md`: abonelik ürünleri/base plan/teklif oluşturma, RevenueCat bağlama,
   RTDN/Pub/Sub, servis hesabı izinleri, License Testing, store listing, içerik derecelendirme,
   hedef kitle, Data Safety yanıtları — adım adım.
4. `PLAY_DATA_SAFETY.md`.
5. Eşitlik kontrol tablosu ve test raporu.

## Çalışma şekli
Önce 1. bölümdeki keşif raporunu ve bir uygulama planı sun, onayımı bekle. Sonra aşama aşama ilerle
(Capacitor iskeleti → platform adaptörleri → auth/deep link → billing istemci → Edge Function +
tablo → entitlement → paywall → politika gizlemeleri → cilalama → test → dokümanlar). Emin olmadığın
bir karar varsa varsayım yapma, sor.

Bir de şunları bilmen lazım:

- Uygulama kimliği: Promptta com.lgsrota.app yazdım. Play'e bir kez yüklendikten sonra değiştirilemez, istersen şimdi değiştir.
- RevenueCat: Satın alma doğrulamasını kolaylaştırdığı için seçtim. Aylık geliri 2.500 dolara kadar ücretsiz. Üçüncü taraf bir servis istemiyorsan bunun yerine doğrudan Google Play Developer API kullanılabilir, ama iş daha uzun sürer.
- Lisansların güvenliği: Şu anki lisans sisteminde lisans bilgisi doğrudan istemci tarafından yazılıyor (patchStudentSettings, setSetting). Bu yüzden aboneliğin sunucuda doğrulanmasını şart koydum. Web tarafındaki lisanslar da aynı açığı taşıyor, onu ayrıca düzeltmek iyi olur.