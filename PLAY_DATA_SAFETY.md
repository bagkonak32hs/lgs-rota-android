# Google Play Data Safety (Veri Güvenliği) Rehberi

## 1. Veri Toplama Özeti
- **Reklam SDK'sı:** Yok (`AD_ID` izni kullanılmaz).
- **Üçüncü Parti Ödeme İşlemcisi:** Yok (yalnızca Google Play Billing kullanılır).
- **İletim Güvenliği:** Tüm ağ trafiği HTTPS (TLS) üzerinden şifrelenir (`allowMixedContent: false`).

## 2. Toplanan Veriler ve Amaçları

| Veri Türü | Nereye Gider? | Amaç | İsteğe Bağlı mı? |
|---|---|---|---|
| E-posta adresi, İsim | Supabase Auth & `students` tablosu | Hesap oluşturma, giriş ve profil yönetimi | Zorunlu (giriş için) |
| Öğrenci sınıf düzeyi, test/sınav sonuçları, yanlışlar, XP/rozetler | Supabase (`quiz_sessions`, `exam_results`, `student_stats`, `mistake_records`) + yerel IndexedDB | Uygulama işlevselliği, ilerleme takibi ve kişiselleştirme | Zorunlu |
| Satın alma token'ı, abonelik durumu, dönem bitiş tarihi | Google Play Billing → Supabase Edge Function → `subscriptions` tablosu | Abonelik doğrulama ve hak yönetimi | Yalnızca abone olanlar |
| Okula katılan öğrencinin çalışma verileri (testler, denemeler, hakimiyet, ödevler, yanlışlar) | Öğrencinin katıldığı okulun yöneticisi ve sınıf öğretmeni (uygulama içinde) | Okul takibi; veli onayı kutusu işaretlenmeden katılım olmaz, öğrenci istediği an ayrılabilir | İsteğe bağlı |
| Hesap silme talebi | Supabase `account_deletion_requests` tablosu | Kullanıcı talebiyle veri silme | İsteğe bağlı |

## 3. Hesap Silme (Play Zorunluluğu)
- **Uygulama içi:** Ayarlar → Tehlikeli Bölge → **Hesap Silme Talebi Oluştur**
- **Web URL:** `https://lgsrota.app/privacy` (veya gizlilik/destek sayfası üzerinden hesap silme talebi)

## 4. Play Console Form Yanıtları
- *Does your app collect or share any of the required user data types?* → **Yes**
- *Is all of the user data collected by your app encrypted in transit?* → **Yes**
- *Do you provide a way for users to request that their data is deleted?* → **Yes**
- *Data types collected:* Personal info (Name, Email address), App activity / App info (Quiz & exam progress), Financial info (Purchase history — Google Play subscription state).
- *Data shared with third parties:* **No** (veriler üçüncü taraflarla paylaşılmaz/satılmaz).
