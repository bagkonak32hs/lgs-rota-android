-- ============================================================
-- LGS ROTA — Güvenlik 2/2 GERİ ALMA
-- !! Veritabanını yeniden herkese açar. Yalnızca security_2_lockdown.sql sonrasında
--    site çalışmazsa, sorun çözülene kadar geçici olarak kullanın.
-- Silinen eski admin şifresi geri gelmez; panele kendi hesabınızla girersiniz.
-- ============================================================

BEGIN;

DO $$
DECLARE
  t TEXT; p RECORD;
  v_first TIMESTAMPTZ := (SELECT min(saved_at) FROM public.security_policy_backup);
BEGIN
  IF v_first IS NULL THEN RAISE EXCEPTION 'Kayıtlı eski kural yok'; END IF;
  FOREACH t IN ARRAY ARRAY['quiz_sessions','xp_log','student_stats','topic_mastery','student_achievements','mistake_records',
    'favorite_questions','exam_attempts','exam_results','subjects','units','topics','outcomes','questions','app_users','students',
    'app_settings','exam_definitions','licenses','support_tickets','support_replies'] LOOP
    CONTINUE WHEN to_regclass('public.' || t) IS NULL;
    FOR p IN SELECT policyname FROM pg_policies
      WHERE schemaname = 'public' AND tablename = t AND policyname <> 'platform_admin_all' LOOP
      EXECUTE format('DROP POLICY %I ON public.%I', p.policyname, t);
    END LOOP;
    FOR p IN SELECT * FROM public.security_policy_backup WHERE saved_at = v_first AND tablename = t LOOP
      IF p.cmd = 'RLS_KAPALI' THEN
        EXECUTE format('ALTER TABLE public.%I DISABLE ROW LEVEL SECURITY', t);
      ELSE
        EXECUTE format('CREATE POLICY %I ON public.%I AS %s FOR %s TO %s', p.policyname, t, p.permissive, p.cmd,
            (SELECT string_agg(CASE WHEN r = 'public' THEN 'PUBLIC' ELSE quote_ident(r) END, ', ') FROM unnest(p.roles::text[]) r))
          || coalesce(' USING (' || p.qual || ')', '') || coalesce(' WITH CHECK (' || p.with_check || ')', '');
      END IF;
    END LOOP;
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON public.%I TO anon', t);
  END LOOP;
END $$;

DROP TRIGGER IF EXISTS questions_admin_only ON public.questions;
DROP TRIGGER IF EXISTS settings_legacy_submit ON public.app_settings;

COMMIT;

SELECT 'Eski kurallar geri yüklendi; veritabanı yeniden herkese açık.' AS sonuc;
