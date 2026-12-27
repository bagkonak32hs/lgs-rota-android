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
| Personel profili: ad, unvan, telefon, kısa bilgi, profil fotoğrafı | `school_staff_profiles`, `school_members`; aynı okulun personeli görür | Okul içi tanıma ve iletişim | İsteğe bağlı (ad hariç) |
| Okul personeli arasındaki mesajlar ve ekleri (belge veya görsel, en fazla 10 MB) | `school_messages`, `school_message_reads`, özel `school-files` deposu; alıcı veya "tüm personel" seçilirse okul personeli görür | Okul içi iletişim | İsteğe bağlı |
| Okulun hazırladığı sorular ve yüklediği soru görselleri | `school_questions`, `school-files` deposu; okul personeli ve testi alan öğrenciler görür | Okul testi ve canlı sınav hazırlama | İsteğe bağlı |
| Okul testi cevapları ve sonucu | `school_test_results`; öğretmen ve okul yöneticisi görür | Okul testleri | Teste giren öğrenciler |
| Canlı sınav: cevaplar, giriş ve son görülme zamanı, bulunduğu soru, sınav ekranından ayrılma sayısı, sonuç | `school_live_entries` ve sonuç kayıtları; öğretmen ve okul yöneticisi görür | Sınavı yürütme ve canlı takip | Sınava giren öğrenciler |
| Çalışma analizi (soru süreleri, çalışma günleri, ipucu kullanımı ve sonuçlardan hesaplanır) ve onay kaydı | Hesaplanır; onay `school_analysis_consents` tablosunda. Öğretmen ve okul yöneticisi görür | Öğrenciye destek | İsteğe bağlı; ayrı veli onayı ister, istenince kapatılır |
| Öğretmenin verdiği kişisel görevler, öğrenci notları, sınıf raporları ve yönetici yanıtı | `school_tasks`, `school_sent_reports`, `school_report_replies` | Okul takibi | İsteğe bağlı |
| Koç tercihleri: günlük çalışma süresi, hedef lise | `students.settings`; günün planı ve "Bugün değil" seçimi yalnızca cihazda | Kişisel çalışma planı | İsteğe bağlı |
| Hesap silme talebi | Supabase `account_deletion_requests` tablosu | Kullanıcı talebiyle veri silme | İsteğe bağlı |

## 3. Hesap Silme (Play Zorunluluğu)
- **Uygulama içi:** Ayarlar → Tehlikeli Bölge → **Hesap Silme Talebi Oluştur**
- **Web URL:** `https://lgsrota.app/privacy` (veya gizlilik/destek sayfası üzerinden hesap silme talebi)

## 4. Play Console Form Yanıtları
- *Does your app collect or share any of the required user data types?* → **Yes**
- *Is all of the user data collected by your app encrypted in transit?* → **Yes**
- *Do you provide a way for users to request that their data is deleted?* → **Yes**
- *Data types collected:* Personal info (Name, Email address), Personal info (Phone number, Other info: unvan ve kısa bilgi — yalnızca okul personeli, isteğe bağlı), Messages (Other in-app messages — okul personeli mesajları), Photos and videos (Photos — profil fotoğrafı, soru görseli, mesaj eki), Files and docs (mesaj ekleri), App activity (App interactions — test/sınav ilerlemesi, sınav ekranından ayrılma sayısı; Other user-generated content — okul soruları, öğretmen notları ve raporları), Financial info (Purchase history — Google Play subscription state).
- *Data shared with third parties:* **No** (veriler üçüncü taraflarla paylaşılmaz/satılmaz).
