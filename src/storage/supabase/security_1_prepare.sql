-- ============================================================
-- LGS ROTA — Güvenlik 1/2: HAZIRLIK
-- Yalnızca ekler; mevcut site çalışmaya devam eder. Tekrar çalıştırılabilir.
-- Ön koşul: school_module.sql (platform_admins tablosu)
-- Sıra: bu dosya → siteyi yayınla → admin panelini dene → security_2_lockdown.sql
-- ============================================================

BEGIN;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.platform_admins) THEN
    RAISE EXCEPTION 'Hiç platform yöneticisi yok. Önce kendi hesabınızı platform_admins tablosuna ekleyin.';
  END IF;
END $$;

-- ── Platform yöneticisi her şeyi yönetebilir ────────────────
DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['app_users','students','app_settings','subjects','units','topics','outcomes','questions',
    'quiz_sessions','xp_log','student_stats','topic_mastery','student_achievements','mistake_records','favorite_questions',
    'exam_definitions','exam_attempts','exam_results','licenses','support_tickets','support_replies'] LOOP
    IF to_regclass('public.' || t) IS NOT NULL THEN
      EXECUTE format('DROP POLICY IF EXISTS platform_admin_all ON public.%I', t);
      EXECUTE format('CREATE POLICY platform_admin_all ON public.%I FOR ALL TO authenticated
        USING ((SELECT public.school_is_platform_admin())) WITH CHECK ((SELECT public.school_is_platform_admin()))', t);
    END IF;
  END LOOP;
END $$;

-- ── Yönetici hesapları ──────────────────────────────────────
CREATE OR REPLACE FUNCTION public.admin_assert()
RETURNS VOID LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF NOT public.school_is_platform_admin() THEN
    RAISE EXCEPTION 'Bu işlem için platform yöneticisi olmalısınız' USING ERRCODE = '42501';
  END IF;
END $$;

CREATE OR REPLACE FUNCTION public.admin_list()
RETURNS TABLE (user_id UUID, email TEXT, is_me BOOLEAN)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT a.user_id, u.email::text, a.user_id = auth.uid()
  FROM public.platform_admins a JOIN auth.users u ON u.id = a.user_id
  WHERE public.school_is_platform_admin() ORDER BY u.email;
$$;

CREATE OR REPLACE FUNCTION public.admin_add(p_email TEXT)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_user UUID;
BEGIN
  PERFORM public.admin_assert();
  SELECT id INTO v_user FROM auth.users
  WHERE lower(email) = lower(btrim(p_email)) AND email_confirmed_at IS NOT NULL;
  IF v_user IS NULL THEN RAISE EXCEPTION 'Bu e-postayla onaylanmış bir hesap yok. Kişi önce uygulamaya kayıt olmalı.'; END IF;
  INSERT INTO public.platform_admins (user_id) VALUES (v_user) ON CONFLICT DO NOTHING;
END $$;

CREATE OR REPLACE FUNCTION public.admin_remove(p_user UUID)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  PERFORM public.admin_assert();
  -- Kendini çıkaramamak, panelin yöneticisiz kalmasını da engeller.
  IF p_user = auth.uid() THEN RAISE EXCEPTION 'Kendi yetkinizi kaldıramazsınız'; END IF;
  DELETE FROM public.platform_admins WHERE user_id = p_user;
END $$;

-- ── Yardımcılar ─────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.owns_student(p_student UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT EXISTS (SELECT 1 FROM public.students WHERE id = p_student AND user_id = auth.uid());
$$;

-- app_settings içindeki bir listenin başına kayıt ekler; listeyi çağırana göstermez.
CREATE OR REPLACE FUNCTION public.setting_prepend(p_key TEXT, p_entry JSONB, p_max INTEGER)
RETURNS VOID LANGUAGE sql SECURITY DEFINER SET search_path = '' AS $$
  INSERT INTO public.app_settings AS s (key, value, updated_at) VALUES (p_key, jsonb_build_array(p_entry), now())
  ON CONFLICT (key) DO UPDATE SET updated_at = now(), value = (
    SELECT jsonb_agg(x ORDER BY ord)
    FROM jsonb_array_elements(jsonb_build_array(p_entry)
      || CASE WHEN jsonb_typeof(s.value) = 'array' THEN s.value ELSE '[]'::jsonb END) WITH ORDINALITY e(x, ord)
    WHERE ord <= p_max);
$$;

-- Bir kullanıcının son 24 saatte listeye eklediği kayıt sayısı
CREATE OR REPLACE FUNCTION public.setting_recent_count(p_key TEXT)
RETURNS BIGINT LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT count(*) FROM public.app_settings s,
    jsonb_array_elements(CASE WHEN jsonb_typeof(s.value) = 'array' THEN s.value ELSE '[]'::jsonb END) e
  WHERE s.key = p_key AND e->>'submittedBy' = auth.uid()::text
    AND (e->>'submittedAt')::timestamptz > now() - interval '24 hours';
$$;

-- ── Lisans ──────────────────────────────────────────────────
-- Eskiden yalnızca öğrenci ayarına yazılmış kod lisanslarını yönetici kaydına taşır.
CREATE OR REPLACE FUNCTION public.license_import_legacy()
RETURNS VOID LANGUAGE sql SECURITY DEFINER SET search_path = '' AS $$
  INSERT INTO public.app_settings AS s (key, value, updated_at)
  SELECT 'direct_student_licenses', coalesce(jsonb_object_agg(st.id, st.settings->'license'), '{}'), now()
  FROM public.students st
  WHERE st.settings->'license'->>'raw' LIKE 'LGS-%' AND jsonb_typeof(st.settings->'license'->'expiresAt') = 'number'
  -- mevcut kayıt üstündür: yöneticinin kaldırdığı (null) lisans geri gelmez
  ON CONFLICT (key) DO UPDATE SET updated_at = now(),
    value = EXCLUDED.value || CASE WHEN jsonb_typeof(s.value) = 'object' THEN s.value ELSE '{}'::jsonb END;
$$;
SELECT public.license_import_legacy();

CREATE OR REPLACE FUNCTION public.my_license(p_student UUID)
RETURNS JSONB LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT jsonb_build_object('found', coalesce(s.value ? p_student::text, false), 'license', s.value->p_student::text)
  FROM (SELECT 1) one LEFT JOIN public.app_settings s ON s.key = 'direct_student_licenses'
  WHERE public.owns_student(p_student) OR public.school_is_platform_admin();
$$;

CREATE OR REPLACE FUNCTION public.redeem_license_code(p_code TEXT, p_student UUID)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_code TEXT := upper(btrim(p_code));
  v_key TEXT; v_list JSONB; v_entry JSONB; v_old JSONB; v_license JSONB;
  v_now BIGINT := (extract(epoch FROM now()) * 1000)::bigint;
  v_expires BIGINT;
BEGIN
  IF NOT public.owns_student(p_student) THEN
    RAISE EXCEPTION 'Bu öğrenci profili size ait değil' USING ERRCODE = '42501';
  END IF;
  FOREACH v_key IN ARRAY ARRAY['issued_licenses', 'bulk_license_codes'] LOOP
    SELECT value INTO v_list FROM public.app_settings WHERE key = v_key FOR UPDATE;
    IF jsonb_typeof(v_list) = 'array' THEN
      SELECT e INTO v_entry FROM jsonb_array_elements(v_list) e WHERE e->>'code' = v_code LIMIT 1;
    END IF;
    EXIT WHEN v_entry IS NOT NULL;
  END LOOP;
  IF v_entry IS NULL OR v_entry->>'grantType' = 'direct' THEN RAISE EXCEPTION 'Geçersiz lisans anahtarı'; END IF;
  IF v_entry->>'redeemedByStudentId' IS NOT NULL THEN
    RAISE EXCEPTION '%', CASE WHEN v_entry->>'redeemedByStudentId' = p_student::text
      THEN 'Bu anahtarı daha önce kullandınız' ELSE 'Bu lisans anahtarı başka bir öğrenci tarafından kullanılmış' END;
  END IF;

  v_expires := v_now + (v_entry->>'days')::bigint * 86400000;
  SELECT value->p_student::text INTO v_old FROM public.app_settings WHERE key = 'direct_student_licenses' FOR UPDATE;
  IF coalesce((v_old->>'expiresAt')::numeric, 0) > v_expires THEN
    RAISE EXCEPTION 'Hesabınızda daha uzun süreli bir lisans var; anahtar kullanılmadı';
  END IF;

  v_license := jsonb_strip_nulls(jsonb_build_object('id', v_code, 'raw', v_code, 'expiresAt', v_expires, 'activatedAt', v_now,
    'activationId', v_code, 'edition', v_entry->>'edition',
    'customerName', coalesce(v_entry->>'customerName', v_entry->>'institution'), 'customerEmail', v_entry->>'customerEmail'));

  UPDATE public.app_settings SET updated_at = now(), value = (
    SELECT jsonb_agg(CASE WHEN e->>'code' = v_code
      THEN e || jsonb_build_object('redeemedByStudentId', p_student, 'redeemedAt', now()) ELSE e END ORDER BY ord)
    FROM jsonb_array_elements(v_list) WITH ORDINALITY x(e, ord))
  WHERE key = v_key;
  INSERT INTO public.app_settings AS s (key, value, updated_at)
  VALUES ('direct_student_licenses', jsonb_build_object(p_student, v_license), now())
  ON CONFLICT (key) DO UPDATE SET value = s.value || EXCLUDED.value, updated_at = now();
  -- eski Android sürümü lisansı buradan okur
  UPDATE public.students SET settings = coalesce(settings, '{}') || jsonb_build_object('license', v_license) WHERE id = p_student;
  RETURN v_license;
END $$;

-- ── Öğrencinin yöneticiye gönderdikleri ─────────────────────
CREATE OR REPLACE FUNCTION public.submit_payment_receipt(p_receipt JSONB)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Önce giriş yapın' USING ERRCODE = '42501'; END IF;
  IF p_receipt->>'studentId' IS NOT NULL AND NOT public.owns_student((p_receipt->>'studentId')::uuid) THEN
    RAISE EXCEPTION 'Bu öğrenci profili size ait değil' USING ERRCODE = '42501';
  END IF;
  IF p_receipt->>'plan' NOT IN ('pro', 'premium') OR p_receipt->>'billingCycle' NOT IN ('monthly', 'yearly')
     OR p_receipt->>'plan' IS NULL OR p_receipt->>'billingCycle' IS NULL THEN RAISE EXCEPTION 'Geçersiz paket'; END IF;
  IF length(coalesce(p_receipt->>'receiptImageDataUrl', '')) > 1500000 THEN RAISE EXCEPTION 'Dekont görseli çok büyük'; END IF;
  IF p_receipt->>'receiptImageDataUrl' IS NOT NULL AND p_receipt->>'receiptImageDataUrl' NOT LIKE 'data:image/%' THEN
    RAISE EXCEPTION 'Geçersiz dekont görseli';
  END IF;
  IF public.setting_recent_count('payment_receipts') >= 5 THEN
    RAISE EXCEPTION 'Bugün çok fazla dekont gönderdiniz. Lütfen yarın tekrar deneyin.';
  END IF;
  PERFORM public.setting_prepend('payment_receipts', jsonb_strip_nulls(jsonb_build_object(
    'id', gen_random_uuid(), 'status', 'pending', 'createdAt', now(), 'submittedAt', now(), 'submittedBy', auth.uid(),
    'studentId', p_receipt->>'studentId', 'studentName', left(p_receipt->>'studentName', 120),
    'senderName', left(p_receipt->>'senderName', 120), 'senderEmail', left(p_receipt->>'senderEmail', 200),
    'phone', left(p_receipt->>'phone', 40), 'plan', p_receipt->>'plan', 'billingCycle', p_receipt->>'billingCycle',
    'amountText', left(p_receipt->>'amountText', 60), 'receiptNote', left(p_receipt->>'receiptNote', 1000),
    'receiptImageDataUrl', p_receipt->>'receiptImageDataUrl')), 150);
END $$;

CREATE OR REPLACE FUNCTION public.submit_question_report(p_report JSONB)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Önce giriş yapın' USING ERRCODE = '42501'; END IF;
  IF coalesce(p_report->>'reason', '') NOT IN ('broken_text', 'missing_image', 'wrong_answer', 'wrong_topic', 'other') THEN
    RAISE EXCEPTION 'Geçersiz bildirim';
  END IF;
  IF public.setting_recent_count('question_reports') >= 50 THEN RAISE EXCEPTION 'Günlük bildirim sınırına ulaştınız'; END IF;
  PERFORM public.setting_prepend('question_reports', jsonb_strip_nulls(jsonb_build_object(
    'id', (p_report->>'id')::uuid, 'status', 'open', 'createdAt', (extract(epoch FROM now()) * 1000)::bigint,
    'submittedAt', now(), 'submittedBy', auth.uid(),
    'questionId', left(p_report->>'questionId', 100), 'subjectCode', left(p_report->>'subjectCode', 40),
    'topicId', left(p_report->>'topicId', 100), 'reason', p_report->>'reason',
    'note', left(p_report->>'note', 1000), 'reportedBy', left(p_report->>'reportedBy', 120))), 1000);
END $$;

CREATE OR REPLACE FUNCTION public.track_analytics_event(p_name TEXT, p_props JSONB)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF auth.uid() IS NULL OR length(p_name) > 40 OR length(coalesce(p_props::text, '')) > 1000 THEN RETURN; END IF;
  PERFORM public.setting_prepend('analytics_events', jsonb_strip_nulls(jsonb_build_object(
    'name', p_name, 'timestamp', (extract(epoch FROM now()) * 1000)::bigint, 'props', p_props)), 500);
END $$;

-- ── Sınav tanımları ve sıralama ─────────────────────────────
INSERT INTO public.exam_definitions (id, type, title, description, subjects, question_count, time_limit_seconds, metadata, is_active)
VALUES ('c0000000-0000-4000-8000-000000002026', 'lgs_full', 'LGS Deneme Sınavı',
  'Resmi LGS formatında tam deneme sınavı (2 oturum · 155 dk)',
  '["turkce","tarih","din","ingilizce","matematik","fen"]', 90, 9300, '{"official": false}', true)
ON CONFLICT (id) DO NOTHING;

CREATE OR REPLACE FUNCTION public.ensure_rehearsal_exam(p_week DATE)
RETURNS UUID LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_id UUID := ('b0000000-0000-4000-8000-0000' || to_char(p_week, 'YYYYMMDD'))::uuid;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Önce giriş yapın' USING ERRCODE = '42501'; END IF;
  IF extract(isodow FROM p_week) <> 7 OR abs(p_week - (now() AT TIME ZONE 'Europe/Istanbul')::date) > 7 THEN
    RAISE EXCEPTION 'Geçersiz prova haftası';
  END IF;
  INSERT INTO public.exam_definitions (id, type, title, description, subjects, question_count, time_limit_seconds, metadata, is_active)
  VALUES (v_id, 'lgs_full', 'LGS Pazar 09:30 Canlı Prova (' || p_week || ')', NULL,
    '["turkce","tarih","din","ingilizce","matematik","fen"]', 90, 9300,
    jsonb_build_object('official', false, 'isRehearsal', true, 'rehearsalWeek', p_week), true)
  ON CONFLICT (id) DO NOTHING;
  RETURN v_id;
END $$;

-- Prova ve öğrenci odasında kimlik içermeyen sonuçlar; yalnızca o sınavı bitirmiş olana.
CREATE OR REPLACE FUNCTION public.exam_ranking(p_exam UUID)
RETURNS TABLE (net_score NUMERIC, subject_results JSONB)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT f.net_score::numeric, f.subject_results::jsonb FROM (
    SELECT DISTINCT ON (r.student_id) r.net_score, r.subject_results FROM public.exam_results r
    WHERE r.exam_definition_id = p_exam ORDER BY r.student_id, r.created_at) f
  WHERE EXISTS (SELECT 1 FROM public.exam_definitions d WHERE d.id = p_exam
      AND (d.type = 'student_room' OR d.metadata->>'isRehearsal' = 'true'))
    AND EXISTS (SELECT 1 FROM public.exam_results m JOIN public.students s ON s.id = m.student_id
      WHERE m.exam_definition_id = p_exam AND s.user_id = auth.uid());
$$;

-- ── Fonksiyon izinleri ──────────────────────────────────────
DO $$
DECLARE f RECORD;
BEGIN
  FOR f IN SELECT p.oid::regprocedure AS sig, p.proname FROM pg_proc p
    WHERE p.pronamespace = 'public'::regnamespace AND p.proname IN ('admin_assert','admin_list','admin_add','admin_remove',
      'owns_student','setting_prepend','setting_recent_count','license_import_legacy','my_license','redeem_license_code',
      'submit_payment_receipt','submit_question_report','track_analytics_event','ensure_rehearsal_exam','exam_ranking')
  LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon, authenticated', f.sig);
    IF f.proname NOT IN ('admin_assert','setting_prepend','setting_recent_count','license_import_legacy') THEN
      EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO authenticated', f.sig);
    END IF;
  END LOOP;
END $$;

COMMIT;

SELECT 'Hazırlık tamam. Yönetici hesabı sayısı: ' || count(*) AS sonuc FROM public.platform_admins;
