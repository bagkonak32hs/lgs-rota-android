-- ============================================================
-- LGS ROTA — Okul modülü 6: canlı sınav
-- Ön koşul: school_module.sql, _2, _3, _4. Yalnızca ekler; tekrar çalıştırılabilir.
-- Süreyi sunucu tutar. Doğru cevaplar, sınav HERKES için bitmeden öğrenciye gönderilmez.
-- Tablolara doğrudan erişim yoktur; her şey fonksiyonlardan geçer.
-- ============================================================

BEGIN;

-- ── Tablolar ────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.school_live_exams (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id        UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  title            TEXT NOT NULL CHECK (length(btrim(title)) BETWEEN 3 AND 120),
  duration_minutes INTEGER NOT NULL CHECK (duration_minutes BETWEEN 5 AND 300),
  shuffle          BOOLEAN NOT NULL DEFAULT true,
  planned_at       TIMESTAMPTZ, -- yalnızca bilgi; sınavı öğretmen başlatır
  started_at       TIMESTAMPTZ,
  finished_at      TIMESTAMPTZ,
  created_by       UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  author_name      TEXT NOT NULL,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_school_live_exams_school ON public.school_live_exams(school_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.school_live_classes (
  exam_id  UUID NOT NULL REFERENCES public.school_live_exams(id) ON DELETE CASCADE,
  class_id UUID NOT NULL REFERENCES public.school_classes(id) ON DELETE CASCADE,
  PRIMARY KEY (exam_id, class_id)
);
CREATE INDEX IF NOT EXISTS idx_school_live_classes_class ON public.school_live_classes(class_id);

-- Sorular kopyalanır: kaynak soru sonradan değişse veya silinse de sınav ve sonuçları bozulmaz.
CREATE TABLE IF NOT EXISTS public.school_live_questions (
  exam_id        UUID NOT NULL REFERENCES public.school_live_exams(id) ON DELETE CASCADE,
  pos            INTEGER NOT NULL,
  subject_code   TEXT NOT NULL,
  topic          TEXT,
  body           TEXT NOT NULL,
  image_path     TEXT,
  image_width    INTEGER NOT NULL DEFAULT 100,
  image_position TEXT NOT NULL DEFAULT 'bottom',
  table_data     JSONB,
  options        JSONB NOT NULL,
  correct        INTEGER NOT NULL,
  solution       TEXT,
  PRIMARY KEY (exam_id, pos)
);
CREATE INDEX IF NOT EXISTS idx_school_live_questions_image ON public.school_live_questions(image_path) WHERE image_path IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.school_live_entries (
  exam_id       UUID NOT NULL REFERENCES public.school_live_exams(id) ON DELETE CASCADE,
  student_id    UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  joined_at     TIMESTAMPTZ, -- sınava girmeden ek süre tanımlanabilir
  last_seen_at  TIMESTAMPTZ,
  current_pos   INTEGER,
  answers       INTEGER[],   -- soru sırasıyla seçilen şık, boşsa NULL
  extra_minutes INTEGER NOT NULL DEFAULT 0 CHECK (extra_minutes BETWEEN 0 AND 120),
  left_count    INTEGER NOT NULL DEFAULT 0,
  submitted_at  TIMESTAMPTZ,
  PRIMARY KEY (exam_id, student_id)
);
CREATE INDEX IF NOT EXISTS idx_school_live_entries_student ON public.school_live_entries(student_id);

-- ── İç yardımcılar (dışarıdan çağrılamaz) ───────────────────

-- Sınavın herkes için bittiği an: en uzun ek süre dahil, öğretmen bitirdiyse o an
CREATE OR REPLACE FUNCTION public.school_live_end(p_exam UUID)
RETURNS TIMESTAMPTZ LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT CASE WHEN e.started_at IS NOT NULL THEN least(e.finished_at, e.started_at + make_interval(mins => e.duration_minutes
    + coalesce((SELECT max(n.extra_minutes) FROM public.school_live_entries n WHERE n.exam_id = e.id), 0))) END
  FROM public.school_live_exams e WHERE e.id = p_exam;
$$;

-- Yolda kalan son cevaplar için 15 saniye beklenir, sonuçlar ondan sonra açılır.
CREATE OR REPLACE FUNCTION public.school_live_is_over(p_exam UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT coalesce(now() > public.school_live_end(p_exam) + interval '15 seconds', false);
$$;

CREATE OR REPLACE FUNCTION public.school_live_can_view(p_exam UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT EXISTS (SELECT 1 FROM public.school_live_classes c WHERE c.exam_id = p_exam AND public.school_can_view_class(c.class_id));
$$;

-- Başlatma, bitirme, ek süre, silme: okul yöneticisi veya sınavı açan öğretmen
CREATE OR REPLACE FUNCTION public.school_live_can_control(p_exam UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT EXISTS (SELECT 1 FROM public.school_live_exams e WHERE e.id = p_exam AND (public.school_can_manage(e.school_id)
    OR (e.created_by = auth.uid() AND public.school_is_member(e.school_id))));
$$;

CREATE OR REPLACE FUNCTION public.school_live_assert_control(p_exam UUID)
RETURNS public.school_live_exams LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE e public.school_live_exams;
BEGIN
  IF p_exam IS NULL OR NOT public.school_live_can_control(p_exam) THEN
    RAISE EXCEPTION 'Sınav bulunamadı veya yetkiniz yok' USING ERRCODE = '42501';
  END IF;
  SELECT * INTO e FROM public.school_live_exams WHERE id = p_exam FOR UPDATE;
  RETURN e;
END $$;

CREATE OR REPLACE FUNCTION public.school_student_has_live(p_exam UUID, p_student UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.school_live_classes c
    JOIN public.school_students x ON x.class_id = c.class_id AND x.student_id = p_student
    JOIN public.students st ON st.id = x.student_id AND st.user_id = auth.uid()
    JOIN public.schools s ON s.id = x.school_id AND s.is_active AND s.expires_at > now()
    WHERE c.exam_id = p_exam);
$$;

-- Öğrencinin gördüğü durum. Zamanlar milisaniye: cihaz saati yanlış olsa da "now" farkıyla doğru sayılır.
CREATE OR REPLACE FUNCTION public.school_live_student_state(p_exam UUID, p_student UUID)
RETURNS JSONB LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT jsonb_build_object(
    'now', floor(extract(epoch FROM clock_timestamp()) * 1000),
    'starts_at', floor(extract(epoch FROM e.started_at) * 1000),
    'ends_at', floor(extract(epoch FROM CASE WHEN e.started_at IS NOT NULL THEN
      least(e.finished_at, e.started_at + make_interval(mins => e.duration_minutes + coalesce(n.extra_minutes, 0))) END) * 1000),
    'finished', e.finished_at IS NOT NULL,
    'submitted', n.submitted_at IS NOT NULL,
    'extra_minutes', coalesce(n.extra_minutes, 0),
    'over', public.school_live_is_over(e.id))
  FROM public.school_live_exams e LEFT JOIN public.school_live_entries n ON n.exam_id = e.id AND n.student_id = p_student
  WHERE e.id = p_exam;
$$;

-- Sınavın sınıflarındaki katılmış öğrenciler ve puanları. Net: 3 yanlış 1 doğruyu götürür.
CREATE OR REPLACE FUNCTION public.school_live_rows(p_exam UUID)
RETURNS TABLE (record_id UUID, class_id UUID, student_id UUID, full_name TEXT, class_name TEXT, joined_at TIMESTAMPTZ,
               correct INTEGER, wrong INTEGER, empty INTEGER, net NUMERIC, rank BIGINT)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  WITH r AS (
    SELECT x.id, x.class_id, x.student_id, x.full_name, c.name, n.joined_at, s.ok, s.bad, s.total
    FROM public.school_live_classes lc
    JOIN public.school_classes c ON c.id = lc.class_id
    JOIN public.school_students x ON x.class_id = lc.class_id AND x.student_id IS NOT NULL
    LEFT JOIN public.school_live_entries n ON n.exam_id = lc.exam_id AND n.student_id = x.student_id
    LEFT JOIN LATERAL (
      SELECT (count(*) FILTER (WHERE n.answers[q.pos] = q.correct))::int AS ok,
             (count(*) FILTER (WHERE n.answers[q.pos] <> q.correct))::int AS bad, count(*)::int AS total
      FROM public.school_live_questions q WHERE q.exam_id = p_exam) s ON n.joined_at IS NOT NULL
    WHERE lc.exam_id = p_exam)
  SELECT r.id, r.class_id, r.student_id, r.full_name, r.name, r.joined_at, r.ok, r.bad, r.total - r.ok - r.bad,
         round(r.ok - r.bad / 3.0, 2),
         CASE WHEN r.joined_at IS NOT NULL THEN rank() OVER (ORDER BY r.ok - r.bad / 3.0 DESC NULLS LAST) END
  FROM r;
$$;

-- ── 1. Öğretmen ve yönetici ─────────────────────────────────

-- p_format doluysa LGS soru bankasından rastgele (p_pages: soru kimliği → sınav sayfası görseli), boşsa p_questions ile okulun kendi sorularından
CREATE OR REPLACE FUNCTION public.school_live_create(p_school UUID, p_classes UUID[], p_title TEXT, p_duration INTEGER,
  p_shuffle BOOLEAN, p_planned TIMESTAMPTZ, p_format TEXT, p_questions UUID[], p_pages JSONB)
RETURNS UUID LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_id UUID; v_class UUID; c public.school_classes; v_plan JSONB; v_n INTEGER := coalesce(cardinality(p_questions), 0);
BEGIN
  PERFORM public.school_assert_active_member(p_school);
  IF coalesce(cardinality(p_classes), 0) = 0 THEN RAISE EXCEPTION 'En az bir sınıf seçin'; END IF;
  INSERT INTO public.school_live_exams (school_id, title, duration_minutes, shuffle, planned_at, created_by, author_name)
  VALUES (p_school, btrim(p_title), p_duration, coalesce(p_shuffle, true), p_planned, auth.uid(), public.school_author_name(p_school))
  RETURNING id INTO v_id;
  FOREACH v_class IN ARRAY p_classes LOOP
    c := public.school_assert_class(v_class);
    IF c.school_id IS DISTINCT FROM p_school THEN
      RAISE EXCEPTION 'Bu sınıf için yetkiniz yok' USING ERRCODE = '42501';
    END IF;
    IF p_format IS NOT NULL AND c.grade <> 8 THEN RAISE EXCEPTION 'LGS soru bankası yalnızca 8. sınıflar içindir'; END IF;
    INSERT INTO public.school_live_classes VALUES (v_id, v_class) ON CONFLICT DO NOTHING;
  END LOOP;

  IF p_format IS NULL THEN
    IF v_n NOT BETWEEN 1 AND 100 THEN RAISE EXCEPTION 'Sınav 1 ile 100 soru arasında olmalı'; END IF;
    INSERT INTO public.school_live_questions
    SELECT v_id, o.n, q.subject_code, q.topic, q.body, q.image_path, q.image_width, q.image_position, q.table_data, q.options, q.correct, q.solution
    FROM unnest(p_questions) WITH ORDINALITY o(qid, n) JOIN public.school_questions q ON q.id = o.qid AND q.school_id = p_school;
    IF (SELECT count(*) FROM public.school_live_questions WHERE exam_id = v_id) <> v_n THEN
      RAISE EXCEPTION 'Sorulardan biri bulunamadı. Listeyi yenileyin.';
    END IF;
    RETURN v_id;
  END IF;

  v_plan := CASE p_format
    WHEN 'tam_lgs'    THEN '[["turkce",20],["tarih",10],["din",10],["ingilizce",10],["matematik",20],["fen",20]]'
    WHEN 'sozel'      THEN '[["turkce",20],["tarih",10],["din",10],["ingilizce",10]]'
    WHEN 'sayisal'    THEN '[["matematik",20],["fen",20]]'
    WHEN 'mini_karma' THEN '[["turkce",5],["tarih",2],["din",1],["ingilizce",2],["matematik",5],["fen",5]]' END::jsonb;
  IF v_plan IS NULL THEN RAISE EXCEPTION 'Geçersiz sınav türü'; END IF;
  -- Bankadaki çıkmış soruların metni PDF'ten aktarılırken bozulduğu için asıl sayfa görseli kullanılır; sayfası olmayan soru seçilmez.
  -- Bu soruların bankadaki konu etiketleri güvenilir olmadığından konu boş bırakılır.
  INSERT INTO public.school_live_questions (exam_id, pos, subject_code, body, image_path, image_position, options, correct)
  SELECT v_id, row_number() OVER (ORDER BY z.ord, z.rn), z.subject_code,
         'LGS ' || z.part[1] || ', ' || z.part[2]::int || '. soru', z.page, 'top', '["A","B","C","D"]', strpos('ABCD', z.correct_answer) - 1
  FROM (
    SELECT p.ord, (p.v->>1)::int AS want, q.subject_code, q.correct_answer, p_pages->>(q.id::text) AS page,
           regexp_match(q.id::text, '^lgs([0-9]{4})-(?:say|soz)-[a-z]+-q([0-9]+)$') AS part,
           row_number() OVER (PARTITION BY p.ord ORDER BY random()) AS rn
    FROM jsonb_array_elements(v_plan) WITH ORDINALITY p(v, ord)
    JOIN public.questions q ON q.subject_code = p.v->>0 AND q.grade = 8
    WHERE q.correct_answer IN ('A', 'B', 'C', 'D') AND q.id::text ~ '^lgs[0-9]{4}-(say|soz)-[a-z]+-q[0-9]+$'
      AND p_pages->>(q.id::text) ~ '^/lgs-pages/[0-9]{4}-(sayisal|sozel)-page-[0-9]+[.]jpg$') z
  WHERE z.rn <= z.want;
  IF (SELECT count(*) FROM public.school_live_questions WHERE exam_id = v_id)
     <> (SELECT sum((p.v->>1)::int) FROM jsonb_array_elements(v_plan) p(v)) THEN
    RAISE EXCEPTION 'Soru bankasında bu sınav için yeterli soru yok';
  END IF;
  RETURN v_id;
END $$;

CREATE OR REPLACE FUNCTION public.school_live_list(p_school UUID)
RETURNS TABLE (id UUID, title TEXT, author_name TEXT, duration_minutes INTEGER, question_count BIGINT, class_names TEXT,
               planned_at TIMESTAMPTZ, started_at TIMESTAMPTZ, created_at TIMESTAMPTZ, status TEXT,
               student_count BIGINT, joined_count BIGINT, can_control BOOLEAN)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT e.id, e.title, e.author_name, e.duration_minutes,
    (SELECT count(*) FROM public.school_live_questions q WHERE q.exam_id = e.id),
    (SELECT string_agg(c.name, ', ' ORDER BY c.name) FROM public.school_live_classes lc
      JOIN public.school_classes c ON c.id = lc.class_id WHERE lc.exam_id = e.id),
    e.planned_at, e.started_at, e.created_at,
    CASE WHEN e.started_at IS NULL THEN 'waiting' WHEN public.school_live_is_over(e.id) THEN 'over' ELSE 'running' END,
    s.total, s.joined, public.school_live_can_control(e.id)
  FROM public.school_live_exams e
  CROSS JOIN LATERAL (
    SELECT count(*) AS total, count(n.joined_at) AS joined FROM public.school_live_classes lc
    JOIN public.school_students x ON x.class_id = lc.class_id AND x.student_id IS NOT NULL
    LEFT JOIN public.school_live_entries n ON n.exam_id = e.id AND n.student_id = x.student_id
    WHERE lc.exam_id = e.id) s
  WHERE e.school_id = p_school AND public.school_live_can_view(e.id)
  ORDER BY e.created_at DESC LIMIT 100;
$$;

-- 10 saniyelik geri sayım: bekleyen bütün cihazlar haberi alıp aynı anda başlar.
CREATE OR REPLACE FUNCTION public.school_live_start(p_exam UUID)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE e public.school_live_exams;
BEGIN
  e := public.school_live_assert_control(p_exam);
  PERFORM public.school_assert_active_member(e.school_id);
  IF e.started_at IS NOT NULL THEN RAISE EXCEPTION 'Sınav zaten başladı'; END IF;
  UPDATE public.school_live_exams SET started_at = now() + interval '10 seconds' WHERE id = p_exam;
END $$;

CREATE OR REPLACE FUNCTION public.school_live_finish(p_exam UUID)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE e public.school_live_exams;
BEGIN
  e := public.school_live_assert_control(p_exam);
  IF e.started_at IS NULL THEN RAISE EXCEPTION 'Sınav henüz başlamadı'; END IF;
  IF e.finished_at IS NOT NULL OR now() > public.school_live_end(p_exam) THEN RAISE EXCEPTION 'Sınav zaten bitti'; END IF;
  UPDATE public.school_live_exams SET finished_at = now() WHERE id = p_exam;
END $$;

-- p_record NULL ise herkese
CREATE OR REPLACE FUNCTION public.school_live_extra(p_exam UUID, p_record UUID, p_minutes INTEGER)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE e public.school_live_exams; v_student UUID;
BEGIN
  e := public.school_live_assert_control(p_exam);
  IF p_minutes IS NULL OR p_minutes NOT BETWEEN 1 AND 60 THEN RAISE EXCEPTION 'Ek süre 1 ile 60 dakika arasında olmalı'; END IF;
  IF e.finished_at IS NOT NULL OR now() > public.school_live_end(p_exam) THEN RAISE EXCEPTION 'Sınav bitti, ek süre verilemez'; END IF;
  IF p_record IS NULL THEN
    UPDATE public.school_live_exams SET duration_minutes = duration_minutes + p_minutes WHERE id = p_exam;
    RETURN;
  END IF;
  SELECT x.student_id INTO v_student FROM public.school_students x JOIN public.school_live_classes lc ON lc.class_id = x.class_id AND lc.exam_id = p_exam
  WHERE x.id = p_record AND public.school_can_view_class(x.class_id);
  IF v_student IS NULL THEN RAISE EXCEPTION 'Öğrenci bulunamadı veya yetkiniz yok' USING ERRCODE = '42501'; END IF;
  IF EXISTS (SELECT 1 FROM public.school_live_entries n WHERE n.exam_id = p_exam AND n.student_id = v_student AND n.submitted_at IS NOT NULL) THEN
    RAISE EXCEPTION 'Öğrenci sınavı bitirdi';
  END IF;
  INSERT INTO public.school_live_entries AS n (exam_id, student_id, extra_minutes) VALUES (p_exam, v_student, p_minutes)
  ON CONFLICT (exam_id, student_id) DO UPDATE SET extra_minutes = least(120, n.extra_minutes + EXCLUDED.extra_minutes);
END $$;

-- Canlı takip. Puan burada bilerek yoktur; sonuçlar sınav bitince açılır.
CREATE OR REPLACE FUNCTION public.school_live_board(p_exam UUID)
RETURNS JSONB LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF p_exam IS NULL OR NOT public.school_live_can_view(p_exam) THEN
    RAISE EXCEPTION 'Sınav bulunamadı veya yetkiniz yok' USING ERRCODE = '42501';
  END IF;
  RETURN (SELECT jsonb_build_object(
    'id', e.id, 'title', e.title, 'duration_minutes', e.duration_minutes, 'planned_at', e.planned_at,
    'question_count', (SELECT count(*) FROM public.school_live_questions q WHERE q.exam_id = e.id),
    'now', floor(extract(epoch FROM clock_timestamp()) * 1000),
    'starts_at', floor(extract(epoch FROM e.started_at) * 1000),
    'ends_at', floor(extract(epoch FROM public.school_live_end(e.id)) * 1000),
    'over', public.school_live_is_over(e.id), 'can_control', public.school_live_can_control(e.id),
    'rows', (SELECT coalesce(jsonb_agg(jsonb_build_object('record_id', x.id, 'full_name', x.full_name, 'class_name', c.name,
        'joined', n.joined_at IS NOT NULL, 'online', coalesce(n.last_seen_at > now() - interval '50 seconds', false),
        'current_pos', n.current_pos, 'answered', cardinality(array_remove(n.answers, NULL)),
        'extra_minutes', coalesce(n.extra_minutes, 0), 'left_count', coalesce(n.left_count, 0), 'submitted', n.submitted_at IS NOT NULL)
        ORDER BY c.name, x.full_name), '[]')
      FROM public.school_live_classes lc JOIN public.school_classes c ON c.id = lc.class_id
      JOIN public.school_students x ON x.class_id = lc.class_id AND x.student_id IS NOT NULL
      LEFT JOIN public.school_live_entries n ON n.exam_id = e.id AND n.student_id = x.student_id
      WHERE lc.exam_id = e.id AND public.school_can_view_class(lc.class_id)))
    FROM public.school_live_exams e WHERE e.id = p_exam);
END $$;

-- Sıra tüm katılanlara göredir; öğretmen yalnızca görebildiği sınıfların satırlarını ve soru istatistiğini alır.
CREATE OR REPLACE FUNCTION public.school_live_results(p_exam UUID)
RETURNS JSONB LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF p_exam IS NULL OR NOT public.school_live_can_view(p_exam) THEN
    RAISE EXCEPTION 'Sınav bulunamadı veya yetkiniz yok' USING ERRCODE = '42501';
  END IF;
  IF NOT public.school_live_is_over(p_exam) THEN RAISE EXCEPTION 'Sonuçlar sınav bitince açılır'; END IF;
  RETURN (WITH r AS MATERIALIZED (SELECT z.* FROM public.school_live_rows(p_exam) z WHERE public.school_can_view_class(z.class_id)),
  a AS MATERIALIZED (SELECT r.record_id, q.pos, q.subject_code, q.correct, n.answers[q.pos] AS answer
    FROM r JOIN public.school_live_entries n ON n.exam_id = p_exam AND n.student_id = r.student_id
    JOIN public.school_live_questions q ON q.exam_id = p_exam WHERE r.joined_at IS NOT NULL)
  SELECT jsonb_build_object(
    'rows', (SELECT coalesce(jsonb_agg(jsonb_build_object('record_id', r.record_id, 'full_name', r.full_name, 'class_name', r.class_name,
        'correct', r.correct, 'wrong', r.wrong, 'empty', r.empty, 'net', r.net, 'rank', r.rank,
        'subjects', (SELECT jsonb_object_agg(s.subject_code, s.net) FROM (SELECT a.subject_code,
            round(count(*) FILTER (WHERE a.answer = a.correct) - count(*) FILTER (WHERE a.answer <> a.correct) / 3.0, 2) AS net
          FROM a WHERE a.record_id = r.record_id GROUP BY a.subject_code) s)) ORDER BY r.rank NULLS LAST, r.full_name), '[]') FROM r),
    'questions', (SELECT coalesce(jsonb_agg(jsonb_build_object('pos', q.pos, 'subject_code', q.subject_code, 'topic', q.topic, 'body', q.body,
        'image_path', q.image_path, 'image_width', q.image_width, 'image_position', q.image_position, 'table_data', q.table_data,
        'options', q.options, 'correct', q.correct, 'solution', q.solution, 'right_count', s.ok, 'wrong_count', s.bad, 'empty_count', s.none) ORDER BY q.pos), '[]')
      FROM public.school_live_questions q CROSS JOIN LATERAL (SELECT count(*) FILTER (WHERE a.answer = a.correct) AS ok,
        count(*) FILTER (WHERE a.answer <> a.correct) AS bad, count(*) FILTER (WHERE a.answer IS NULL) AS none FROM a WHERE a.pos = q.pos) s
      WHERE q.exam_id = p_exam)));
END $$;

-- Artık hiçbir yerde kullanılmayan görsellerin yollarını döndürür; dosyaları uygulama siler.
CREATE OR REPLACE FUNCTION public.school_live_delete(p_exam UUID)
RETURNS TEXT[] LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_paths TEXT[];
BEGIN
  PERFORM public.school_live_assert_control(p_exam);
  SELECT array_agg(DISTINCT q.image_path) INTO v_paths FROM public.school_live_questions q WHERE q.exam_id = p_exam AND q.image_path NOT LIKE '/%';
  DELETE FROM public.school_live_exams WHERE id = p_exam;
  RETURN coalesce((SELECT array_agg(p) FROM unnest(v_paths) p
    WHERE NOT EXISTS (SELECT 1 FROM public.school_questions q WHERE q.image_path = p)
      AND NOT EXISTS (SELECT 1 FROM public.school_live_questions q WHERE q.image_path = p)), '{}');
END $$;

-- ── 2. Öğrenci ──────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.school_live_mine(p_student UUID)
RETURNS TABLE (id UUID, title TEXT, duration_minutes INTEGER, question_count BIGINT, planned_at TIMESTAMPTZ, status TEXT,
               joined BOOLEAN, submitted BOOLEAN, correct INTEGER, wrong INTEGER, empty INTEGER, net NUMERIC)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT e.id, e.title, e.duration_minutes, (SELECT count(*) FROM public.school_live_questions q WHERE q.exam_id = e.id), e.planned_at,
    CASE WHEN e.started_at IS NULL THEN 'waiting' WHEN o.over THEN 'over' ELSE 'running' END,
    n.joined_at IS NOT NULL, n.submitted_at IS NOT NULL, r.correct, r.wrong, r.empty, r.net
  FROM public.school_live_exams e
  CROSS JOIN LATERAL (SELECT public.school_live_is_over(e.id) AS over) o
  LEFT JOIN public.school_live_entries n ON n.exam_id = e.id AND n.student_id = p_student
  LEFT JOIN LATERAL (SELECT z.* FROM public.school_live_rows(e.id) z WHERE o.over AND z.student_id = p_student) r ON true
  WHERE e.created_at > now() - interval '30 days' AND public.school_student_has_live(e.id, p_student)
  ORDER BY e.created_at DESC;
$$;

-- Sınava girer (veya geri döner). Sorular başlama anında, doğru cevaplar sınav herkes için bitince gelir.
CREATE OR REPLACE FUNCTION public.school_live_open(p_exam UUID, p_student UUID)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE e public.school_live_exams; n public.school_live_entries; v_over BOOLEAN; v_state JSONB;
BEGIN
  IF NOT public.school_student_has_live(p_exam, p_student) THEN
    RAISE EXCEPTION 'Bu sınav size açık değil' USING ERRCODE = '42501';
  END IF;
  v_over := public.school_live_is_over(p_exam);
  IF NOT v_over THEN
    INSERT INTO public.school_live_entries AS t (exam_id, student_id, joined_at, last_seen_at) VALUES (p_exam, p_student, now(), now())
    ON CONFLICT (exam_id, student_id) DO UPDATE SET joined_at = coalesce(t.joined_at, now()), last_seen_at = now();
  END IF;
  SELECT * INTO e FROM public.school_live_exams WHERE id = p_exam;
  SELECT * INTO n FROM public.school_live_entries WHERE exam_id = p_exam AND student_id = p_student;
  v_state := public.school_live_student_state(p_exam, p_student);
  RETURN v_state || jsonb_build_object('id', e.id, 'title', e.title, 'duration_minutes', e.duration_minutes, 'shuffle', e.shuffle,
    'planned_at', e.planned_at, 'joined', n.joined_at IS NOT NULL, 'left_count', coalesce(n.left_count, 0), 'answers', to_jsonb(n.answers),
    'question_count', (SELECT count(*) FROM public.school_live_questions q WHERE q.exam_id = p_exam),
    'result', CASE WHEN v_over THEN (SELECT jsonb_build_object('correct', r.correct, 'wrong', r.wrong, 'empty', r.empty, 'net', r.net)
      FROM public.school_live_rows(p_exam) r WHERE r.student_id = p_student AND r.joined_at IS NOT NULL) END,
    'questions', CASE WHEN v_over OR (e.started_at <= clock_timestamp() AND n.submitted_at IS NULL) THEN
      (SELECT jsonb_agg(jsonb_build_object('pos', q.pos, 'subject_code', q.subject_code, 'body', q.body, 'image_path', q.image_path,
          'image_width', q.image_width, 'image_position', q.image_position, 'table_data', q.table_data, 'options', q.options,
          -- metni şık harfine veya "hepsi" gibi bir seçeneğe dayanan sorularda şıkların yeri değişmez
          'keep_order', coalesce(q.image_path LIKE '/lgs-pages/%', false) OR concat_ws(' ', q.body, q.options::text, q.solution)
            ~* '(^|[^[:alnum:]])[a-e][)'']?[[:space:]]*(şık|seçene)|(şık|seçenek)[[:space:]]+[a-e]([^[:alnum:]]|$)|cevap[: ]+[a-e]([^[:alnum:]]|$)|hepsi|hiçbiri|yukarıdaki')
          || CASE WHEN v_over THEN jsonb_build_object('correct', q.correct, 'solution', q.solution) ELSE '{}'::jsonb END ORDER BY q.pos)
        FROM public.school_live_questions q WHERE q.exam_id = p_exam) END);
END $$;

-- Hem "buradayım" bildirimi hem cevap kaydı. p_answers NULL ise cevaplara dokunulmaz.
CREATE OR REPLACE FUNCTION public.school_live_ping(p_exam UUID, p_student UUID, p_answers INTEGER[] DEFAULT NULL,
  p_pos INTEGER DEFAULT NULL, p_left INTEGER DEFAULT NULL, p_submit BOOLEAN DEFAULT false)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE e public.school_live_exams; n public.school_live_entries; v_open BOOLEAN;
BEGIN
  IF NOT public.school_student_has_live(p_exam, p_student) THEN
    RAISE EXCEPTION 'Bu sınav size açık değil' USING ERRCODE = '42501';
  END IF;
  SELECT * INTO e FROM public.school_live_exams WHERE id = p_exam;
  SELECT * INTO n FROM public.school_live_entries WHERE exam_id = p_exam AND student_id = p_student AND joined_at IS NOT NULL FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Önce sınava katılın'; END IF;
  v_open := coalesce(n.submitted_at IS NULL AND e.started_at <= now()
    AND now() <= least(e.finished_at, e.started_at + make_interval(mins => e.duration_minutes + n.extra_minutes)) + interval '15 seconds', false);
  IF p_answers IS NOT NULL AND (cardinality(p_answers) <> (SELECT count(*) FROM public.school_live_questions q WHERE q.exam_id = p_exam)
     OR EXISTS (SELECT 1 FROM unnest(p_answers) a WHERE a NOT BETWEEN 0 AND 4)) THEN
    RAISE EXCEPTION 'Cevaplar eksik geldi. Sayfayı yenileyin.';
  END IF;
  UPDATE public.school_live_entries t SET last_seen_at = now(),
    answers = CASE WHEN v_open THEN coalesce(p_answers, t.answers) ELSE t.answers END,
    current_pos = CASE WHEN v_open THEN coalesce(p_pos, t.current_pos) ELSE t.current_pos END,
    left_count = CASE WHEN v_open THEN least(999, greatest(t.left_count, coalesce(p_left, 0))) ELSE t.left_count END,
    submitted_at = CASE WHEN v_open AND p_submit THEN now() ELSE t.submitted_at END
  WHERE t.exam_id = p_exam AND t.student_id = p_student;
  RETURN public.school_live_student_state(p_exam, p_student) || jsonb_build_object('saved', v_open);
END $$;

-- ── Görseller ───────────────────────────────────────────────

-- Öğrenci, sınav başlayınca o sınavın soru görsellerini açabilir.
CREATE OR REPLACE FUNCTION public.school_live_file_can_read(p_name TEXT)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT EXISTS (SELECT 1 FROM public.school_live_questions q
    JOIN public.school_live_exams e ON e.id = q.exam_id AND e.started_at <= clock_timestamp()
    JOIN public.school_live_classes lc ON lc.exam_id = q.exam_id
    JOIN public.school_students x ON x.class_id = lc.class_id
    JOIN public.students st ON st.id = x.student_id AND st.user_id = auth.uid()
    WHERE q.image_path = p_name);
$$;

CREATE OR REPLACE FUNCTION public.school_live_file_in_use(p_name TEXT)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT EXISTS (SELECT 1 FROM public.school_live_questions q WHERE q.image_path = p_name);
$$;

DROP POLICY IF EXISTS school_live_files_read ON storage.objects;
CREATE POLICY school_live_files_read ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'school-files' AND public.school_live_file_can_read(name));
-- Kaynak soru silinse de sınavdaki görsel silinemez (mevcut silme kuralını yalnızca daraltır)
DROP POLICY IF EXISTS school_live_files_keep ON storage.objects;
CREATE POLICY school_live_files_keep ON storage.objects AS RESTRICTIVE FOR DELETE TO authenticated
  USING (bucket_id <> 'school-files' OR NOT public.school_live_file_in_use(name));

-- ── Erişim ──────────────────────────────────────────────────

ALTER TABLE public.school_live_exams     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.school_live_classes   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.school_live_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.school_live_entries   ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.school_live_exams, public.school_live_classes, public.school_live_questions, public.school_live_entries
  FROM PUBLIC, anon, authenticated;

DO $$
DECLARE f RECORD;
BEGIN
  FOR f IN
    SELECT p.oid::regprocedure AS sig, p.proname FROM pg_proc p
    WHERE p.pronamespace = 'public'::regnamespace AND (p.proname LIKE 'school\_live\_%' OR p.proname = 'school_student_has_live')
  LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon, authenticated', f.sig);
    IF f.proname IN ('school_live_create','school_live_list','school_live_start','school_live_finish','school_live_extra','school_live_board',
      'school_live_results','school_live_delete','school_live_mine','school_live_open','school_live_ping',
      'school_live_file_can_read','school_live_file_in_use') THEN
      EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO authenticated', f.sig);
    END IF;
  END LOOP;
END $$;

COMMIT;

NOTIFY pgrst, 'reload schema';
SELECT 'Canlı sınav hazır' AS sonuc;
