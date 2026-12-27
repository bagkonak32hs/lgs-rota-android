-- ============================================================
-- LGS ROTA — Okul modülü 4: personel profili, geçici şifre,
-- okulun soru bankası ve testleri, personel mesajları ve belgeleri
-- Ön koşul: school_module.sql, _2, _3. Yalnızca ekler; tekrar çalıştırılabilir.
-- Tablolara doğrudan erişim yoktur; her şey fonksiyonlardan geçer.
-- Dosyalar Supabase Storage'daki özel "school-files" alanında durur:
--   <okul>/soru/<yükleyen>/<ad>   <okul>/mesaj/<yükleyen>/<ad>
-- ============================================================

BEGIN;

-- ── Tablolar ────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.school_staff_profiles (
  user_id    UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  title      TEXT CHECK (length(title) <= 80),
  phone      TEXT CHECK (length(phone) <= 30),
  bio        TEXT CHECK (length(bio) <= 500),
  avatar     TEXT CHECK (length(avatar) <= 80000 AND avatar ~ '^data:image/(webp|jpeg|png);base64,[A-Za-z0-9+/=]+$'),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Şifre hâlâ geçici olan mı? Hesabın şifre özetiyle karşılaştırılır; kişi değiştirince kendiliğinden düşer.
CREATE TABLE IF NOT EXISTS public.school_temp_passwords (
  user_id    UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  hash       TEXT NOT NULL,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.school_questions (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id      UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  author_id      UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  author_name    TEXT NOT NULL,
  grade          INTEGER NOT NULL CHECK (grade IN (7, 8)),
  subject_code   TEXT NOT NULL CHECK (length(subject_code) BETWEEN 1 AND 40),
  topic          TEXT CHECK (length(topic) <= 120),
  body           TEXT NOT NULL CHECK (length(btrim(body)) BETWEEN 1 AND 6000),
  image_path     TEXT,
  image_width    INTEGER NOT NULL DEFAULT 100 CHECK (image_width BETWEEN 20 AND 100),
  image_position TEXT NOT NULL DEFAULT 'bottom' CHECK (image_position IN ('top', 'bottom')),
  table_data     JSONB CHECK (table_data IS NULL OR jsonb_typeof(table_data) = 'array'),
  options        JSONB NOT NULL CHECK (jsonb_typeof(options) = 'array' AND jsonb_array_length(options) BETWEEN 2 AND 5),
  correct        INTEGER NOT NULL CHECK (correct >= 0 AND correct < jsonb_array_length(options)),
  solution       TEXT CHECK (length(solution) <= 4000),
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_school_questions_school ON public.school_questions(school_id);
CREATE INDEX IF NOT EXISTS idx_school_questions_image  ON public.school_questions(image_path) WHERE image_path IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.school_tests (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  class_id     UUID NOT NULL REFERENCES public.school_classes(id) ON DELETE CASCADE,
  title        TEXT NOT NULL CHECK (length(btrim(title)) BETWEEN 2 AND 120),
  question_ids UUID[] NOT NULL CHECK (cardinality(question_ids) BETWEEN 1 AND 40),
  due_at       TIMESTAMPTZ NOT NULL,
  created_by   UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_school_tests_class ON public.school_tests(class_id);
CREATE INDEX IF NOT EXISTS idx_school_tests_questions ON public.school_tests USING gin (question_ids);

CREATE TABLE IF NOT EXISTS public.school_test_results (
  test_id      UUID NOT NULL REFERENCES public.school_tests(id) ON DELETE CASCADE,
  student_id   UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  answers      INTEGER[] NOT NULL, -- soru sırasıyla seçilen şık, boşsa NULL
  correct      INTEGER NOT NULL,
  wrong        INTEGER NOT NULL,
  empty        INTEGER NOT NULL,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (test_id, student_id)
);
CREATE INDEX IF NOT EXISTS idx_school_test_results_student ON public.school_test_results(student_id);

CREATE TABLE IF NOT EXISTS public.school_messages (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id    UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  sender_id    UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  recipient_id UUID REFERENCES auth.users(id) ON DELETE CASCADE, -- boşsa tüm personel
  body         TEXT CHECK (length(body) <= 4000),
  file_path    TEXT UNIQUE,
  file_name    TEXT CHECK (length(file_name) BETWEEN 1 AND 200),
  file_size    BIGINT,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (length(btrim(coalesce(body, ''))) > 0 OR file_path IS NOT NULL),
  CHECK ((file_path IS NULL) = (file_name IS NULL)),
  CHECK (sender_id IS DISTINCT FROM recipient_id)
);
CREATE INDEX IF NOT EXISTS idx_school_messages_school ON public.school_messages(school_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_school_messages_sender ON public.school_messages(sender_id, created_at DESC);

-- peer_id: karşıdaki kişi; "Tüm personel" sohbeti için sıfır kimlik
CREATE TABLE IF NOT EXISTS public.school_message_reads (
  school_id UUID NOT NULL,
  user_id   UUID NOT NULL,
  peer_id   UUID NOT NULL,
  read_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (school_id, user_id, peer_id),
  FOREIGN KEY (school_id, user_id) REFERENCES public.school_members(school_id, user_id) ON DELETE CASCADE
);

-- ── İç yardımcılar ──────────────────────────────────────────

-- Platform yöneticisi okulun personeli sayılmaz; personel yazışmalarını okuyamaz.
CREATE OR REPLACE FUNCTION public.school_is_staff(p_school UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT EXISTS (SELECT 1 FROM public.school_members WHERE school_id = p_school AND user_id = auth.uid());
$$;

CREATE OR REPLACE FUNCTION public.school_assert_active_member(p_school UUID)
RETURNS VOID LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF p_school IS NULL OR NOT public.school_is_member(p_school) THEN
    RAISE EXCEPTION 'Bu işlem için yetkiniz yok' USING ERRCODE = '42501';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.schools WHERE id = p_school AND is_active AND expires_at > now()) THEN
    RAISE EXCEPTION 'Okul lisansı aktif değil; panel salt okunur';
  END IF;
END $$;

-- Öğrenci bu testi görebilir mi: kendi profili, testin sınıfında kayıtlı, okul lisansı açık
CREATE OR REPLACE FUNCTION public.school_student_has_test(p_test UUID, p_student UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.school_tests t
    JOIN public.school_students x ON x.class_id = t.class_id AND x.student_id = p_student
    JOIN public.students st ON st.id = x.student_id AND st.user_id = auth.uid()
    JOIN public.schools s ON s.id = x.school_id AND s.is_active AND s.expires_at > now()
    WHERE t.id = p_test);
$$;

-- ── 1. Profil ───────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.school_must_change_password()
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT EXISTS (SELECT 1 FROM public.school_temp_passwords t JOIN auth.users u ON u.id = t.user_id
    WHERE t.user_id = auth.uid() AND u.encrypted_password = t.hash);
$$;

CREATE OR REPLACE FUNCTION public.school_my_profile()
RETURNS JSONB LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT jsonb_build_object('display_name', m.display_name, 'title', p.title, 'phone', p.phone, 'bio', p.bio, 'avatar', p.avatar)
  FROM (SELECT user_id, display_name FROM public.school_members WHERE user_id = auth.uid() ORDER BY created_at LIMIT 1) m
  LEFT JOIN public.school_staff_profiles p ON p.user_id = m.user_id;
$$;

CREATE OR REPLACE FUNCTION public.school_save_profile(p_name TEXT, p_title TEXT, p_phone TEXT, p_bio TEXT, p_avatar TEXT)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF length(btrim(coalesce(p_name, ''))) NOT BETWEEN 2 AND 100 THEN
    RAISE EXCEPTION 'Ad soyad 2 ile 100 karakter arasında olmalı';
  END IF;
  UPDATE public.school_members SET display_name = btrim(p_name) WHERE user_id = auth.uid();
  IF NOT FOUND THEN RAISE EXCEPTION 'Bir okula bağlı değilsiniz' USING ERRCODE = '42501'; END IF;
  INSERT INTO public.school_staff_profiles (user_id, title, phone, bio, avatar)
  VALUES (auth.uid(), nullif(btrim(p_title), ''), nullif(btrim(p_phone), ''), nullif(btrim(p_bio), ''), nullif(p_avatar, ''))
  ON CONFLICT (user_id) DO UPDATE SET title = EXCLUDED.title, phone = EXCLUDED.phone, bio = EXCLUDED.bio,
    avatar = EXCLUDED.avatar, updated_at = now();
END $$;

CREATE OR REPLACE FUNCTION public.school_staff_directory(p_school UUID)
RETURNS TABLE (user_id UUID, email TEXT, title TEXT, phone TEXT, avatar TEXT)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT m.user_id, u.email::text, p.title, p.phone, p.avatar
  FROM public.school_members m JOIN auth.users u ON u.id = m.user_id
  LEFT JOIN public.school_staff_profiles p ON p.user_id = m.user_id
  WHERE m.school_id = p_school AND public.school_can_manage(p_school);
$$;

-- ── 4. Geçici şifre (yalnızca platform yöneticisi) ──────────

CREATE OR REPLACE FUNCTION public.school_admin_temp_password(p_school UUID, p_user UUID)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_password TEXT := 'Lgs-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 12);
  v_hash TEXT; v_email TEXT;
BEGIN
  IF NOT public.school_is_platform_admin() THEN
    RAISE EXCEPTION 'Bu işlem için yetkiniz yok' USING ERRCODE = '42501';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.school_members WHERE school_id = p_school AND user_id = p_user) THEN
    RAISE EXCEPTION 'Personel bulunamadı';
  END IF;
  IF EXISTS (SELECT 1 FROM public.platform_admins WHERE user_id = p_user) THEN
    RAISE EXCEPTION 'Platform yöneticisinin şifresi buradan değiştirilemez; "Şifremi unuttum" bağlantısını kullanın';
  END IF;
  v_hash := extensions.crypt(v_password, extensions.gen_salt('bf', 10));
  UPDATE auth.users SET encrypted_password = v_hash, email_confirmed_at = coalesce(email_confirmed_at, now()), updated_at = now()
  WHERE id = p_user RETURNING email INTO v_email;
  INSERT INTO public.school_temp_passwords (user_id, hash, created_by) VALUES (p_user, v_hash, auth.uid())
  ON CONFLICT (user_id) DO UPDATE SET hash = EXCLUDED.hash, created_by = EXCLUDED.created_by, created_at = now();
  RETURN jsonb_build_object('password', v_password, 'email', v_email);
END $$;

-- ── 2. Soru bankası ─────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.school_save_question(p_school UUID, p_id UUID, p_data JSONB)
RETURNS UUID LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_id UUID; v_old public.school_questions; v_image TEXT := nullif(p_data->>'image_path', '');
  v_table JSONB := CASE WHEN jsonb_typeof(p_data->'table_data') = 'array' THEN p_data->'table_data' END;
BEGIN
  PERFORM public.school_assert_active_member(p_school);
  IF p_id IS NOT NULL THEN
    SELECT * INTO v_old FROM public.school_questions WHERE id = p_id AND school_id = p_school FOR UPDATE;
    IF NOT FOUND OR NOT (v_old.author_id IS NOT DISTINCT FROM auth.uid() OR public.school_can_manage(p_school)) THEN
      RAISE EXCEPTION 'Yalnızca kendi sorunuzu düzenleyebilirsiniz' USING ERRCODE = '42501';
    END IF;
    IF EXISTS (SELECT 1 FROM public.school_tests t JOIN public.school_test_results r ON r.test_id = t.id WHERE p_id = ANY (t.question_ids))
       AND (v_old.correct IS DISTINCT FROM (p_data->>'correct')::int
            OR jsonb_array_length(v_old.options) IS DISTINCT FROM jsonb_array_length(p_data->'options')) THEN
      RAISE EXCEPTION 'Bu soru çözüldüğü için doğru şıkkı ve şık sayısı değiştirilemez. Yeni soru ekleyin.';
    END IF;
  END IF;
  IF v_image IS NOT NULL AND v_image IS DISTINCT FROM v_old.image_path
     AND v_image NOT LIKE p_school || '/soru/' || auth.uid() || '/%' THEN
    RAISE EXCEPTION 'Geçersiz görsel';
  END IF;
  IF jsonb_typeof(p_data->'options') IS DISTINCT FROM 'array'
     OR EXISTS (SELECT 1 FROM jsonb_array_elements(p_data->'options') o
                WHERE jsonb_typeof(o) <> 'string' OR length(btrim(o#>>'{}')) NOT BETWEEN 1 AND 1000) THEN
    RAISE EXCEPTION 'Şıkların hepsini doldurun';
  END IF;
  IF v_table IS NOT NULL AND (jsonb_array_length(v_table) NOT BETWEEN 1 AND 20 OR EXISTS (
       SELECT 1 FROM jsonb_array_elements(v_table) r WHERE jsonb_typeof(r) <> 'array') OR EXISTS (
       SELECT 1 FROM jsonb_array_elements(v_table) r WHERE jsonb_array_length(r) NOT BETWEEN 1 AND 8
         OR EXISTS (SELECT 1 FROM jsonb_array_elements(r) c WHERE jsonb_typeof(c) <> 'string' OR length(c#>>'{}') > 300))) THEN
    RAISE EXCEPTION 'Tablo en fazla 20 satır ve 8 sütun olabilir';
  END IF;
  INSERT INTO public.school_questions AS q (id, school_id, author_id, author_name, grade, subject_code, topic, body,
    image_path, image_width, image_position, table_data, options, correct, solution)
  VALUES (coalesce(p_id, gen_random_uuid()), p_school, auth.uid(), public.school_author_name(p_school),
    (p_data->>'grade')::int, p_data->>'subject_code', nullif(btrim(p_data->>'topic'), ''), btrim(p_data->>'body'),
    v_image, coalesce((p_data->>'image_width')::int, 100), coalesce(p_data->>'image_position', 'bottom'),
    v_table, p_data->'options', (p_data->>'correct')::int, nullif(btrim(p_data->>'solution'), ''))
  ON CONFLICT (id) DO UPDATE SET grade = EXCLUDED.grade, subject_code = EXCLUDED.subject_code, topic = EXCLUDED.topic,
    body = EXCLUDED.body, image_path = EXCLUDED.image_path, image_width = EXCLUDED.image_width,
    image_position = EXCLUDED.image_position, table_data = EXCLUDED.table_data, options = EXCLUDED.options,
    correct = EXCLUDED.correct, solution = EXCLUDED.solution, updated_at = now()
  RETURNING q.id INTO v_id;
  RETURN v_id;
END $$;

CREATE OR REPLACE FUNCTION public.school_questions_list(p_school UUID)
RETURNS TABLE (id UUID, author_name TEXT, grade INTEGER, subject_code TEXT, topic TEXT, body TEXT, image_path TEXT,
               image_width INTEGER, image_position TEXT, table_data JSONB, options JSONB, correct INTEGER, solution TEXT,
               created_at TIMESTAMPTZ, can_edit BOOLEAN, test_count BIGINT)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT q.id, q.author_name, q.grade, q.subject_code, q.topic, q.body, q.image_path, q.image_width, q.image_position,
         q.table_data, q.options, q.correct, q.solution, q.created_at,
         q.author_id = auth.uid() OR public.school_can_manage(p_school),
         (SELECT count(*) FROM public.school_tests t WHERE t.question_ids @> ARRAY[q.id])
  FROM public.school_questions q
  WHERE q.school_id = p_school AND public.school_is_member(p_school)
  ORDER BY q.created_at DESC LIMIT 1000;
$$;

-- Görselin yolunu döndürür; dosyayı uygulama siler.
CREATE OR REPLACE FUNCTION public.school_delete_question(p_question UUID)
RETURNS TEXT LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_path TEXT;
BEGIN
  IF EXISTS (SELECT 1 FROM public.school_tests t WHERE t.question_ids @> ARRAY[p_question])
     AND EXISTS (SELECT 1 FROM public.school_questions q WHERE q.id = p_question AND public.school_is_member(q.school_id)) THEN
    RAISE EXCEPTION 'Bu soru bir testte kullanılıyor. Önce testi silin.';
  END IF;
  DELETE FROM public.school_questions q WHERE q.id = p_question
    AND (public.school_can_manage(q.school_id) OR (q.author_id = auth.uid() AND public.school_is_member(q.school_id)))
  RETURNING q.image_path INTO v_path;
  IF NOT FOUND THEN RAISE EXCEPTION 'Soru bulunamadı veya yetkiniz yok' USING ERRCODE = '42501'; END IF;
  RETURN v_path;
END $$;

-- ── Okul testleri ───────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.school_create_test(p_class UUID, p_title TEXT, p_questions UUID[], p_due TIMESTAMPTZ)
RETURNS UUID LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE c public.school_classes; v_id UUID; v_n INTEGER := coalesce(cardinality(p_questions), 0);
BEGIN
  c := public.school_assert_class(p_class);
  IF p_due IS NULL OR p_due <= now() THEN RAISE EXCEPTION 'Son tarih ileride olmalı'; END IF;
  IF v_n NOT BETWEEN 1 AND 40 THEN RAISE EXCEPTION 'Test 1 ile 40 soru arasında olmalı'; END IF;
  -- Silme ile yarışmasın diye satırlar kilitlenir
  PERFORM 1 FROM public.school_questions q WHERE q.id = ANY (p_questions) AND q.school_id = c.school_id FOR SHARE;
  IF (SELECT count(*) FROM public.school_questions q WHERE q.id = ANY (p_questions) AND q.school_id = c.school_id) <> v_n THEN
    RAISE EXCEPTION 'Sorulardan biri bulunamadı. Listeyi yenileyin.';
  END IF;
  INSERT INTO public.school_tests (class_id, title, question_ids, due_at, created_by)
  VALUES (p_class, btrim(p_title), p_questions, p_due, auth.uid()) RETURNING id INTO v_id;
  RETURN v_id;
END $$;

CREATE OR REPLACE FUNCTION public.school_tests_list(p_school UUID)
RETURNS TABLE (id UUID, title TEXT, class_name TEXT, question_count INTEGER, due_at TIMESTAMPTZ, created_at TIMESTAMPTZ,
               student_count BIGINT, done_count BIGINT)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT t.id, t.title, c.name, cardinality(t.question_ids), t.due_at, t.created_at, count(x.id), count(r.test_id)
  FROM public.school_tests t
  JOIN public.school_classes c ON c.id = t.class_id
  LEFT JOIN public.school_students x ON x.class_id = t.class_id AND x.student_id IS NOT NULL
  LEFT JOIN public.school_test_results r ON r.test_id = t.id AND r.student_id = x.student_id
  WHERE c.school_id = p_school AND public.school_can_view_class(t.class_id)
  GROUP BY t.id, c.name ORDER BY t.created_at DESC;
$$;

CREATE OR REPLACE FUNCTION public.school_test_report(p_test UUID)
RETURNS TABLE (record_id UUID, full_name TEXT, correct INTEGER, wrong INTEGER, empty INTEGER,
               submitted_at TIMESTAMPTZ, is_late BOOLEAN)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT x.id, x.full_name, r.correct, r.wrong, r.empty, r.submitted_at, coalesce(r.submitted_at > t.due_at, false)
  FROM public.school_tests t
  JOIN public.school_students x ON x.class_id = t.class_id AND x.student_id IS NOT NULL
  LEFT JOIN public.school_test_results r ON r.test_id = t.id AND r.student_id = x.student_id
  WHERE t.id = p_test AND public.school_can_view_class(t.class_id)
  ORDER BY r.correct DESC NULLS LAST, x.full_name;
$$;

CREATE OR REPLACE FUNCTION public.school_delete_test(p_test UUID)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  DELETE FROM public.school_tests t WHERE t.id = p_test AND public.school_can_view_class(t.class_id);
  IF NOT FOUND THEN RAISE EXCEPTION 'Test bulunamadı veya yetkiniz yok' USING ERRCODE = '42501'; END IF;
END $$;

CREATE OR REPLACE FUNCTION public.school_my_tests(p_student UUID)
RETURNS TABLE (id UUID, title TEXT, question_count INTEGER, due_at TIMESTAMPTZ, correct INTEGER, wrong INTEGER,
               empty INTEGER, submitted_at TIMESTAMPTZ)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT t.id, t.title, cardinality(t.question_ids), t.due_at, r.correct, r.wrong, r.empty, r.submitted_at
  FROM public.school_tests t LEFT JOIN public.school_test_results r ON r.test_id = t.id AND r.student_id = p_student
  WHERE t.due_at > now() - interval '30 days' AND public.school_student_has_test(t.id, p_student)
  ORDER BY t.due_at DESC;
$$;

-- Doğru şık ve çözüm yalnızca test gönderildikten sonra verilir.
CREATE OR REPLACE FUNCTION public.school_test_open(p_test UUID, p_student UUID)
RETURNS JSONB LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
DECLARE t public.school_tests; r public.school_test_results; v_done BOOLEAN;
BEGIN
  IF NOT public.school_student_has_test(p_test, p_student) THEN
    RAISE EXCEPTION 'Bu test size açık değil' USING ERRCODE = '42501';
  END IF;
  SELECT * INTO t FROM public.school_tests WHERE id = p_test;
  SELECT * INTO r FROM public.school_test_results WHERE test_id = p_test AND student_id = p_student;
  v_done := FOUND;
  RETURN jsonb_build_object('id', t.id, 'title', t.title, 'due_at', t.due_at,
    'result', CASE WHEN v_done THEN jsonb_build_object('answers', to_jsonb(r.answers), 'correct', r.correct, 'wrong', r.wrong, 'empty', r.empty) END,
    'questions', (SELECT jsonb_agg(jsonb_build_object('id', q.id, 'body', q.body, 'image_path', q.image_path,
        'image_width', q.image_width, 'image_position', q.image_position, 'table_data', q.table_data, 'options', q.options)
        || CASE WHEN v_done THEN jsonb_build_object('correct', q.correct, 'solution', q.solution) ELSE '{}'::jsonb END ORDER BY o.n)
      FROM unnest(t.question_ids) WITH ORDINALITY o(qid, n) JOIN public.school_questions q ON q.id = o.qid));
END $$;

CREATE OR REPLACE FUNCTION public.school_test_submit(p_test UUID, p_student UUID, p_answers INTEGER[])
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE t public.school_tests; v_correct INTEGER; v_empty INTEGER; v_n INTEGER;
BEGIN
  IF NOT public.school_student_has_test(p_test, p_student) THEN
    RAISE EXCEPTION 'Bu test size açık değil' USING ERRCODE = '42501';
  END IF;
  SELECT * INTO t FROM public.school_tests WHERE id = p_test;
  v_n := cardinality(t.question_ids);
  IF cardinality(p_answers) IS DISTINCT FROM v_n THEN RAISE EXCEPTION 'Cevaplar eksik geldi. Sayfayı yenileyin.'; END IF;
  SELECT count(*) FILTER (WHERE a.answer = q.correct), count(*) FILTER (WHERE a.answer IS NULL) INTO v_correct, v_empty
  FROM unnest(t.question_ids, p_answers) a(qid, answer) JOIN public.school_questions q ON q.id = a.qid;
  INSERT INTO public.school_test_results (test_id, student_id, answers, correct, wrong, empty)
  VALUES (p_test, p_student, p_answers, v_correct, v_n - v_correct - v_empty, v_empty) ON CONFLICT DO NOTHING;
  IF NOT FOUND THEN RAISE EXCEPTION 'Bu testi zaten gönderdiniz'; END IF;
END $$;

-- ── 5. Personel mesajları ───────────────────────────────────

CREATE OR REPLACE FUNCTION public.school_chat_list(p_school UUID)
RETURNS TABLE (peer_id UUID, name TEXT, role TEXT, title TEXT, avatar TEXT, last_body TEXT, last_at TIMESTAMPTZ, unread BIGINT)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  WITH me AS (SELECT * FROM public.school_members WHERE school_id = p_school AND user_id = auth.uid()),
  peers AS (
    SELECT NULL::uuid AS id, 'Tüm personel'::text AS name, NULL::text AS role FROM me
    UNION ALL
    SELECT m.user_id, m.display_name, m.role FROM public.school_members m, me WHERE m.school_id = p_school AND m.user_id <> me.user_id
  )
  SELECT p.id, p.name, p.role, pr.title, pr.avatar, l.body, l.created_at,
    (SELECT count(*) FROM public.school_messages x
      WHERE x.school_id = p_school AND x.sender_id <> me.user_id
        AND CASE WHEN p.id IS NULL THEN x.recipient_id IS NULL ELSE x.sender_id = p.id AND x.recipient_id = me.user_id END
        AND x.created_at > coalesce((SELECT r.read_at FROM public.school_message_reads r WHERE r.school_id = p_school
          AND r.user_id = me.user_id AND r.peer_id = coalesce(p.id, '00000000-0000-0000-0000-000000000000')), me.created_at))
  FROM peers p CROSS JOIN me
  LEFT JOIN public.school_staff_profiles pr ON pr.user_id = p.id
  LEFT JOIN LATERAL (
    SELECT coalesce(nullif(btrim(x.body), ''), x.file_name) AS body, x.created_at FROM public.school_messages x
    WHERE x.school_id = p_school AND CASE WHEN p.id IS NULL THEN x.recipient_id IS NULL
      ELSE (x.sender_id = p.id AND x.recipient_id = me.user_id) OR (x.sender_id = me.user_id AND x.recipient_id = p.id) END
    ORDER BY x.created_at DESC LIMIT 1) l ON true
  ORDER BY p.id IS NOT NULL, l.created_at DESC NULLS LAST, p.name;
$$;

CREATE OR REPLACE FUNCTION public.school_chat_messages(p_school UUID, p_peer UUID, p_before TIMESTAMPTZ DEFAULT NULL)
RETURNS TABLE (id UUID, sender_name TEXT, is_mine BOOLEAN, body TEXT, file_path TEXT, file_name TEXT, file_size BIGINT, created_at TIMESTAMPTZ)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT x.id, coalesce(m.display_name, 'Ayrılan personel'), x.sender_id = auth.uid(), x.body, x.file_path, x.file_name, x.file_size, x.created_at
  FROM public.school_messages x
  LEFT JOIN public.school_members m ON m.school_id = x.school_id AND m.user_id = x.sender_id
  WHERE x.school_id = p_school AND public.school_is_staff(p_school)
    AND CASE WHEN p_peer IS NULL THEN x.recipient_id IS NULL
      ELSE (x.sender_id = p_peer AND x.recipient_id = auth.uid()) OR (x.sender_id = auth.uid() AND x.recipient_id = p_peer) END
    AND (p_before IS NULL OR x.created_at < p_before)
  ORDER BY x.created_at DESC LIMIT 50;
$$;

CREATE OR REPLACE FUNCTION public.school_chat_read(p_school UUID, p_peer UUID)
RETURNS VOID LANGUAGE sql SECURITY DEFINER SET search_path = '' AS $$
  INSERT INTO public.school_message_reads (school_id, user_id, peer_id)
  SELECT p_school, auth.uid(), coalesce(p_peer, '00000000-0000-0000-0000-000000000000') WHERE public.school_is_staff(p_school)
  ON CONFLICT (school_id, user_id, peer_id) DO UPDATE SET read_at = now();
$$;

CREATE OR REPLACE FUNCTION public.school_chat_send(
  p_school UUID, p_peer UUID, p_body TEXT, p_file_path TEXT DEFAULT NULL, p_file_name TEXT DEFAULT NULL, p_file_size BIGINT DEFAULT NULL)
RETURNS UUID LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_id UUID;
BEGIN
  PERFORM public.school_assert_active_member(p_school);
  IF NOT public.school_is_staff(p_school) THEN
    RAISE EXCEPTION 'Mesajlaşma yalnızca okul personeline açıktır' USING ERRCODE = '42501';
  END IF;
  IF p_peer IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.school_members WHERE school_id = p_school AND user_id = p_peer) THEN
    RAISE EXCEPTION 'Bu kişi artık okul personeli değil';
  END IF;
  IF length(btrim(coalesce(p_body, ''))) = 0 AND p_file_path IS NULL THEN RAISE EXCEPTION 'Mesaj boş olamaz'; END IF;
  IF p_file_path IS NOT NULL AND p_file_path NOT LIKE p_school || '/mesaj/' || auth.uid() || '/%' THEN
    RAISE EXCEPTION 'Geçersiz dosya';
  END IF;
  IF (SELECT count(*) FROM public.school_messages WHERE sender_id = auth.uid() AND created_at > now() - interval '1 minute') >= 30 THEN
    RAISE EXCEPTION 'Çok hızlı mesaj gönderiyorsunuz. Bir dakika bekleyin.';
  END IF;
  INSERT INTO public.school_messages (school_id, sender_id, recipient_id, body, file_path, file_name, file_size)
  VALUES (p_school, auth.uid(), p_peer, nullif(btrim(p_body), ''), p_file_path, p_file_name, p_file_size) RETURNING id INTO v_id;
  RETURN v_id;
END $$;

-- Ekin yolunu döndürür; dosyayı uygulama siler.
CREATE OR REPLACE FUNCTION public.school_chat_delete(p_message UUID)
RETURNS TEXT LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_path TEXT;
BEGIN
  DELETE FROM public.school_messages x WHERE x.id = p_message AND x.sender_id = auth.uid() AND public.school_is_staff(x.school_id)
  RETURNING x.file_path INTO v_path;
  IF NOT FOUND THEN RAISE EXCEPTION 'Mesaj bulunamadı veya yetkiniz yok' USING ERRCODE = '42501'; END IF;
  RETURN v_path;
END $$;

-- ── Dosya erişimi (Supabase Storage) ────────────────────────

-- Kimlikler bilerek metin olarak karşılaştırılır: bozuk yol hata değil, "erişim yok" demektir.
CREATE OR REPLACE FUNCTION public.school_file_can_write(p_name TEXT)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT split_part(p_name, '/', 2) IN ('soru', 'mesaj') AND split_part(p_name, '/', 3) = auth.uid()::text
    AND split_part(p_name, '/', 4) <> '' AND split_part(p_name, '/', 5) = ''
    AND EXISTS (SELECT 1 FROM public.schools s WHERE s.id::text = split_part(p_name, '/', 1)
      AND s.is_active AND s.expires_at > now() AND public.school_is_member(s.id));
$$;

CREATE OR REPLACE FUNCTION public.school_file_can_read(p_name TEXT)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT CASE split_part(p_name, '/', 2)
    WHEN 'soru' THEN
      EXISTS (SELECT 1 FROM public.schools s WHERE s.id::text = split_part(p_name, '/', 1) AND public.school_is_member(s.id))
      OR EXISTS (SELECT 1 FROM public.school_questions q
        JOIN public.school_tests t ON t.question_ids @> ARRAY[q.id]
        JOIN public.school_students x ON x.class_id = t.class_id
        JOIN public.students st ON st.id = x.student_id AND st.user_id = auth.uid()
        WHERE q.image_path = p_name)
    WHEN 'mesaj' THEN
      EXISTS (SELECT 1 FROM public.school_members m WHERE m.school_id::text = split_part(p_name, '/', 1) AND m.user_id = auth.uid()
        AND (split_part(p_name, '/', 3) = auth.uid()::text OR EXISTS (SELECT 1 FROM public.school_messages x
          WHERE x.file_path = p_name AND x.school_id = m.school_id
            AND (x.recipient_id IS NULL OR x.recipient_id = auth.uid()))))
    ELSE false END;
$$;

-- Kendi dosyası ya da yöneticisi olduğu okulun soru görseli
CREATE OR REPLACE FUNCTION public.school_file_can_delete(p_name TEXT)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT split_part(p_name, '/', 3) = auth.uid()::text OR (split_part(p_name, '/', 2) = 'soru' AND EXISTS (
    SELECT 1 FROM public.schools s WHERE s.id::text = split_part(p_name, '/', 1) AND public.school_can_manage(s.id)));
$$;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('school-files', 'school-files', false, 10485760, ARRAY[
  'image/webp', 'image/jpeg', 'image/png', 'image/gif', 'application/pdf', 'text/plain', 'text/csv', 'application/zip',
  'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-powerpoint', 'application/vnd.openxmlformats-officedocument.presentationml.presentation'])
ON CONFLICT (id) DO UPDATE SET public = false, file_size_limit = EXCLUDED.file_size_limit, allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS school_files_read ON storage.objects;
CREATE POLICY school_files_read ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'school-files' AND public.school_file_can_read(name));
DROP POLICY IF EXISTS school_files_insert ON storage.objects;
CREATE POLICY school_files_insert ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'school-files' AND public.school_file_can_write(name));
DROP POLICY IF EXISTS school_files_delete ON storage.objects;
CREATE POLICY school_files_delete ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'school-files' AND public.school_file_can_delete(name));

-- ── Erişim ──────────────────────────────────────────────────

ALTER TABLE public.school_staff_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.school_temp_passwords ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.school_questions      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.school_tests          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.school_test_results   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.school_messages       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.school_message_reads  ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.school_staff_profiles, public.school_temp_passwords, public.school_questions, public.school_tests,
  public.school_test_results, public.school_messages, public.school_message_reads FROM PUBLIC, anon, authenticated;

DO $$
DECLARE f RECORD;
BEGIN
  FOR f IN
    SELECT p.oid::regprocedure AS sig, p.proname FROM pg_proc p
    WHERE p.pronamespace = 'public'::regnamespace AND p.proname IN (
      'school_is_staff','school_assert_active_member','school_student_has_test','school_must_change_password',
      'school_my_profile','school_save_profile','school_staff_directory','school_admin_temp_password',
      'school_save_question','school_questions_list','school_delete_question','school_create_test','school_tests_list',
      'school_test_report','school_delete_test','school_my_tests','school_test_open','school_test_submit',
      'school_chat_list','school_chat_messages','school_chat_read','school_chat_send','school_chat_delete',
      'school_file_can_write','school_file_can_read','school_file_can_delete')
  LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon, authenticated', f.sig);
    IF f.proname NOT IN ('school_is_staff', 'school_assert_active_member', 'school_student_has_test') THEN
      EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO authenticated', f.sig);
    END IF;
  END LOOP;
END $$;

COMMIT;

NOTIFY pgrst, 'reload schema';
SELECT 'Profil, geçici şifre, soru bankası ve mesajlaşma hazır' AS sonuc;
