-- ============================================================
-- LGS ROTA — Güvenlik 2/2: KAPATMA
-- !! Yalnızca security_1_prepare.sql çalıştıktan, yeni site yayınlandıktan ve
--    /admin sayfasına kendi hesabınızla girebildiğinizi gördükten SONRA çalıştırın.
-- Herkese açık erişimi kaldırır. Eski kurallar security_policy_backup tablosunda saklanır.
-- Sorun çıkarsa geri alma: security_2_rollback.sql. Tekrar çalıştırılabilir.
-- ============================================================

BEGIN;

DO $$ BEGIN
  IF to_regprocedure('public.redeem_license_code(text,uuid)') IS NULL OR NOT EXISTS (SELECT 1 FROM public.platform_admins) THEN
    RAISE EXCEPTION 'Önce security_1_prepare.sql dosyasını çalıştırın';
  END IF;
END $$;

-- Eski sitenin hazırlıktan sonra etkinleştirdiği lisanslar
SELECT public.license_import_legacy();

CREATE TABLE IF NOT EXISTS public.security_policy_backup (
  saved_at TIMESTAMPTZ NOT NULL DEFAULT now(), tablename TEXT, policyname TEXT, permissive TEXT, roles TEXT, cmd TEXT, qual TEXT, with_check TEXT);
ALTER TABLE public.security_policy_backup ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.security_policy_backup FROM PUBLIC, anon, authenticated;

-- ── Eski kuralları kaldır, tablo bazında yenilerini kur ─────
DO $$
DECLARE
  t TEXT; p RECORD;
  v_own TEXT[] := ARRAY['quiz_sessions','xp_log','student_stats','topic_mastery','student_achievements',
    'mistake_records','favorite_questions','exam_attempts','exam_results'];
  v_public TEXT[] := ARRAY['subjects','units','topics','outcomes','questions'];
BEGIN
  FOREACH t IN ARRAY v_own || v_public || ARRAY['app_users','students','app_settings','exam_definitions','licenses',
      'support_tickets','support_replies'] LOOP
    CONTINUE WHEN to_regclass('public.' || t) IS NULL;
    INSERT INTO public.security_policy_backup (tablename, policyname, permissive, roles, cmd, qual, with_check)
      SELECT x.tablename, x.policyname, x.permissive, x.roles::text, x.cmd, x.qual, x.with_check
      FROM pg_policies x WHERE x.schemaname = 'public' AND x.tablename = t AND x.policyname <> 'platform_admin_all';
    INSERT INTO public.security_policy_backup (tablename, cmd)
      SELECT t, 'RLS_KAPALI' FROM pg_class WHERE oid = to_regclass('public.' || t) AND NOT relrowsecurity;
    FOR p IN SELECT policyname FROM pg_policies
      WHERE schemaname = 'public' AND tablename = t AND policyname <> 'platform_admin_all' LOOP
      EXECUTE format('DROP POLICY %I ON public.%I', p.policyname, t);
    END LOOP;
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);

    IF t = ANY (v_own) THEN
      EXECUTE format('CREATE POLICY own_rows ON public.%I FOR ALL TO authenticated
        USING (student_id IN (SELECT s.id FROM public.students s WHERE s.user_id = (SELECT auth.uid())))
        WITH CHECK (student_id IN (SELECT s.id FROM public.students s WHERE s.user_id = (SELECT auth.uid())))', t);
    ELSIF t = ANY (v_public) THEN
      EXECUTE format('CREATE POLICY read_all ON public.%I FOR SELECT USING (true)', t);
      EXECUTE format('REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.%I FROM anon', t);
      CONTINUE;
    END IF;
    -- app_settings ve exam_definitions'ın herkese açık satırları var; diğerleri girişsiz hiç okunamaz
    IF t IN ('app_settings', 'exam_definitions') THEN
      EXECUTE format('REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.%I FROM anon', t);
    ELSE
      EXECUTE format('REVOKE ALL ON public.%I FROM anon', t);
    END IF;
  END LOOP;
END $$;

CREATE POLICY own_rows ON public.students FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));

CREATE POLICY own_row ON public.app_users FOR ALL TO authenticated
  USING (id = (SELECT auth.uid())) WITH CHECK (id = (SELECT auth.uid()));

DO $$ BEGIN
  IF to_regclass('public.licenses') IS NOT NULL THEN
    CREATE POLICY own_read ON public.licenses FOR SELECT TO authenticated
      USING (student_id IN (SELECT s.id FROM public.students s WHERE s.user_id = (SELECT auth.uid())));
  END IF;
END $$;

-- ── app_settings ────────────────────────────────────────────
-- Yalnızca bu anahtarlar herkese açık; listede olmayan her şey yöneticiye özeldir.
CREATE POLICY public_keys ON public.app_settings FOR SELECT USING (key IN (
  'onboardingCompleted', 'defaultGrade', 'dailyGoalMinutes', 'goal', 'theme', 'siteTitle', 'supportEmail', 'maintenanceMode',
  'announcementBanner', 'rehearsalEnabled', 'admin_broadcasts', 'bank_account_info', 'quarantine_overrides'));
CREATE POLICY own_keys ON public.app_settings FOR ALL TO authenticated
  USING (key IN (SELECT k || s.id FROM public.students s, unnest(ARRAY['study_plan_', 'lucky_question_date_']) k WHERE s.user_id = (SELECT auth.uid())))
  WITH CHECK (key IN (SELECT k || s.id FROM public.students s, unnest(ARRAY['study_plan_', 'lucky_question_date_']) k WHERE s.user_id = (SELECT auth.uid())));

-- Ortak admin şifresi artık kullanılmıyor
DELETE FROM public.app_settings WHERE key IN ('adminPasswordHash', 'adminUsers');

-- ── exam_definitions ────────────────────────────────────────
CREATE POLICY read_exams ON public.exam_definitions FOR SELECT USING (type NOT LIKE 'student\_room%');
CREATE POLICY read_rooms ON public.exam_definitions FOR SELECT TO authenticated USING (true);
CREATE POLICY create_room ON public.exam_definitions FOR INSERT TO authenticated WITH CHECK (
  type = 'student_room' AND metadata->>'creatorId' IN (SELECT s.id::text FROM public.students s WHERE s.user_id = (SELECT auth.uid())));
-- Oda sonucu: kimliği, kişinin kendi sınav girişinin kimliğidir
CREATE POLICY publish_result ON public.exam_definitions FOR INSERT TO authenticated WITH CHECK (
  type = 'student_room_result' AND EXISTS (SELECT 1 FROM public.exam_attempts a JOIN public.students s ON s.id = a.student_id
    WHERE a.id = exam_definitions.id AND s.user_id = (SELECT auth.uid())
      AND s.id::text = exam_definitions.metadata->>'studentId' AND a.exam_definition_id::text = exam_definitions.title));
CREATE POLICY republish_result ON public.exam_definitions FOR UPDATE TO authenticated
  USING (type = 'student_room_result' AND id IN (SELECT a.id FROM public.exam_attempts a JOIN public.students s ON s.id = a.student_id WHERE s.user_id = (SELECT auth.uid())))
  WITH CHECK (type = 'student_room_result' AND EXISTS (SELECT 1 FROM public.exam_attempts a JOIN public.students s ON s.id = a.student_id
    WHERE a.id = exam_definitions.id AND s.user_id = (SELECT auth.uid())
      AND s.id::text = exam_definitions.metadata->>'studentId' AND a.exam_definition_id::text = exam_definitions.title));

-- ── questions ───────────────────────────────────────────────
-- Eski uygulama sürümleri her açılışta soru bankasını yeniden yazıyor. Reddetmek o sürümlerde girişi
-- bozar; bu yüzden yönetici olmayanın yazması hatasız yok sayılır.
CREATE OR REPLACE FUNCTION public.questions_admin_only()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  IF current_user = 'anon' OR (current_user = 'authenticated' AND NOT public.school_is_platform_admin()) THEN RETURN NULL; END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS questions_admin_only ON public.questions;
CREATE TRIGGER questions_admin_only BEFORE INSERT OR UPDATE ON public.questions
  FOR EACH ROW EXECUTE FUNCTION public.questions_admin_only();

-- Eski Android sürümü dekontu ve soru bildirimini listeye kendisi yazıyor. Tekil kaydı güvenli yoldan alır;
-- yönetici olmayanın diğer yazmaları kurallara takılır.
CREATE OR REPLACE FUNCTION public.settings_legacy_submit()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  IF current_user = 'authenticated' AND NEW.key IN ('payment_receipts', 'question_reports')
     AND jsonb_typeof(NEW.value) = 'array' AND NOT public.school_is_platform_admin() THEN
    IF NEW.key = 'payment_receipts' THEN PERFORM public.submit_payment_receipt(NEW.value->0);
    ELSE PERFORM public.submit_question_report(NEW.value->0); END IF;
    RETURN NULL;
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS settings_legacy_submit ON public.app_settings;
CREATE TRIGGER settings_legacy_submit BEFORE INSERT ON public.app_settings
  FOR EACH ROW EXECUTE FUNCTION public.settings_legacy_submit();

COMMIT;

-- Kontrol: aşağıdaki listede "SORUN" yazan satır kalmamalı.
SELECT c.relname AS tablo,
  CASE WHEN c.relkind IN ('v', 'm') THEN 'SORUN: görünüm (view) girişsiz okunabiliyor'
       WHEN NOT c.relrowsecurity THEN 'SORUN: satır güvenliği kapalı'
       ELSE 'herkese açık okuma' END AS durum
FROM pg_class c
WHERE c.relnamespace = 'public'::regnamespace AND c.relkind IN ('r', 'p', 'v', 'm') AND has_table_privilege('anon', c.oid, 'SELECT')
  AND (c.relkind IN ('v', 'm') OR NOT c.relrowsecurity OR EXISTS (
    SELECT 1 FROM pg_policies p WHERE p.schemaname = 'public' AND p.tablename = c.relname
      AND p.cmd IN ('SELECT', 'ALL') AND p.roles && ARRAY['public', 'anon']::name[]))
ORDER BY 2 DESC, 1;
