-- !! ÇALIŞTIRMAYIN: erişim kurallarını eski haline döndürür. Güncel kurallar: security_2_lockdown.sql
-- ═══════════════════════════════════════════════════════════════════════════
-- SINAV KOÇUM — Şema Düzeltme Migration
-- Supabase Dashboard → SQL Editor'a yapıştır ve çalıştır.
-- Güvenli: IF NOT EXISTS / IF EXISTS kullanılıyor, veri silinmiyor.
-- ═══════════════════════════════════════════════════════════════════════════

-- ── 1. quiz_sessions.question_ids: UUID[] → TEXT[] ──────────────────────────
--    Soru ID'leri metin formatında (q-mat-001 vb.), UUID[] kabul etmiyor.
ALTER TABLE public.quiz_sessions
  ALTER COLUMN question_ids TYPE TEXT[] USING question_ids::TEXT[];

-- ── 2. mistake_records: question_id UUID FK kaldır, TEXT yap ────────────────
--    Soru ID'leri metin formatında olduğu için UUID FK constraint çalışmıyor.
ALTER TABLE public.mistake_records
  DROP CONSTRAINT IF EXISTS mistake_records_question_id_fkey;

ALTER TABLE public.mistake_records
  ALTER COLUMN question_id TYPE TEXT USING question_id::TEXT;

-- ── 3. mistake_records: eksik kolonları ekle ────────────────────────────────
--    Uygulama bu kolonları kullanıyor ama şemada yoktu → 400 hatası.
ALTER TABLE public.mistake_records
  ADD COLUMN IF NOT EXISTS type               TEXT         DEFAULT 'concept_confusion',
  ADD COLUMN IF NOT EXISTS last_encountered_at TIMESTAMPTZ DEFAULT NOW(),
  ADD COLUMN IF NOT EXISTS next_review_at     TIMESTAMPTZ DEFAULT NOW(),
  ADD COLUMN IF NOT EXISTS review_count       INTEGER      DEFAULT 0,
  ADD COLUMN IF NOT EXISTS consecutive_correct INTEGER     DEFAULT 0,
  ADD COLUMN IF NOT EXISTS is_solved          BOOLEAN      DEFAULT FALSE;

-- ── 4. quiz_sessions RLS: WITH CHECK ekle (INSERT/UPSERT için şart) ─────────
--    FOR ALL USING(...) WITH CHECK'siz INSERT'i reddeder → upsert başarısız.
DROP POLICY IF EXISTS "quiz_sessions_owner" ON public.quiz_sessions;
CREATE POLICY "quiz_sessions_owner" ON public.quiz_sessions
  FOR ALL
  USING (student_id IN (SELECT id FROM public.students WHERE user_id = auth.uid()))
  WITH CHECK (student_id IN (SELECT id FROM public.students WHERE user_id = auth.uid()));

-- ── 5. Diğer öğrenci tablolarına da WITH CHECK ekle ─────────────────────────
DROP POLICY IF EXISTS "xp_log_owner" ON public.xp_log;
CREATE POLICY "xp_log_owner" ON public.xp_log
  FOR ALL
  USING (student_id IN (SELECT id FROM public.students WHERE user_id = auth.uid()))
  WITH CHECK (student_id IN (SELECT id FROM public.students WHERE user_id = auth.uid()));

DROP POLICY IF EXISTS "student_stats_owner" ON public.student_stats;
CREATE POLICY "student_stats_owner" ON public.student_stats
  FOR ALL
  USING (student_id IN (SELECT id FROM public.students WHERE user_id = auth.uid()))
  WITH CHECK (student_id IN (SELECT id FROM public.students WHERE user_id = auth.uid()));

DROP POLICY IF EXISTS "topic_mastery_owner" ON public.topic_mastery;
CREATE POLICY "topic_mastery_owner" ON public.topic_mastery
  FOR ALL
  USING (student_id IN (SELECT id FROM public.students WHERE user_id = auth.uid()))
  WITH CHECK (student_id IN (SELECT id FROM public.students WHERE user_id = auth.uid()));

DROP POLICY IF EXISTS "student_achievements_owner" ON public.student_achievements;
CREATE POLICY "student_achievements_owner" ON public.student_achievements
  FOR ALL
  USING (student_id IN (SELECT id FROM public.students WHERE user_id = auth.uid()))
  WITH CHECK (student_id IN (SELECT id FROM public.students WHERE user_id = auth.uid()));

DROP POLICY IF EXISTS "mistake_records_owner" ON public.mistake_records;
CREATE POLICY "mistake_records_owner" ON public.mistake_records
  FOR ALL
  USING (student_id IN (SELECT id FROM public.students WHERE user_id = auth.uid()))
  WITH CHECK (student_id IN (SELECT id FROM public.students WHERE user_id = auth.uid()));

DROP POLICY IF EXISTS "favorite_questions_owner" ON public.favorite_questions;
CREATE POLICY "favorite_questions_owner" ON public.favorite_questions
  FOR ALL
  USING (student_id IN (SELECT id FROM public.students WHERE user_id = auth.uid()))
  WITH CHECK (student_id IN (SELECT id FROM public.students WHERE user_id = auth.uid()));

DROP POLICY IF EXISTS "exam_attempts_owner" ON public.exam_attempts;
CREATE POLICY "exam_attempts_owner" ON public.exam_attempts
  FOR ALL
  USING (student_id IN (SELECT id FROM public.students WHERE user_id = auth.uid()))
  WITH CHECK (student_id IN (SELECT id FROM public.students WHERE user_id = auth.uid()));

DROP POLICY IF EXISTS "exam_results_owner" ON public.exam_results;
CREATE POLICY "exam_results_owner" ON public.exam_results
  FOR ALL
  USING (student_id IN (SELECT id FROM public.students WHERE user_id = auth.uid()))
  WITH CHECK (student_id IN (SELECT id FROM public.students WHERE user_id = auth.uid()));

DROP POLICY IF EXISTS "licenses_owner" ON public.licenses;
CREATE POLICY "licenses_owner" ON public.licenses
  FOR ALL
  USING (student_id IN (SELECT id FROM public.students WHERE user_id = auth.uid()))
  WITH CHECK (student_id IN (SELECT id FROM public.students WHERE user_id = auth.uid()));

-- ── 6. students RLS: WITH CHECK ekle ────────────────────────────────────────
DROP POLICY IF EXISTS "students_owner" ON public.students;
CREATE POLICY "students_owner" ON public.students
  FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- ═══════════════════════════════════════════════════════════════════════════
-- Tamamlandı. Artık quiz sonuçları kaydedilir ve her cihazdan görülebilir.
-- ═══════════════════════════════════════════════════════════════════════════
