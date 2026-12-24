-- !! ÇALIŞTIRMAYIN: erişim kurallarını eski haline döndürür. Güncel kurallar: security_2_lockdown.sql
-- Admin panelinde tüm öğrenci verilerinin görünmesi için RLS düzeltmesi
-- SORUN: Owner-only policy'ler admin sorgularını kısıtlıyor.
-- ÇÖZÜM: SELECT için ek açık policy ekle.

-- Öğrenciler tablosu
DROP POLICY IF EXISTS "students_read_all" ON public.students;
CREATE POLICY "students_read_all"
  ON public.students FOR SELECT USING (true);

-- student_stats tablosu
DROP POLICY IF EXISTS "student_stats_read_all" ON public.student_stats;
CREATE POLICY "student_stats_read_all"
  ON public.student_stats FOR SELECT USING (true);

-- mistake_records tablosu
DROP POLICY IF EXISTS "mistake_records_read_all" ON public.mistake_records;
CREATE POLICY "mistake_records_read_all"
  ON public.mistake_records FOR SELECT USING (true);

-- favorite_questions tablosu
DROP POLICY IF EXISTS "favorite_questions_read_all" ON public.favorite_questions;
CREATE POLICY "favorite_questions_read_all"
  ON public.favorite_questions FOR SELECT USING (true);

-- student_achievements tablosu
DROP POLICY IF EXISTS "student_achievements_read_all" ON public.student_achievements;
CREATE POLICY "student_achievements_read_all"
  ON public.student_achievements FOR SELECT USING (true);

-- xp_log tablosu
DROP POLICY IF EXISTS "xp_log_read_all" ON public.xp_log;
CREATE POLICY "xp_log_read_all"
  ON public.xp_log FOR SELECT USING (true);

-- quiz_sessions tablosu
DROP POLICY IF EXISTS "quiz_sessions_read_all" ON public.quiz_sessions;
CREATE POLICY "quiz_sessions_read_all"
  ON public.quiz_sessions FOR SELECT USING (true);
