-- !! ÇALIŞTIRMAYIN: erişim kurallarını eski haline döndürür. Güncel kurallar: security_2_lockdown.sql
-- ============================================================
-- SINAV KOÇUM — Row Level Security Politikaları
-- Supabase SQL Editor'da schema.sql'den SONRA çalıştırın
-- ============================================================

-- ── Müfredat tabloları (herkese okunabilir, yazma kapalı) ────

ALTER TABLE subjects   ENABLE ROW LEVEL SECURITY;
ALTER TABLE units      ENABLE ROW LEVEL SECURITY;
ALTER TABLE topics     ENABLE ROW LEVEL SECURITY;
ALTER TABLE outcomes   ENABLE ROW LEVEL SECURITY;
ALTER TABLE questions  ENABLE ROW LEVEL SECURITY;

CREATE POLICY "subjects_read_all"  ON subjects  FOR SELECT USING (true);
CREATE POLICY "units_read_all"     ON units     FOR SELECT USING (true);
CREATE POLICY "topics_read_all"    ON topics    FOR SELECT USING (true);
CREATE POLICY "outcomes_read_all"  ON outcomes  FOR SELECT USING (true);
CREATE POLICY "questions_read_all" ON questions FOR SELECT USING (true);

-- Müfredatı yalnızca service role yazabilir (admin panel)
CREATE POLICY "subjects_service_write"  ON subjects  FOR ALL USING (auth.role() = 'service_role');
CREATE POLICY "units_service_write"     ON units     FOR ALL USING (auth.role() = 'service_role');
CREATE POLICY "topics_service_write"    ON topics    FOR ALL USING (auth.role() = 'service_role');
CREATE POLICY "outcomes_service_write"  ON outcomes  FOR ALL USING (auth.role() = 'service_role');
CREATE POLICY "questions_service_write" ON questions FOR ALL USING (auth.role() = 'service_role');

-- ── Uygulama ayarları (herkese okunabilir) ───────────────────

ALTER TABLE app_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "app_settings_read_all"    ON app_settings FOR SELECT USING (true);
CREATE POLICY "app_settings_service_rw"  ON app_settings FOR ALL    USING (auth.role() = 'service_role');

-- Lisans ayarları (stored_license, machine_id) anon tarafından yazılabilir
-- çünkü uygulama auth kullanmıyor; public key + imza doğrulaması yeterli
CREATE POLICY "app_settings_anon_write"  ON app_settings FOR INSERT WITH CHECK (true);
CREATE POLICY "app_settings_anon_update" ON app_settings FOR UPDATE USING (true);

-- ── Sınav tanımları (herkese okunabilir) ────────────────────

ALTER TABLE exam_definitions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "exam_defs_read_all"    ON exam_definitions FOR SELECT USING (true);
CREATE POLICY "exam_defs_service_rw"  ON exam_definitions FOR ALL    USING (auth.role() = 'service_role');

-- ── Öğrenci tabloları (anon — kendi verisine erişir) ─────────
-- NOT: Uygulama Supabase Auth kullanmıyor; student_id cihazda saklanır.
-- Şu an tüm anon erişimine izin veriliyor; Supabase Auth entegre edilince
-- auth.uid() = user_id kontrolü eklenmeli.

ALTER TABLE students              ENABLE ROW LEVEL SECURITY;
ALTER TABLE quiz_sessions         ENABLE ROW LEVEL SECURITY;
ALTER TABLE exam_attempts         ENABLE ROW LEVEL SECURITY;
ALTER TABLE exam_results          ENABLE ROW LEVEL SECURITY;
ALTER TABLE xp_log                ENABLE ROW LEVEL SECURITY;
ALTER TABLE student_achievements  ENABLE ROW LEVEL SECURITY;
ALTER TABLE student_stats         ENABLE ROW LEVEL SECURITY;
ALTER TABLE topic_mastery         ENABLE ROW LEVEL SECURITY;
ALTER TABLE mistake_records       ENABLE ROW LEVEL SECURITY;
ALTER TABLE favorite_questions    ENABLE ROW LEVEL SECURITY;

-- Anon: kendi öğrenci satırına tam erişim (TODO: auth ile kısıtlanacak)
CREATE POLICY "students_anon_all"             ON students             FOR ALL USING (true);
CREATE POLICY "quiz_sessions_anon_all"        ON quiz_sessions        FOR ALL USING (true);
CREATE POLICY "exam_attempts_anon_all"        ON exam_attempts        FOR ALL USING (true);
CREATE POLICY "exam_results_anon_all"         ON exam_results         FOR ALL USING (true);
CREATE POLICY "xp_log_anon_all"               ON xp_log               FOR ALL USING (true);
CREATE POLICY "student_achievements_anon_all" ON student_achievements FOR ALL USING (true);
CREATE POLICY "student_stats_anon_all"        ON student_stats        FOR ALL USING (true);
CREATE POLICY "topic_mastery_anon_all"        ON topic_mastery        FOR ALL USING (true);
CREATE POLICY "mistake_records_anon_all"      ON mistake_records      FOR ALL USING (true);
CREATE POLICY "favorite_questions_anon_all"   ON favorite_questions   FOR ALL USING (true);

-- ── Lisans & Ödeme tabloları (service role only) ─────────────

ALTER TABLE app_users        ENABLE ROW LEVEL SECURITY;
ALTER TABLE licenses         ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments         ENABLE ROW LEVEL SECURITY;
ALTER TABLE support_tickets  ENABLE ROW LEVEL SECURITY;
ALTER TABLE support_replies  ENABLE ROW LEVEL SECURITY;

CREATE POLICY "app_users_service"       ON app_users       FOR ALL USING (auth.role() = 'service_role');
CREATE POLICY "licenses_service"        ON licenses        FOR ALL USING (auth.role() = 'service_role');
CREATE POLICY "payments_service"        ON payments        FOR ALL USING (auth.role() = 'service_role');
CREATE POLICY "support_tickets_service" ON support_tickets FOR ALL USING (auth.role() = 'service_role');
CREATE POLICY "support_replies_service" ON support_replies FOR ALL USING (auth.role() = 'service_role');
