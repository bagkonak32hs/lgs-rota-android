-- ============================================================
-- LGS ROTA — Okul Modülü 2: ödev, deneme, duyuru, karşılaştırma,
-- öğrenci ayrıntısı ve yöneticiye rapor iletme
-- Ön koşul: school_module.sql. Tekrar çalıştırılabilir.
-- Bu tablolara doğrudan erişim yoktur; her şey fonksiyonlardan geçer.
-- ============================================================

BEGIN;

-- Onay metni sürümü. 1: özet sonuçlar, 2: tüm akademik veriler (tek tek yanlışlar dahil)
ALTER TABLE public.school_students ADD COLUMN IF NOT EXISTS consent_version INTEGER NOT NULL DEFAULT 1;

-- ── Tablolar ────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.school_assignments (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  class_id     UUID NOT NULL REFERENCES public.school_classes(id) ON DELETE CASCADE,
  title        TEXT NOT NULL CHECK (length(btrim(title)) BETWEEN 2 AND 120),
  topic_id     TEXT,
  question_ids TEXT[],
  target       INTEGER NOT NULL CHECK (target BETWEEN 1 AND 200),
  due_at       TIMESTAMPTZ NOT NULL,
  created_by   UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  -- ya konu çalışması ya ortak test
  CHECK ((topic_id IS NULL) <> (question_ids IS NULL))
);
CREATE INDEX IF NOT EXISTS idx_school_assignments_class ON public.school_assignments(class_id);

CREATE TABLE IF NOT EXISTS public.school_exams (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id  UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  title      TEXT NOT NULL CHECK (length(btrim(title)) BETWEEN 3 AND 120),
  format     TEXT NOT NULL CHECK (format IN ('tam_lgs', 'sayisal', 'sozel', 'mini_karma')),
  starts_at  TIMESTAMPTZ NOT NULL,
  ends_at    TIMESTAMPTZ NOT NULL,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (ends_at > starts_at)
);
CREATE INDEX IF NOT EXISTS idx_school_exams_school ON public.school_exams(school_id);

CREATE TABLE IF NOT EXISTS public.school_exam_classes (
  exam_id  UUID NOT NULL REFERENCES public.school_exams(id) ON DELETE CASCADE,
  class_id UUID NOT NULL REFERENCES public.school_classes(id) ON DELETE CASCADE,
  PRIMARY KEY (exam_id, class_id)
);

CREATE TABLE IF NOT EXISTS public.school_announcements (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id   UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  class_id    UUID REFERENCES public.school_classes(id) ON DELETE CASCADE, -- boşsa tüm okul
  title       TEXT NOT NULL CHECK (length(btrim(title)) BETWEEN 2 AND 120),
  body        TEXT NOT NULL CHECK (length(btrim(body)) BETWEEN 1 AND 2000),
  author_id   UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  author_name TEXT NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_school_announcements_school ON public.school_announcements(school_id);

CREATE TABLE IF NOT EXISTS public.school_sent_reports (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id   UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  class_id    UUID REFERENCES public.school_classes(id) ON DELETE SET NULL,
  class_name  TEXT NOT NULL,
  note        TEXT CHECK (length(note) <= 2000),
  snapshot    JSONB NOT NULL,
  author_id   UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  author_name TEXT NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  read_at     TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_school_sent_reports_school ON public.school_sent_reports(school_id);

-- Okuldan ayrılan öğrenci, daha önce iletilmiş raporlardan da silinir.
CREATE OR REPLACE FUNCTION public.school_forget_student()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  UPDATE public.school_sent_reports r
  SET snapshot = jsonb_set(r.snapshot, '{students}', coalesce(
    (SELECT jsonb_agg(e) FROM jsonb_array_elements(r.snapshot->'students') e
      WHERE e->>'record_id' <> OLD.id::text), '[]'::jsonb))
  WHERE r.school_id = OLD.school_id
    AND r.snapshot->'students' @> jsonb_build_array(jsonb_build_object('record_id', OLD.id));
  RETURN OLD;
END $$;
DROP TRIGGER IF EXISTS school_forget_student ON public.school_students;
CREATE TRIGGER school_forget_student AFTER DELETE ON public.school_students
  FOR EACH ROW EXECUTE FUNCTION public.school_forget_student();

-- ── İç yardımcılar (dışarıdan çağrılamaz) ───────────────────

CREATE OR REPLACE FUNCTION public.school_assert_class(p_class UUID)
RETURNS public.school_classes LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE c public.school_classes;
BEGIN
  IF p_class IS NULL OR NOT public.school_can_view_class(p_class) THEN
    RAISE EXCEPTION 'Bu sınıf için yetkiniz yok' USING ERRCODE = '42501';
  END IF;
  SELECT * INTO c FROM public.school_classes WHERE id = p_class;
  IF NOT EXISTS (SELECT 1 FROM public.schools WHERE id = c.school_id AND is_active AND expires_at > now()) THEN
    RAISE EXCEPTION 'Okul lisansı aktif değil; panel salt okunur';
  END IF;
  RETURN c;
END $$;

CREATE OR REPLACE FUNCTION public.school_author_name(p_school UUID)
RETURNS TEXT LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT coalesce((SELECT display_name FROM public.school_members
    WHERE school_id = p_school AND user_id = auth.uid()), 'LGS Rota');
$$;

CREATE OR REPLACE FUNCTION public.school_answered_count(p_answers JSONB)
RETURNS INTEGER LANGUAGE sql IMMUTABLE SET search_path = '' AS $$
  SELECT CASE WHEN jsonb_typeof(p_answers) = 'array' THEN
    (SELECT count(*)::int FROM jsonb_array_elements(p_answers) e WHERE e->>'selectedOption' IS NOT NULL)
  ELSE 0 END;
$$;

-- Ödev ilerlemesi doğrudan çözülen testlerden hesaplanır.
CREATE OR REPLACE FUNCTION public.school_assignment_result(p_assignment UUID, p_student UUID)
RETURNS TABLE (answered INTEGER, correct INTEGER, done_at TIMESTAMPTZ)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  WITH a AS (SELECT * FROM public.school_assignments WHERE id = p_assignment),
  s AS (
    SELECT q.completed_at, public.school_answered_count(q.answers) AS n, coalesce(q.score, 0) AS score, a.target, a.question_ids,
           row_number() OVER (ORDER BY q.completed_at) AS rn
    FROM public.quiz_sessions q, a
    WHERE q.student_id = p_student AND q.completed_at >= a.created_at
      AND public.school_answered_count(q.answers) > 0
      AND (q.topic_id::text = a.topic_id
        -- ortak testte soruların en az %80'i; sonradan yayından kalkan sorular ödevi kilitlemesin
        OR (q.question_ids::text[] <@ a.question_ids AND cardinality(q.question_ids) >= 0.8 * cardinality(a.question_ids)))
  ),
  used AS ( -- ortak testte yalnızca ilk çözüm sayılır
    SELECT *, sum(n) OVER (ORDER BY completed_at, rn) AS running FROM s WHERE question_ids IS NULL OR rn = 1
  )
  SELECT coalesce(sum(n), 0)::int, coalesce(sum(score), 0)::int,
         min(completed_at) FILTER (WHERE question_ids IS NOT NULL OR running >= target)
  FROM used;
$$;

-- Denemede öğrencinin süre içindeki ilk sonucu geçerlidir.
CREATE OR REPLACE FUNCTION public.school_exam_rows(p_exam UUID)
RETURNS TABLE (record_id UUID, class_id UUID, student_id UUID, full_name TEXT, class_name TEXT, attempt_id UUID,
               correct INTEGER, wrong INTEGER, empty INTEGER, net NUMERIC, rank BIGINT)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT x.id, x.class_id, x.student_id, x.full_name, c.name, r.attempt_id,
         r.correct, r.wrong, r.empty, r.net_score::numeric,
         CASE WHEN r.attempt_id IS NOT NULL THEN rank() OVER (ORDER BY r.net_score DESC NULLS LAST) END
  FROM public.school_exams e
  JOIN public.school_exam_classes ec ON ec.exam_id = e.id
  JOIN public.school_classes c ON c.id = ec.class_id
  JOIN public.school_students x ON x.class_id = ec.class_id AND x.student_id IS NOT NULL
  LEFT JOIN LATERAL (
    SELECT er.* FROM public.exam_results er
    WHERE er.exam_definition_id::text = e.id::text AND er.student_id = x.student_id
      AND er.created_at BETWEEN e.starts_at AND e.ends_at + interval '4 hours'
    ORDER BY er.created_at LIMIT 1) r ON true
  WHERE e.id = p_exam;
$$;

-- Yalnızca akademik veriler. E-posta, veli iletişimi, PIN, ayarlar ve lisans bilgisi bilerek dışarıda.
CREATE OR REPLACE FUNCTION public.school_student_data(p_student UUID)
RETURNS JSONB LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT jsonb_build_object(
    'grade', st.grade, 'xp', st.xp, 'level', st.level, 'streak', st.streak, 'last_active_at', st.last_active_at,
    'achievements', (SELECT count(*) FROM public.student_achievements a WHERE a.student_id = st.id),
    'totals', (SELECT jsonb_build_object('quizzes', count(*),
        'answered', coalesce(sum(public.school_answered_count(q.answers)), 0), 'correct', coalesce(sum(q.score), 0),
        'seconds', coalesce(sum(extract(epoch FROM q.completed_at - q.started_at)), 0)::bigint)
      FROM public.quiz_sessions q WHERE q.student_id = st.id AND q.completed_at IS NOT NULL),
    'daily', (SELECT coalesce(jsonb_agg(d ORDER BY d.day), '[]') FROM (
        SELECT (q.completed_at AT TIME ZONE 'Europe/Istanbul')::date AS day,
               sum(public.school_answered_count(q.answers)) AS answered, sum(q.score) AS correct
        FROM public.quiz_sessions q WHERE q.student_id = st.id AND q.completed_at > now() - interval '30 days' GROUP BY 1) d),
    'topics', (SELECT coalesce(jsonb_agg(t ORDER BY t.score), '[]') FROM (
        SELECT m.topic_id, coalesce(tp.name, m.topic_id::text) AS topic_name, m.subject_code, round(m.score::numeric, 1) AS score,
               m.total_attempts, m.correct_attempts, m.last_studied_at
        FROM public.topic_mastery m LEFT JOIN public.topics tp ON tp.id::text = m.topic_id::text
        WHERE m.student_id = st.id) t),
    'exams', (SELECT coalesce(jsonb_agg(e ORDER BY e.created_at DESC), '[]') FROM (
        SELECT r.id, coalesce(d.title, 'Deneme') AS title, r.correct, r.wrong, r.empty, r.net_score, r.subject_results, r.created_at
        FROM public.exam_results r LEFT JOIN public.exam_definitions d ON d.id::text = r.exam_definition_id::text
        WHERE r.student_id = st.id) e),
    'quizzes', (SELECT coalesce(jsonb_agg(z ORDER BY z.completed_at DESC), '[]') FROM (
        SELECT q.id, q.mode, q.subject_code, tp.name AS topic_name, q.completed_at,
               public.school_answered_count(q.answers) AS answered, q.score AS correct
        FROM public.quiz_sessions q LEFT JOIN public.topics tp ON tp.id::text = q.topic_id::text
        WHERE q.student_id = st.id AND q.completed_at IS NOT NULL ORDER BY q.completed_at DESC LIMIT 200) z),
    'mistakes', (SELECT coalesce(jsonb_agg(w ORDER BY w.last_encountered_at DESC), '[]') FROM (
        SELECT m.id, m.question_id, m.subject_code, coalesce(tp.name, m.topic_id::text) AS topic_name, m.type, m.review_count, m.is_solved,
               m.last_encountered_at, qs.content_text, qs.correct_answer
        FROM public.mistake_records m
        LEFT JOIN public.topics tp ON tp.id::text = m.topic_id::text
        LEFT JOIN public.questions qs ON qs.id::text = m.question_id::text
        WHERE m.student_id = st.id ORDER BY m.last_encountered_at DESC LIMIT 300) w))
  FROM public.students st WHERE st.id = p_student;
$$;

-- ── 1. Ödev ─────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.school_topic_options(p_grade INTEGER)
RETURNS TABLE (topic_id TEXT, topic_name TEXT, subject_code TEXT, question_count BIGINT)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT t.id::text, t.name, s.code, count(*)
  FROM public.subjects s
  JOIN public.units u ON u.subject_id = s.id
  JOIN public.topics t ON t.unit_id = u.id
  JOIN public.questions q ON q.topic_id::text = t.id::text
  WHERE s.grade = p_grade
  GROUP BY t.id, t.name, s.code, s."order", u."order", t."order"
  ORDER BY s."order", u."order", t."order";
$$;

CREATE OR REPLACE FUNCTION public.school_create_assignment(
  p_class UUID, p_title TEXT, p_topic TEXT, p_question_ids TEXT[], p_target INTEGER, p_due TIMESTAMPTZ)
RETURNS UUID LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_id UUID; v_ids TEXT[];
BEGIN
  PERFORM public.school_assert_class(p_class);
  IF p_due IS NULL OR p_due <= now() THEN RAISE EXCEPTION 'Son tarih ileride olmalı'; END IF;
  IF p_question_ids IS NOT NULL THEN
    SELECT array_agg(q.id::text) INTO v_ids FROM public.questions q WHERE q.id::text = ANY (p_question_ids);
    IF coalesce(cardinality(v_ids), 0) NOT BETWEEN 1 AND 40 THEN
      RAISE EXCEPTION 'Ortak test 1 ile 40 soru arasında olmalı';
    END IF;
  ELSIF NOT EXISTS (SELECT 1 FROM public.topics t WHERE t.id::text = p_topic) THEN
    RAISE EXCEPTION 'Konu bulunamadı';
  END IF;
  INSERT INTO public.school_assignments (class_id, title, topic_id, question_ids, target, due_at, created_by)
  VALUES (p_class, btrim(p_title), CASE WHEN v_ids IS NULL THEN p_topic END, v_ids,
          coalesce(cardinality(v_ids), p_target), p_due, auth.uid())
  RETURNING id INTO v_id;
  RETURN v_id;
END $$;

CREATE OR REPLACE FUNCTION public.school_class_assignments(p_class UUID)
RETURNS TABLE (id UUID, title TEXT, topic_name TEXT, is_test BOOLEAN, target INTEGER, due_at TIMESTAMPTZ,
               created_at TIMESTAMPTZ, student_count BIGINT, done_count BIGINT)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT a.id, a.title, tp.name, a.question_ids IS NOT NULL, a.target, a.due_at, a.created_at,
         count(x.id), count(r.done_at)
  FROM public.school_assignments a
  LEFT JOIN public.topics tp ON tp.id::text = a.topic_id
  LEFT JOIN public.school_students x ON x.class_id = a.class_id AND x.student_id IS NOT NULL
  LEFT JOIN LATERAL public.school_assignment_result(a.id, x.student_id) r ON true
  WHERE a.class_id = p_class AND public.school_can_view_class(p_class)
  GROUP BY a.id, tp.name ORDER BY a.due_at DESC;
$$;

CREATE OR REPLACE FUNCTION public.school_assignment_progress(p_assignment UUID)
RETURNS TABLE (record_id UUID, full_name TEXT, answered INTEGER, correct INTEGER, done_at TIMESTAMPTZ, is_late BOOLEAN)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT x.id, x.full_name, r.answered, r.correct, r.done_at, coalesce(r.done_at > a.due_at, false)
  FROM public.school_assignments a
  JOIN public.school_students x ON x.class_id = a.class_id AND x.student_id IS NOT NULL
  CROSS JOIN LATERAL public.school_assignment_result(a.id, x.student_id) r
  WHERE a.id = p_assignment AND public.school_can_view_class(a.class_id)
  ORDER BY r.done_at NULLS LAST, x.full_name;
$$;

CREATE OR REPLACE FUNCTION public.school_delete_assignment(p_assignment UUID)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  DELETE FROM public.school_assignments a WHERE a.id = p_assignment AND public.school_can_view_class(a.class_id);
  IF NOT FOUND THEN RAISE EXCEPTION 'Ödev bulunamadı veya yetkiniz yok' USING ERRCODE = '42501'; END IF;
END $$;

-- ── 2. Okul denemesi ────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.school_create_exam(
  p_school UUID, p_classes UUID[], p_title TEXT, p_format TEXT, p_starts TIMESTAMPTZ, p_ends TIMESTAMPTZ)
RETURNS UUID LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_id UUID; v_class UUID; c public.school_classes;
BEGIN
  IF coalesce(cardinality(p_classes), 0) = 0 THEN RAISE EXCEPTION 'En az bir sınıf seçin'; END IF;
  IF p_ends IS NULL OR p_ends <= now() THEN RAISE EXCEPTION 'Bitiş zamanı ileride olmalı'; END IF;
  INSERT INTO public.school_exams (school_id, title, format, starts_at, ends_at, created_by)
  VALUES (p_school, btrim(p_title), p_format, p_starts, p_ends, auth.uid()) RETURNING id INTO v_id;
  FOREACH v_class IN ARRAY p_classes LOOP
    c := public.school_assert_class(v_class);
    IF c.school_id IS DISTINCT FROM p_school THEN
      RAISE EXCEPTION 'Bu sınıf için yetkiniz yok' USING ERRCODE = '42501';
    END IF;
    INSERT INTO public.school_exam_classes VALUES (v_id, v_class) ON CONFLICT DO NOTHING;
  END LOOP;
  RETURN v_id;
END $$;

CREATE OR REPLACE FUNCTION public.school_exams_list(p_school UUID)
RETURNS TABLE (id UUID, title TEXT, format TEXT, starts_at TIMESTAMPTZ, ends_at TIMESTAMPTZ,
               class_names TEXT, student_count BIGINT, done_count BIGINT, can_delete BOOLEAN)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT e.id, e.title, e.format, e.starts_at, e.ends_at,
    (SELECT string_agg(c.name, ', ' ORDER BY c.name) FROM public.school_exam_classes ec
      JOIN public.school_classes c ON c.id = ec.class_id WHERE ec.exam_id = e.id),
    (SELECT count(*) FROM public.school_exam_rows(e.id)),
    (SELECT count(r.attempt_id) FROM public.school_exam_rows(e.id) r),
    public.school_can_manage(p_school) OR e.created_by = auth.uid()
  FROM public.school_exams e
  WHERE e.school_id = p_school AND EXISTS (
    SELECT 1 FROM public.school_exam_classes ec WHERE ec.exam_id = e.id AND public.school_can_view_class(ec.class_id))
  ORDER BY e.starts_at DESC;
$$;

-- Sıra tüm katılanlara göredir; öğretmen yalnızca kendi sınıflarının satırlarını görür.
CREATE OR REPLACE FUNCTION public.school_exam_results(p_exam UUID)
RETURNS TABLE (record_id UUID, full_name TEXT, class_name TEXT, correct INTEGER, wrong INTEGER,
               empty INTEGER, net NUMERIC, rank BIGINT)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT r.record_id, r.full_name, r.class_name, r.correct, r.wrong, r.empty, r.net, r.rank
  FROM public.school_exam_rows(p_exam) r
  WHERE public.school_can_view_class(r.class_id)
  ORDER BY r.rank NULLS LAST, r.full_name;
$$;

CREATE OR REPLACE FUNCTION public.school_delete_exam(p_exam UUID)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  DELETE FROM public.school_exams e WHERE e.id = p_exam AND (public.school_can_manage(e.school_id)
    OR (e.created_by = auth.uid() AND public.school_is_member(e.school_id)));
  IF NOT FOUND THEN RAISE EXCEPTION 'Deneme bulunamadı veya yetkiniz yok' USING ERRCODE = '42501'; END IF;
END $$;

-- Sınav tanımı ilk başlatmada oluşur; sorular sınav saatinden önce kimliğinden tahmin edilemez.
CREATE OR REPLACE FUNCTION public.school_exam_start(p_exam UUID, p_student UUID)
RETURNS TABLE (id UUID, title TEXT, format TEXT)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE e public.school_exams;
BEGIN
  SELECT ex.* INTO e FROM public.school_exams ex
  JOIN public.schools s ON s.id = ex.school_id AND s.is_active AND s.expires_at > now()
  JOIN public.school_exam_classes ec ON ec.exam_id = ex.id
  JOIN public.school_students x ON x.class_id = ec.class_id AND x.student_id = p_student
  JOIN public.students st ON st.id = x.student_id AND st.user_id = auth.uid()
  WHERE ex.id = p_exam;
  IF NOT FOUND THEN RAISE EXCEPTION 'Bu deneme size açık değil' USING ERRCODE = '42501'; END IF;
  IF now() < e.starts_at THEN RAISE EXCEPTION 'Deneme henüz başlamadı'; END IF;
  IF now() > e.ends_at THEN RAISE EXCEPTION 'Denemenin süresi doldu'; END IF;
  IF EXISTS (SELECT 1 FROM public.exam_results r WHERE r.exam_definition_id::text = e.id::text AND r.student_id = p_student) THEN
    RAISE EXCEPTION 'Bu denemeyi zaten tamamladınız';
  END IF;
  INSERT INTO public.exam_definitions (id, type, title, is_active) VALUES (e.id, 'school_exam', e.title, false)
  ON CONFLICT DO NOTHING;
  RETURN QUERY SELECT e.id, e.title, e.format;
END $$;

-- ── 4. Duyuru ───────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.school_announce(p_school UUID, p_class UUID, p_title TEXT, p_body TEXT)
RETURNS UUID LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_id UUID; c public.school_classes;
BEGIN
  IF p_class IS NULL THEN
    PERFORM public.school_assert_writable(p_school);
  ELSE
    c := public.school_assert_class(p_class);
    IF c.school_id IS DISTINCT FROM p_school THEN
      RAISE EXCEPTION 'Bu sınıf için yetkiniz yok' USING ERRCODE = '42501';
    END IF;
  END IF;
  INSERT INTO public.school_announcements (school_id, class_id, title, body, author_id, author_name)
  VALUES (p_school, p_class, btrim(p_title), btrim(p_body), auth.uid(), public.school_author_name(p_school))
  RETURNING id INTO v_id;
  RETURN v_id;
END $$;

CREATE OR REPLACE FUNCTION public.school_announcements_list(p_school UUID)
RETURNS TABLE (id UUID, class_name TEXT, title TEXT, body TEXT, author_name TEXT, created_at TIMESTAMPTZ, can_delete BOOLEAN)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT a.id, c.name, a.title, a.body, a.author_name, a.created_at,
         public.school_can_manage(p_school) OR a.author_id = auth.uid()
  FROM public.school_announcements a LEFT JOIN public.school_classes c ON c.id = a.class_id
  WHERE a.school_id = p_school
    AND CASE WHEN a.class_id IS NULL THEN public.school_is_member(p_school) ELSE public.school_can_view_class(a.class_id) END
  ORDER BY a.created_at DESC LIMIT 100;
$$;

CREATE OR REPLACE FUNCTION public.school_delete_announcement(p_announcement UUID)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  DELETE FROM public.school_announcements a WHERE a.id = p_announcement
    AND (public.school_can_manage(a.school_id) OR (a.author_id = auth.uid() AND public.school_is_member(a.school_id)));
  IF NOT FOUND THEN RAISE EXCEPTION 'Duyuru bulunamadı veya yetkiniz yok' USING ERRCODE = '42501'; END IF;
END $$;

-- ── 5. Sınıf karşılaştırması (yönetici) ─────────────────────

CREATE OR REPLACE FUNCTION public.school_class_comparison(p_school UUID)
RETURNS TABLE (class_id UUID, class_name TEXT, students BIGINT, joined BIGINT, active_7d BIGINT,
               quizzes_30d BIGINT, avg_net NUMERIC, mastery_avg NUMERIC, assignment_done_pct NUMERIC)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT c.id, c.name,
    (SELECT count(*) FROM public.school_students x WHERE x.class_id = c.id),
    (SELECT count(x.student_id) FROM public.school_students x WHERE x.class_id = c.id),
    (SELECT count(*) FROM public.school_students x JOIN public.students st ON st.id = x.student_id
      WHERE x.class_id = c.id AND st.last_active_at > now() - interval '7 days'),
    (SELECT count(*) FROM public.school_students x JOIN public.quiz_sessions q ON q.student_id = x.student_id
      WHERE x.class_id = c.id AND q.completed_at > now() - interval '30 days'),
    (SELECT round(avg(r.net_score), 2) FROM public.school_students x JOIN public.exam_results r ON r.student_id = x.student_id
      WHERE x.class_id = c.id),
    (SELECT round(avg(m.score), 1) FROM public.school_students x JOIN public.topic_mastery m ON m.student_id = x.student_id
      WHERE x.class_id = c.id),
    (SELECT round(100.0 * sum(a.done_count) / nullif(sum(a.student_count), 0)) FROM public.school_class_assignments(c.id) a)
  FROM public.school_classes c
  WHERE c.school_id = p_school AND public.school_can_manage(p_school)
  ORDER BY c.name;
$$;

-- ── 6. Öğrencinin tüm akademik verisi ───────────────────────

CREATE OR REPLACE FUNCTION public.school_student_detail(p_record UUID)
RETURNS JSONB LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
DECLARE x public.school_students;
BEGIN
  SELECT * INTO x FROM public.school_students r WHERE r.id = p_record AND public.school_can_view_class(r.class_id);
  IF NOT FOUND THEN RAISE EXCEPTION 'Öğrenci bulunamadı veya yetkiniz yok' USING ERRCODE = '42501'; END IF;
  IF x.student_id IS NULL THEN RAISE EXCEPTION 'Öğrenci henüz katılmadı'; END IF;
  IF x.consent_version < 2 THEN
    RAISE EXCEPTION 'Ayrıntılı veriler için öğrencinin Okulum sayfasından veli onayını yenilemesi gerekiyor';
  END IF;
  RETURN public.school_student_data(x.student_id) || jsonb_build_object('full_name', x.full_name,
    'assignments', (SELECT coalesce(jsonb_agg(jsonb_build_object('id', a.id, 'title', a.title, 'due_at', a.due_at, 'target', a.target,
        'answered', r.answered, 'correct', r.correct, 'done_at', r.done_at) ORDER BY a.due_at DESC), '[]')
      FROM public.school_assignments a CROSS JOIN LATERAL public.school_assignment_result(a.id, x.student_id) r
      WHERE a.class_id = x.class_id));
END $$;

-- ── 7. Yöneticiye sınıf raporu iletme ───────────────────────

CREATE OR REPLACE FUNCTION public.school_send_class_report(p_class UUID, p_note TEXT)
RETURNS UUID LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE c public.school_classes; v_id UUID;
BEGIN
  c := public.school_assert_class(p_class);
  INSERT INTO public.school_sent_reports (school_id, class_id, class_name, note, author_id, author_name, snapshot)
  VALUES (c.school_id, c.id, c.name, nullif(btrim(p_note), ''), auth.uid(), public.school_author_name(c.school_id),
    jsonb_build_object(
      'students', (SELECT coalesce(jsonb_agg(r), '[]') FROM public.school_class_report(p_class) r),
      'weak_topics', (SELECT coalesce(jsonb_agg(w), '[]') FROM public.school_class_weak_topics(p_class) w),
      'assignments', (SELECT coalesce(jsonb_agg(a), '[]') FROM public.school_class_assignments(p_class) a)))
  RETURNING id INTO v_id;
  RETURN v_id;
END $$;

CREATE OR REPLACE FUNCTION public.school_reports_inbox(p_school UUID)
RETURNS TABLE (id UUID, class_name TEXT, note TEXT, author_name TEXT, created_at TIMESTAMPTZ, read_at TIMESTAMPTZ, snapshot JSONB)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT r.id, r.class_name, r.note, r.author_name, r.created_at, r.read_at, r.snapshot
  FROM public.school_sent_reports r
  WHERE r.school_id = p_school AND public.school_can_manage(p_school)
  ORDER BY r.created_at DESC LIMIT 50;
$$;

CREATE OR REPLACE FUNCTION public.school_mark_report_read(p_report UUID)
RETURNS VOID LANGUAGE sql SECURITY DEFINER SET search_path = '' AS $$
  UPDATE public.school_sent_reports r SET read_at = coalesce(r.read_at, now())
  WHERE r.id = p_report AND public.school_can_manage(r.school_id);
$$;

CREATE OR REPLACE FUNCTION public.school_delete_report(p_report UUID)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  DELETE FROM public.school_sent_reports r WHERE r.id = p_report AND public.school_can_manage(r.school_id);
  IF NOT FOUND THEN RAISE EXCEPTION 'Rapor bulunamadı veya yetkiniz yok' USING ERRCODE = '42501'; END IF;
END $$;

-- ── Öğrenci tarafı ──────────────────────────────────────────

-- school_module.sql'deki sürümün aynısı; yeni katılımlar geniş onay metniyle (2) kaydedilir.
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
  UPDATE public.school_students x SET student_id = p_student, guardian_consent_at = now(), consent_version = 2,
    joined_at = now(), join_code = NULL, code_expires_at = NULL
  FROM public.schools s
  WHERE x.join_code = upper(btrim(p_code)) AND x.student_id IS NULL AND x.code_expires_at > now()
    AND s.id = x.school_id AND s.is_active AND s.expires_at > now();
  IF NOT FOUND THEN RAISE EXCEPTION 'Öğrenci kodu geçersiz veya süresi dolmuş'; END IF;
END $$;

CREATE OR REPLACE FUNCTION public.school_renew_consent(p_student UUID)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  UPDATE public.school_students x SET guardian_consent_at = now(), consent_version = 2
  FROM public.students st WHERE x.student_id = p_student AND st.id = p_student AND st.user_id = auth.uid();
  IF NOT FOUND THEN RAISE EXCEPTION 'Okul kaydı bulunamadı' USING ERRCODE = '42501'; END IF;
END $$;

-- Öğrencinin ödev, deneme ve duyuruları; okula bağlı değilse NULL.
CREATE OR REPLACE FUNCTION public.school_student_home(p_student UUID)
RETURNS JSONB LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT jsonb_build_object(
    'needs_consent', x.consent_version < 2,
    'assignments', (SELECT coalesce(jsonb_agg(jsonb_build_object('id', a.id, 'title', a.title, 'topic_id', a.topic_id,
        'topic_name', tp.name, 'question_ids', a.question_ids, 'target', a.target, 'due_at', a.due_at,
        'answered', r.answered, 'correct', r.correct, 'done_at', r.done_at) ORDER BY a.due_at DESC), '[]')
      FROM public.school_assignments a LEFT JOIN public.topics tp ON tp.id::text = a.topic_id
      CROSS JOIN LATERAL public.school_assignment_result(a.id, x.student_id) r
      WHERE a.class_id = x.class_id AND a.due_at > now() - interval '30 days'),
    'exams', (SELECT coalesce(jsonb_agg(jsonb_build_object('id', e.id, 'title', e.title, 'format', e.format,
        'starts_at', e.starts_at, 'ends_at', e.ends_at, 'attempt_id', r.attempt_id, 'net', r.net,
        -- sıra, herkes bitirebilsin diye süre dolunca açıklanır
        'rank', CASE WHEN now() > e.ends_at THEN r.rank END,
        'participants', CASE WHEN now() > e.ends_at THEN (SELECT count(z.attempt_id) FROM public.school_exam_rows(e.id) z) END
        ) ORDER BY e.starts_at DESC), '[]')
      FROM public.school_exams e JOIN public.school_exam_classes ec ON ec.exam_id = e.id AND ec.class_id = x.class_id
      LEFT JOIN LATERAL public.school_exam_rows(e.id) r ON r.record_id = x.id
      WHERE e.ends_at > now() - interval '60 days'),
    'announcements', (SELECT coalesce(jsonb_agg(n ORDER BY n.created_at DESC), '[]') FROM (
        SELECT n.id, n.title, n.body, n.author_name, n.created_at FROM public.school_announcements n
        WHERE n.school_id = x.school_id AND (n.class_id IS NULL OR n.class_id = x.class_id)
        ORDER BY n.created_at DESC LIMIT 30) n))
  FROM public.school_students x
  JOIN public.students st ON st.id = x.student_id AND st.user_id = auth.uid()
  WHERE x.student_id = p_student;
$$;

-- ── Erişim ──────────────────────────────────────────────────

ALTER TABLE public.school_assignments   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.school_exams         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.school_exam_classes  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.school_announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.school_sent_reports  ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.school_assignments, public.school_exams, public.school_exam_classes,
  public.school_announcements, public.school_sent_reports FROM PUBLIC, anon, authenticated;

DO $$
DECLARE f RECORD;
BEGIN
  FOR f IN
    SELECT p.oid::regprocedure AS sig, p.proname FROM pg_proc p
    WHERE p.pronamespace = 'public'::regnamespace AND p.proname IN (
      'school_forget_student','school_assert_class','school_author_name','school_answered_count',
      'school_assignment_result','school_exam_rows','school_student_data',
      'school_topic_options','school_create_assignment','school_class_assignments','school_assignment_progress',
      'school_delete_assignment','school_create_exam','school_exams_list','school_exam_results','school_delete_exam',
      'school_exam_start','school_announce','school_announcements_list','school_delete_announcement',
      'school_class_comparison','school_student_detail','school_send_class_report','school_reports_inbox',
      'school_mark_report_read','school_delete_report','school_join','school_renew_consent','school_student_home')
  LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon, authenticated', f.sig);
    IF f.proname NOT IN ('school_forget_student','school_assert_class','school_author_name','school_answered_count',
                         'school_assignment_result','school_exam_rows','school_student_data') THEN
      EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO authenticated', f.sig);
    END IF;
  END LOOP;
END $$;

COMMIT;
