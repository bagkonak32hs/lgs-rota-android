# Google Play Console Kurulum Rehberi (Doğrudan Google Play Billing)

## 1. Uygulama Oluşturma & Paket Kimliği
- **Paket Adı:** `com.lgsrota.app`
- **Uygulama Adı:** LGS Rota
- **Varsayılan Dil:** Türkçe (`tr-TR`)
- **Hedef Kitle:** 12–14 yaş (Ortaokul / LGS) → **Families (Aileler)** politikalarına uygun (reklam SDK'sı yok, `AD_ID` izni yok).

## 2. Abonelik Ürünleri (Monetize → Subscriptions)
Aşağıdaki iki aboneliği birebir aynı ID'lerle oluşturun:

| Product ID | Adı | Base Plan 1 | Base Plan 2 | Teklif (Offer) |
|---|---|---|---|---|
| `lgsrota_pro` | LGS Rota Pro | `monthly` (P1M) | `yearly` (P1Y) | `free-trial-7d` (7 gün ücretsiz, ilk kez alana) |
| `lgsrota_premium` | LGS Rota Premium | `monthly` (P1M) | `yearly` (P1Y) | `free-trial-7d` (7 gün ücretsiz, ilk kez alana) |

> Fiyatları yalnızca Play Console üzerinden tanımlayın; uygulama yerelleştirilmiş fiyatı (`formattedPrice`) doğrudan Google Play'den okur.

## 3. Google Cloud Service Account & Play Developer API
1. Play Console → **Setup → API access** bölümünden Google Cloud projenizi bağlayın.
2. Google Cloud Console'da **Google Play Android Developer API**'yi etkinleştirin.
3. Bir Service Account oluşturun (`lgsrota-billing-verifier`) ve JSON anahtarını indirin (bu dosyayı asla git'e eklemeyin).
4. Play Console → **Users and permissions** bölümünden bu Service Account'u davet edip **View financial data** ve **Manage orders and subscriptions** izinlerini verin.
5. JSON içeriğini Supabase Secret olarak yükleyin (`GOOGLE_PLAY_SERVICE_ACCOUNT_JSON`).

## 4. Real-Time Developer Notifications (RTDN / Pub/Sub)
1. Google Cloud Pub/Sub'da `lgsrota-play-rtdn` topic'i oluşturun.
2. `google-play-developer-notifications@system.gserviceaccount.com` hesabına bu topic üzerinde **Pub/Sub Publisher** yetkisi verin.
3. Push Subscription oluşturun → Endpoint URL:
   `https://<SUPABASE_PROJECT_REF>.supabase.co/functions/v1/billing-webhook?token=<RTDN_WEBHOOK_SECRET>`
4. Play Console → **Monetization setup** içine Topic adını (`projects/<PROJECT_ID>/topics/lgsrota-play-rtdn`) yapıştırıp **Send test notification** ile doğrulayın.

## 5. License Testing (Test Senaryoları)
Play Console → **Setup → License testing** altına test Gmail hesaplarınızı ekleyin.
Internal Testing kanalına imzalı AAB yükledikten sonra aşağıdaki senaryoları hızlandırılmış test süreleriyle (5 dk = 1 ay vb.) doğrulayın:
- Satın alma (Pro & Premium, Aylık & Yıllık, 7 gün deneme)
- Otomatik yenileme, İptal, Grace period (ödeme hatası), Account Hold, İade (`REFUND`)
- Plan yükseltme/düşürme (Pro ↔ Premium)
- Satın alımları geri yükleme ve cihaz değiştirme (aynı Supabase hesabıyla giriş)
- Çevrimdışı açılış (`current_period_end + 3 gün` tolerans doğrulaması)
