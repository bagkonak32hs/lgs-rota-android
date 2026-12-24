-- ============================================================
-- LGS ROTA — Okul modülü 3: davetlerin e-postayla gönderilmesi
-- Ön koşul: school_module.sql. Tekrar çalıştırılabilir.
-- school_module.sql yeniden çalıştırılırsa bu dosya da ardından yeniden çalıştırılmalıdır.
-- ============================================================

BEGIN;

ALTER TABLE public.school_invites
  ADD COLUMN IF NOT EXISTS email TEXT CHECK (length(email) <= 254 AND email ~ '^[^@\s<>,;"]+@[^@\s<>,;"]+\.[^@\s<>,;"]+$'),
  ADD COLUMN IF NOT EXISTS email_count INTEGER NOT NULL DEFAULT 0;

DROP FUNCTION IF EXISTS public.school_create_invite(UUID, TEXT, TEXT);
CREATE OR REPLACE FUNCTION public.school_create_invite(p_school UUID, p_role TEXT, p_display_name TEXT, p_email TEXT DEFAULT NULL)
RETURNS TEXT LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_code TEXT := public.school_new_code('OKL');
BEGIN
  PERFORM public.school_assert_writable(p_school);
  IF p_role IS DISTINCT FROM 'teacher' AND NOT public.school_is_platform_admin() THEN
    RAISE EXCEPTION 'Okul yöneticisini yalnızca platform yöneticisi davet edebilir' USING ERRCODE = '42501';
  END IF;
  INSERT INTO public.school_invites (school_id, role, display_name, code, email)
  VALUES (p_school, p_role, btrim(p_display_name), v_code, nullif(lower(btrim(p_email)), ''));
  RETURN v_code;
END $$;

-- Posta servisi, daveti gönderen kişinin oturumuyla çağırır; alıcı ve içerik buradan gelir.
CREATE OR REPLACE FUNCTION public.school_invite_mail(p_code TEXT)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE i public.school_invites;
BEGIN
  SELECT * INTO i FROM public.school_invites WHERE code = p_code FOR UPDATE;
  IF NOT FOUND OR NOT public.school_can_manage(i.school_id)
     OR (i.role <> 'teacher' AND NOT public.school_is_platform_admin()) THEN
    RAISE EXCEPTION 'Davet bulunamadı veya yetkiniz yok' USING ERRCODE = '42501';
  END IF;
  IF i.expires_at <= now() THEN RAISE EXCEPTION 'Davetin süresi dolmuş, yeni davet oluşturun'; END IF;
  IF i.email IS NULL THEN RAISE EXCEPTION 'Bu davette e-posta adresi yok'; END IF;
  IF i.email_count >= 5 THEN RAISE EXCEPTION 'Bu davet en fazla 5 kez gönderilebilir'; END IF;
  UPDATE public.school_invites SET email_count = email_count + 1 WHERE id = i.id;
  RETURN jsonb_build_object('email', i.email, 'name', i.display_name, 'role', i.role, 'code', i.code,
    'school', (SELECT s.name FROM public.schools s WHERE s.id = i.school_id));
END $$;

REVOKE ALL ON FUNCTION public.school_create_invite(UUID, TEXT, TEXT, TEXT), public.school_invite_mail(TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.school_create_invite(UUID, TEXT, TEXT, TEXT), public.school_invite_mail(TEXT) TO authenticated;

COMMIT;

NOTIFY pgrst, 'reload schema';
SELECT 'Davet e-postası hazır' AS sonuc;
