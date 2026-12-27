# LGS Rota — Android Build & Yayın Rehberi

## 1. Gereksinimler
- Node.js 22+
- Java JDK 17 (Temurin önerilir)
- Android Studio (SDK 35, Build-Tools 35, Android SDK Platform-Tools)

## 2. Ortam Değişkenleri
`.env.android` dosyasında **yalnızca herkese açık** anahtarlar bulunur:
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`
- `VITE_SUPPORT_EMAIL`
- `VITE_LGS_EXAM_DATE`
- `VITE_ENABLE_SCHOOL` (`true`: okul modülü açık)

> **Güvenlik:** `.env`, `*.pem`, `*.jks`, `*.keystore`, `keystore.properties` ve Google Service Account JSON dosyaları asla git'e veya APK/AAB içine eklenmez.

## 3. Geliştirme & Build Komutları
```bash
# Web + Android assets derle ve Capacitor'a senkronize et
npm run build:android

# Android Studio'da aç
npm run open:android

# İmzalı Release AAB üret (keystore.properties tanımlıysa)
npm run bundle:android
```

## 4. Upload Keystore Oluşturma & İmzalama (Play App Signing)
1. Upload keystore üretin:
   ```bash
   keytool -genkeypair -v -storetype PKCS12 -keystore lgsrota-upload.jks \
     -keyalg RSA -keysize 2048 -validity 10000 -alias lgsrota-upload
   ```
2. Proje kökünde `keystore.properties` oluşturun (`.gitignore` tarafından korunur):
   ```properties
   storeFile=lgsrota-upload.jks
   storePassword=SIFRENIZ
   keyAlias=lgsrota-upload
   keyPassword=SIFRENIZ
   ```
3. `versionCode` için CI/CD veya build sırasında `ANDROID_VERSION_CODE` ortam değişkenini artırabilirsiniz (ör. `ANDROID_VERSION_CODE=2 npm run bundle:android`). `versionName` otomatik olarak `package.json`'dan okunur.

## 5. Supabase Backend Kurulumu
1. `supabase/migrations/202612180001_subscriptions.sql` migrasyonunu çalıştırın.
2. Edge Function gizli anahtarlarını ekleyin:
   ```bash
   supabase secrets set GOOGLE_PLAY_SERVICE_ACCOUNT_JSON="$(cat service-account.json)"
   supabase secrets set RTDN_WEBHOOK_SECRET="guclu-rastgele-secret"
   supabase secrets set ANDROID_PACKAGE_NAME="com.lgsrota.app"
   ```
3. Fonksiyonları yayınlayın:
   ```bash
   supabase functions deploy verify-purchase
   supabase functions deploy billing-webhook --no-verify-jwt
   ```
4. Supabase Dashboard → Authentication → URL Configuration → Redirect URLs listesine `com.lgsrota.app://auth/callback` ekleyin.

## 6. Eşitlik Kontrol Listesi (`routes.tsx`)
Tüm web rotaları Capacitor Android WebView içinde aynı kod tabanından çalışır:
- `/login`, `/sifre-yenile` (şifre kurtarma: bağlantı tarayıcıda açılır, kod uygulamaya yazılır), `/auth/callback`, `/splash`, `/onboarding`, `/profile`
- `/home`, `/karne` (haftalık karne), `/subjects`, `/curriculum`, `/curriculum/:subjectCode`, `/boss/:topicId`, `/topic/:topicId`
- `/quiz/:mode`, `/quiz/result/:sessionId`, `/exam`, `/exam/result/:attemptId`, `/lgs-arena`, `/exam-archive`
- `/mistakes`, `/favorites`, `/missions`, `/game-map`, `/achievements`, `/avatar`, `/analytics`
- `/profile/:studentId`, `/parent`, `/settings`, `/offline`, `/about`, `/support`, `/privacy`
- `/license` (Android'de abonelik durum ekranı), `/subscribe` (Android Google Play Paywall)
- `/okulum` (öğrencinin okulu), `/okulum/test/:testId` (okul testi), `/okulum/sinav/:examId` (canlı sınav; sürerken geri tuşu iki kez basılınca çıkar), `/okul` (yönetici/öğretmen paneli; uygulamada giriş ekranındaki bağlantıdan açılır)
