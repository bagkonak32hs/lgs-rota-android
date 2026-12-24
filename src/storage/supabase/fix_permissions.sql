-- !! ÇALIŞTIRMAYIN: erişim kurallarını eski haline döndürür. Güncel kurallar: security_2_lockdown.sql
-- ============================================================
-- Sınav Koçum — İzin Düzeltme Scripti
-- Supabase SQL Editor'da çalıştırın
-- ============================================================

-- 1. Tablo düzeyinde grant: anon rolüne tüm tablolarda erişim
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO anon, authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated;

-- 2. Mevcut tüm RLS politikalarını sil (temiz başlangıç)
DO $$
DECLARE
  pol RECORD;
BEGIN
  FOR pol IN
    SELECT schemaname, tablename, policyname
    FROM pg_policies
    WHERE schemaname = 'public'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON %I.%I',
      pol.policyname, pol.schemaname, pol.tablename);
  END LOOP;
END $$;

-- 3. RLS'nin etkin olduğundan emin ol
ALTER TABLE subjects            ENABLE ROW LEVEL SECURITY;
ALTER TABLE units               ENABLE ROW LEVEL SECURITY;
ALTER TABLE topics              ENABLE ROW LEVEL SECURITY;
ALTER TABLE outcomes            ENABLE ROW LEVEL SECURITY;
ALTER TABLE questions           ENABLE ROW LEVEL SECURITY;
ALTER TABLE exam_definitions    ENABLE ROW LEVEL SECURITY;
ALTER TABLE app_settings        ENABLE ROW LEVEL SECURITY;
ALTER TABLE students            ENABLE ROW LEVEL SECURITY;
ALTER TABLE quiz_sessions       ENABLE ROW LEVEL SECURITY;
ALTER TABLE exam_attempts       ENABLE ROW LEVEL SECURITY;
ALTER TABLE exam_results        ENABLE ROW LEVEL SECURITY;
ALTER TABLE xp_log              ENABLE ROW LEVEL SECURITY;
ALTER TABLE student_achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE student_stats       ENABLE ROW LEVEL SECURITY;
ALTER TABLE topic_mastery       ENABLE ROW LEVEL SECURITY;
ALTER TABLE mistake_records     ENABLE ROW LEVEL SECURITY;
ALTER TABLE favorite_questions  ENABLE ROW LEVEL SECURITY;
ALTER TABLE app_users           ENABLE ROW LEVEL SECURITY;
ALTER TABLE licenses            ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments            ENABLE ROW LEVEL SECURITY;
ALTER TABLE support_tickets     ENABLE ROW LEVEL SECURITY;
ALTER TABLE support_replies     ENABLE ROW LEVEL SECURITY;

-- 4. Uygulama tabloları: anon tam erişim (seeding + kullanıcı verisi)
CREATE POLICY "anon_all" ON subjects          FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "anon_all" ON units             FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "anon_all" ON topics            FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "anon_all" ON outcomes          FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "anon_all" ON questions         FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "anon_all" ON exam_definitions  FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "anon_all" ON app_settings      FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "anon_all" ON students          FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "anon_all" ON quiz_sessions     FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "anon_all" ON exam_attempts     FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "anon_all" ON exam_results      FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "anon_all" ON xp_log            FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "anon_all" ON student_achievements FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "anon_all" ON student_stats     FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "anon_all" ON topic_mastery     FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "anon_all" ON mistake_records   FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "anon_all" ON favorite_questions FOR ALL USING (true) WITH CHECK (true);

-- 5. Hassas tablolar: anon erişimi tamamen kapat (yalnızca service_role)
CREATE POLICY "deny_anon" ON app_users       FOR ALL USING (auth.role() = 'service_role');
CREATE POLICY "deny_anon" ON licenses        FOR ALL USING (auth.role() = 'service_role');
CREATE POLICY "deny_anon" ON payments        FOR ALL USING (auth.role() = 'service_role');
CREATE POLICY "deny_anon" ON support_tickets FOR ALL USING (auth.role() = 'service_role');
CREATE POLICY "deny_anon" ON support_replies FOR ALL USING (auth.role() = 'service_role');
