-- ============================================================
-- LGS ROTA — Okul Modülü (yalnızca yeni nesneler ekler)
-- Ön koşul: supabase_schema.sql. Tekrar çalıştırılabilir.
--
-- Roller:
--   platform yöneticisi : okul açar, kota/süre belirler, okul yöneticisi davet eder
--   manager (okul)      : öğretmen davet eder/atar, sınıf açar, kota kadar öğrenci kaydeder
--   teacher             : yalnızca atandığı sınıfları görür
--   öğrenci             : kendi hesabıyla, okulun verdiği kodla kayda bağlanır
--
-- Tüm yazmalar aşağıdaki fonksiyonlardan geçer; tablolara doğrudan yazılamaz.
-- ============================================================

BEGIN;

-- ── Tablolar ────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.platform_admins (
  user_id    UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.schools (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name          TEXT NOT NULL CHECK (length(btrim(name)) BETWEEN 2 AND 150),
  contact_name  TEXT,
  contact_email TEXT,
  contact_phone TEXT,
  edition       TEXT NOT NULL DEFAULT 'pro' CHECK (edition IN ('pro', 'premium')),
  student_quota INTEGER NOT NULL CHECK (student_quota BETWEEN 0 AND 100000),
  expires_at    TIMESTAMPTZ NOT NULL,
  is_active     BOOLEAN NOT NULL DEFAULT true,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.school_members (
  school_id    UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  user_id      UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role         TEXT NOT NULL CHECK (role IN ('manager', 'teacher')),
  display_name TEXT NOT NULL,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (school_id, user_id)
);
CREATE INDEX IF NOT EXISTS idx_school_members_user ON public.school_members(user_id);

-- Kullanılan davet silinir; tabloda yalnızca bekleyenler durur.
CREATE TABLE IF NOT EXISTS public.school_invites (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id    UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  role         TEXT NOT NULL CHECK (role IN ('manager', 'teacher')),
  display_name TEXT NOT NULL CHECK (length(btrim(display_name)) BETWEEN 2 AND 100),
  code         TEXT NOT NULL UNIQUE,
  expires_at   TIMESTAMPTZ NOT NULL DEFAULT now() + interval '7 days',
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.school_classes (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id  UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  name       TEXT NOT NULL CHECK (length(btrim(name)) BETWEEN 1 AND 50),
  grade      INTEGER NOT NULL CHECK (grade IN (7, 8)),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (school_id, name),
  UNIQUE (id, school_id)
);

-- Bileşik anahtarlar, başka okulun öğretmenini/sınıfını bağlamayı engeller.
CREATE TABLE IF NOT EXISTS public.school_class_teachers (
  class_id  UUID NOT NULL,
  school_id UUID NOT NULL,
  user_id   UUID NOT NULL,
  PRIMARY KEY (class_id, user_id),
  FOREIGN KEY (class_id, school_id) REFERENCES public.school_classes(id, school_id) ON DELETE CASCADE,
  FOREIGN KEY (school_id, user_id)  REFERENCES public.school_members(school_id, user_id) ON DELETE CASCADE
);

-- Her satır kotadan bir yer kullanır. student_id boşsa kod henüz kullanılmamıştır.
CREATE TABLE IF NOT EXISTS public.school_students (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id           UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  class_id            UUID NOT NULL,
  full_name           TEXT NOT NULL CHECK (length(btrim(full_name)) BETWEEN 2 AND 100),
  join_code           TEXT UNIQUE,
  code_expires_at     TIMESTAMPTZ,
  student_id          UUID UNIQUE REFERENCES public.students(id) ON DELETE CASCADE,
  guardian_consent_at TIMESTAMPTZ,
  joined_at           TIMESTAMPTZ,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  FOREIGN KEY (class_id, school_id) REFERENCES public.school_classes(id, school_id),
  CHECK (student_id IS NULL OR guardian_consent_at IS NOT NULL)
);
CREATE INDEX IF NOT EXISTS idx_school_students_school ON public.school_students(school_id);
CREATE INDEX IF NOT EXISTS idx_school_students_class  ON public.school_students(class_id);

-- ── Yetki yardımcıları ──────────────────────────────────────

CREATE OR REPLACE FUNCTION public.school_is_platform_admin()
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT EXISTS (SELECT 1 FROM public.platform_admins WHERE user_id = auth.uid());
$$;

CREATE OR REPLACE FUNCTION public.school_can_manage(p_school UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT public.school_is_platform_admin() OR EXISTS (
    SELECT 1 FROM public.school_members
    WHERE school_id = p_school AND user_id = auth.uid() AND role = 'manager');
$$;

CREATE OR REPLACE FUNCTION public.school_is_member(p_school UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT public.school_is_platform_admin() OR EXISTS (
    SELECT 1 FROM public.school_members
    WHERE school_id = p_school AND user_id = auth.uid());
$$;

CREATE OR REPLACE FUNCTION public.school_can_view_class(p_class UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.school_classes c
    WHERE c.id = p_class AND (
      public.school_can_manage(c.school_id) OR EXISTS (
        SELECT 1 FROM public.school_class_teachers t
        WHERE t.class_id = c.id AND t.user_id = auth.uid())));
$$;

-- Yönetim yetkisini ve lisansı doğrular, okul satırını kilitler (kota yarışını önler).
CREATE OR REPLACE FUNCTION public.school_assert_writable(p_school UUID)
RETURNS public.schools LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE s public.schools;
BEGIN
  IF p_school IS NULL OR NOT public.school_can_manage(p_school) THEN
    RAISE EXCEPTION 'Bu işlem için yetkiniz yok' USING ERRCODE = '42501';
  END IF;
  SELECT * INTO s FROM public.schools WHERE id = p_school FOR UPDATE;
  IF NOT FOUND OR NOT s.is_active OR s.expires_at <= now() THEN
    RAISE EXCEPTION 'Okul lisansı aktif değil; panel salt okunur';
  END IF;
  RETURN s;
END $$;

CREATE OR REPLACE FUNCTION public.school_new_code(p_prefix TEXT)
RETURNS TEXT LANGUAGE sql VOLATILE SET search_path = '' AS $$
  SELECT p_prefix || '-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12));
$$;

-- ── Platform yöneticisi (admin paneli) ──────────────────────

CREATE OR REPLACE FUNCTION public.school_admin_save(
  p_id UUID, p_name TEXT, p_quota INTEGER, p_expires_at TIMESTAMPTZ,
  p_edition TEXT DEFAULT 'pro', p_is_active BOOLEAN DEFAULT true,
  p_contact_name TEXT DEFAULT NULL, p_contact_email TEXT DEFAULT NULL,
  p_contact_phone TEXT DEFAULT NULL)
RETURNS UUID LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_id UUID; v_used INTEGER;
BEGIN
  IF NOT public.school_is_platform_admin() THEN
    RAISE EXCEPTION 'Bu işlem için yetkiniz yok' USING ERRCODE = '42501';
  END IF;
  IF p_id IS NULL THEN
    INSERT INTO public.schools (name, student_quota, expires_at, edition, is_active,
                                contact_name, contact_email, contact_phone)
    VALUES (btrim(p_name), p_quota, p_expires_at, p_edition, p_is_active,
            p_contact_name, p_contact_email, p_contact_phone)
    RETURNING id INTO v_id;
    RETURN v_id;
  END IF;

  PERFORM 1 FROM public.schools WHERE id = p_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Okul bulunamadı'; END IF;
  SELECT count(*) INTO v_used FROM public.school_students WHERE school_id = p_id;
  IF p_quota < v_used THEN
    RAISE EXCEPTION 'Kota, kayıtlı öğrenci sayısının (%) altına inemez', v_used;
  END IF;
  UPDATE public.schools SET
    name = btrim(p_name), student_quota = p_quota, expires_at = p_expires_at,
    edition = p_edition, is_active = p_is_active, contact_name = p_contact_name,
    contact_email = p_contact_email, contact_phone = p_contact_phone
  WHERE id = p_id;
  RETURN p_id;
END $$;

-- Çağıranın görebildiği okullar ve kota kullanımı
CREATE OR REPLACE FUNCTION public.school_overview()
RETURNS TABLE (id UUID, name TEXT, my_role TEXT, edition TEXT, student_quota INTEGER,
               students_used BIGINT, students_joined BIGINT, expires_at TIMESTAMPTZ, is_writable BOOLEAN)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT s.id, s.name,
    CASE WHEN public.school_is_platform_admin() THEN 'platform_admin' ELSE
      (SELECT m.role FROM public.school_members m WHERE m.school_id = s.id AND m.user_id = auth.uid()) END,
    s.edition, s.student_quota,
    (SELECT count(*) FROM public.school_students x WHERE x.school_id = s.id),
    (SELECT count(x.student_id) FROM public.school_students x WHERE x.school_id = s.id),
    s.expires_at, s.is_active AND s.expires_at > now()
  FROM public.schools s
  WHERE public.school_is_member(s.id)
  ORDER BY s.name;
$$;

-- ── Davet ve üyelik ─────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.school_create_invite(p_school UUID, p_role TEXT, p_display_name TEXT)
RETURNS TEXT LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_code TEXT := public.school_new_code('OKL');
BEGIN
  PERFORM public.school_assert_writable(p_school);
  IF p_role IS DISTINCT FROM 'teacher' AND NOT public.school_is_platform_admin() THEN
    RAISE EXCEPTION 'Okul yöneticisini yalnızca platform yöneticisi davet edebilir' USING ERRCODE = '42501';
  END IF;
  INSERT INTO public.school_invites (school_id, role, display_name, code)
  VALUES (p_school, p_role, btrim(p_display_name), v_code);
  RETURN v_code;
END $$;

CREATE OR REPLACE FUNCTION public.school_accept_invite(p_code TEXT)
RETURNS UUID LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE i public.school_invites;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Önce giriş yapmalısınız' USING ERRCODE = '42501';
  END IF;
  DELETE FROM public.school_invites
  WHERE code = upper(btrim(p_code)) AND expires_at > now()
  RETURNING * INTO i;
  IF NOT FOUND THEN RAISE EXCEPTION 'Davet kodu geçersiz veya süresi dolmuş'; END IF;
  IF EXISTS (SELECT 1 FROM public.school_members WHERE school_id = i.school_id AND user_id = auth.uid()) THEN
    RAISE EXCEPTION 'Bu okula zaten üyesiniz';
  END IF;
  INSERT INTO public.school_members (school_id, user_id, role, display_name)
  VALUES (i.school_id, auth.uid(), i.role, i.display_name);
  RETURN i.school_id;
END $$;

-- İptal ve çıkarma işlemleri lisans bitse de çalışır.
CREATE OR REPLACE FUNCTION public.school_revoke_invite(p_invite UUID)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  DELETE FROM public.school_invites i WHERE i.id = p_invite AND public.school_can_manage(i.school_id)
    AND (i.role = 'teacher' OR public.school_is_platform_admin());
  IF NOT FOUND THEN RAISE EXCEPTION 'Davet bulunamadı veya yetkiniz yok' USING ERRCODE = '42501'; END IF;
END $$;

CREATE OR REPLACE FUNCTION public.school_remove_member(p_school UUID, p_user UUID)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  DELETE FROM public.school_members m
  WHERE m.school_id = p_school AND m.user_id = p_user AND public.school_can_manage(p_school)
    AND (m.role = 'teacher' OR public.school_is_platform_admin());
  IF NOT FOUND THEN RAISE EXCEPTION 'Üye bulunamadı veya yetkiniz yok' USING ERRCODE = '42501'; END IF;
END $$;

-- ── Sınıflar ────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.school_create_class(p_school UUID, p_name TEXT, p_grade INTEGER)
RETURNS UUID LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_id UUID;
BEGIN
  PERFORM public.school_assert_writable(p_school);
  INSERT INTO public.school_classes (school_id, name, grade)
  VALUES (p_school, btrim(p_name), p_grade) RETURNING id INTO v_id;
  RETURN v_id;
END $$;

CREATE OR REPLACE FUNCTION public.school_delete_class(p_class UUID)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  PERFORM public.school_assert_writable((SELECT school_id FROM public.school_classes WHERE id = p_class));
  IF EXISTS (SELECT 1 FROM public.school_students WHERE class_id = p_class) THEN
    RAISE EXCEPTION 'Önce sınıftaki öğrencileri taşıyın veya çıkarın';
  END IF;
  DELETE FROM public.school_classes WHERE id = p_class;
END $$;

CREATE OR REPLACE FUNCTION public.school_set_class_teacher(p_class UUID, p_user UUID, p_assigned BOOLEAN)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_school UUID := (SELECT school_id FROM public.school_classes WHERE id = p_class);
BEGIN
  PERFORM public.school_assert_writable(v_school);
  IF p_assigned THEN
    INSERT INTO public.school_class_teachers (class_id, school_id, user_id)
    VALUES (p_class, v_school, p_user) ON CONFLICT DO NOTHING;
  ELSE
    DELETE FROM public.school_class_teachers WHERE class_id = p_class AND user_id = p_user;
  END IF;
END $$;

-- ── Öğrenci kayıtları ───────────────────────────────────────

CREATE OR REPLACE FUNCTION public.school_add_students(p_class UUID, p_names TEXT[])
RETURNS TABLE (record_id UUID, student_name TEXT, code TEXT)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE s public.schools; v_used INTEGER; v_new INTEGER := coalesce(cardinality(p_names), 0);
BEGIN
  s := public.school_assert_writable((SELECT c.school_id FROM public.school_classes c WHERE c.id = p_class));
  IF v_new = 0 THEN RAISE EXCEPTION 'En az bir öğrenci adı girin'; END IF;
  SELECT count(*) INTO v_used FROM public.school_students x WHERE x.school_id = s.id;
  IF v_used + v_new > s.student_quota THEN
    RAISE EXCEPTION 'Öğrenci kotası yetersiz: kota %, kullanılan %, eklenmek istenen %',
      s.student_quota, v_used, v_new;
  END IF;
  RETURN QUERY
    INSERT INTO public.school_students (school_id, class_id, full_name, join_code, code_expires_at)
    SELECT s.id, p_class, btrim(n), public.school_new_code('OGR'), now() + interval '30 days'
    FROM unnest(p_names) AS n
    RETURNING id, full_name, join_code;
END $$;

CREATE OR REPLACE FUNCTION public.school_renew_code(p_record UUID)
RETURNS TEXT LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_code TEXT := public.school_new_code('OGR');
BEGIN
  PERFORM public.school_assert_writable((SELECT school_id FROM public.school_students WHERE id = p_record));
  UPDATE public.school_students SET join_code = v_code, code_expires_at = now() + interval '30 days'
  WHERE id = p_record AND student_id IS NULL;
  IF NOT FOUND THEN RAISE EXCEPTION 'Öğrenci zaten katılmış'; END IF;
  RETURN v_code;
END $$;

CREATE OR REPLACE FUNCTION public.school_move_student(p_record UUID, p_class UUID)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  PERFORM public.school_assert_writable((SELECT school_id FROM public.school_students WHERE id = p_record));
  UPDATE public.school_students SET class_id = p_class WHERE id = p_record;
END $$;

-- Kaydı siler ve kotayı boşaltır; öğrencinin bireysel hesabı ve geçmişi korunur.
CREATE OR REPLACE FUNCTION public.school_remove_student(p_record UUID)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  DELETE FROM public.school_students x WHERE x.id = p_record AND public.school_can_manage(x.school_id);
  IF NOT FOUND THEN RAISE EXCEPTION 'Kayıt bulunamadı veya yetkiniz yok' USING ERRCODE = '42501'; END IF;
END $$;

-- ── Öğrencinin kendi işlemleri ──────────────────────────────

CREATE OR REPLACE FUNCTION public.school_join(p_code TEXT, p_student UUID, p_guardian_consent BOOLEAN)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.students WHERE id = p_student AND user_id = auth.uid()) THEN
    RAISE EXCEPTION 'Bu öğrenci profili size ait değil' USING ERRCODE = '42501';
  END IF;
  IF p_guardian_consent IS NOT TRUE THEN RAISE EXCEPTION 'Veli onayı gerekli'; END IF;
  IF EXISTS (SELECT 1 FROM public.school_students WHERE student_id = p_student) THEN
    RAISE EXCEPTION 'Zaten bir okula bağlısınız';
  END IF;
  UPDATE public.school_students x SET student_id = p_student, guardian_consent_at = now(),
    joined_at = now(), join_code = NULL, code_expires_at = NULL
  FROM public.schools s
  WHERE x.join_code = upper(btrim(p_code)) AND x.student_id IS NULL AND x.code_expires_at > now()
    AND s.id = x.school_id AND s.is_active AND s.expires_at > now();
  IF NOT FOUND THEN RAISE EXCEPTION 'Öğrenci kodu geçersiz veya süresi dolmuş'; END IF;
END $$;

CREATE OR REPLACE FUNCTION public.school_leave(p_student UUID)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  DELETE FROM public.school_students x USING public.students st
  WHERE x.student_id = p_student AND st.id = p_student AND st.user_id = auth.uid();
  IF NOT FOUND THEN RAISE EXCEPTION 'Okul kaydı bulunamadı' USING ERRCODE = '42501'; END IF;
END $$;

CREATE OR REPLACE FUNCTION public.school_my_enrollment(p_student UUID)
RETURNS TABLE (school_name TEXT, class_name TEXT, edition TEXT, expires_at TIMESTAMPTZ, is_licensed BOOLEAN)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT s.name, c.name, s.edition, s.expires_at, s.is_active AND s.expires_at > now()
  FROM public.school_students x
  JOIN public.students st ON st.id = x.student_id AND st.user_id = auth.uid()
  JOIN public.schools s ON s.id = x.school_id
  JOIN public.school_classes c ON c.id = x.class_id
  WHERE x.student_id = p_student;
$$;

-- ── Raporlar (tek tek yanlış sorular bilerek verilmez) ──────

CREATE OR REPLACE FUNCTION public.school_class_report(p_class UUID)
RETURNS TABLE (record_id UUID, full_name TEXT, joined BOOLEAN, last_active_at TIMESTAMPTZ,
               quizzes_30d BIGINT, exam_count BIGINT, avg_net NUMERIC, last_net NUMERIC, mastery_avg NUMERIC)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT x.id, x.full_name, x.student_id IS NOT NULL, st.last_active_at,
    (SELECT count(*) FROM public.quiz_sessions q
      WHERE q.student_id = x.student_id AND q.completed_at > now() - interval '30 days'),
    (SELECT count(*) FROM public.exam_results e WHERE e.student_id = x.student_id),
    (SELECT round(avg(e.net_score), 2) FROM public.exam_results e WHERE e.student_id = x.student_id),
    (SELECT e.net_score::numeric FROM public.exam_results e WHERE e.student_id = x.student_id
      ORDER BY e.created_at DESC LIMIT 1),
    (SELECT round(avg(t.score), 1) FROM public.topic_mastery t WHERE t.student_id = x.student_id)
  FROM public.school_students x
  LEFT JOIN public.students st ON st.id = x.student_id
  WHERE x.class_id = p_class AND public.school_can_view_class(p_class)
  ORDER BY x.full_name;
$$;

CREATE OR REPLACE FUNCTION public.school_class_weak_topics(p_class UUID, p_limit INTEGER DEFAULT 10)
RETURNS TABLE (topic_id TEXT, topic_name TEXT, subject_code TEXT, avg_score NUMERIC, student_count BIGINT)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT t.topic_id::text, coalesce(max(tp.name), t.topic_id::text), t.subject_code,
         round(avg(t.score), 1), count(DISTINCT t.student_id)
  FROM public.school_students x
  JOIN public.topic_mastery t ON t.student_id = x.student_id
  LEFT JOIN public.topics tp ON tp.id::text = t.topic_id::text
  WHERE x.class_id = p_class AND t.total_attempts > 0 AND public.school_can_view_class(p_class)
  GROUP BY t.topic_id, t.subject_code
  ORDER BY avg(t.score)
  LIMIT least(greatest(coalesce(p_limit, 10), 1), 50);
$$;

-- ── Erişim: RLS + yetkiler ──────────────────────────────────

ALTER TABLE public.platform_admins       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.schools               ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.school_members        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.school_invites        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.school_classes        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.school_class_teachers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.school_students       ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "platform_admins_self" ON public.platform_admins;
CREATE POLICY "platform_admins_self" ON public.platform_admins
  FOR SELECT TO authenticated USING (user_id = auth.uid());

DROP POLICY IF EXISTS "schools_managers" ON public.schools;
CREATE POLICY "schools_managers" ON public.schools
  FOR SELECT TO authenticated USING (public.school_can_manage(id));

DROP POLICY IF EXISTS "school_members_view" ON public.school_members;
CREATE POLICY "school_members_view" ON public.school_members
  FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.school_can_manage(school_id));

DROP POLICY IF EXISTS "school_invites_view" ON public.school_invites;
CREATE POLICY "school_invites_view" ON public.school_invites
  FOR SELECT TO authenticated USING (
    public.school_can_manage(school_id) AND (role = 'teacher' OR public.school_is_platform_admin()));

DROP POLICY IF EXISTS "school_classes_view" ON public.school_classes;
CREATE POLICY "school_classes_view" ON public.school_classes
  FOR SELECT TO authenticated USING (public.school_can_view_class(id));

DROP POLICY IF EXISTS "school_class_teachers_view" ON public.school_class_teachers;
CREATE POLICY "school_class_teachers_view" ON public.school_class_teachers
  FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.school_can_manage(school_id));

DROP POLICY IF EXISTS "school_students_view" ON public.school_students;
CREATE POLICY "school_students_view" ON public.school_students
  FOR SELECT TO authenticated USING (public.school_can_manage(school_id));

REVOKE ALL ON public.platform_admins, public.schools, public.school_members, public.school_invites,
  public.school_classes, public.school_class_teachers, public.school_students
  FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.platform_admins, public.schools, public.school_members, public.school_invites,
  public.school_classes, public.school_class_teachers, public.school_students
  TO authenticated;

-- Yalnızca bu modülün fonksiyonları: anonim erişim kapalı, giriş yapmış kullanıcıya açık.
DO $$
DECLARE f RECORD;
BEGIN
  FOR f IN
    SELECT p.oid::regprocedure AS sig, p.proname FROM pg_proc p
    WHERE p.pronamespace = 'public'::regnamespace AND p.proname IN (
      'school_is_platform_admin','school_can_manage','school_is_member','school_can_view_class',
      'school_assert_writable','school_new_code','school_admin_save','school_overview',
      'school_create_invite','school_accept_invite','school_revoke_invite','school_remove_member',
      'school_create_class','school_delete_class','school_set_class_teacher','school_add_students',
      'school_renew_code','school_move_student','school_remove_student','school_join','school_leave',
      'school_my_enrollment','school_class_report','school_class_weak_topics')
  LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon, authenticated', f.sig);
    IF f.proname NOT IN ('school_assert_writable', 'school_new_code') THEN
      EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO authenticated', f.sig);
    END IF;
  END LOOP;
END $$;

COMMIT;

-- ── İlk platform yöneticisi (bir kez, e-postayı yazıp ayrıca çalıştırın) ──
-- INSERT INTO public.platform_admins (user_id)
-- SELECT id FROM auth.users WHERE email = 'YONETICI_EPOSTASI' ON CONFLICT DO NOTHING;
