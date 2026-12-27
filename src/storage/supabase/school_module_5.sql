-- ============================================================
-- LGS ROTA — Okul modülü 5: çalışma analizi, kişisel görevler, gelişmiş sınıf raporu
-- Ön koşul: school_module.sql, _2, _3, _4. Yalnızca ekler; tekrar çalıştırılabilir.
-- Bu dosya yalnızca ölçümleri üretir; yorum cümleleri uygulamada (insights.ts) kurulur.
-- Tablolara doğrudan erişim yoktur; her şey fonksiyonlardan geçer.
-- ============================================================

BEGIN;

-- ── Tablolar ────────────────────────────────────────────────

-- Analiz paylaşımı için ayrı veli onayı. Öğrenci kayıttan ayrılırsa eşleşme bozulur ve onay düşer.
CREATE TABLE IF NOT EXISTS public.school_analysis_consents (
  record_id  UUID PRIMARY KEY REFERENCES public.school_students(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.school_tasks (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  record_id   UUID NOT NULL REFERENCES public.school_students(id) ON DELETE CASCADE,
  student_id  UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  topic_id    TEXT NOT NULL,
  target      INTEGER NOT NULL CHECK (target BETWEEN 5 AND 100),
  due_at      TIMESTAMPTZ NOT NULL,
  created_by  UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  author_name TEXT NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_school_tasks_record ON public.school_tasks(record_id);
CREATE INDEX IF NOT EXISTS idx_school_tasks_student ON public.school_tasks(student_id);

CREATE TABLE IF NOT EXISTS public.school_report_replies (
  report_id   UUID PRIMARY KEY REFERENCES public.school_sent_reports(id) ON DELETE CASCADE,
  body        TEXT NOT NULL CHECK (length(btrim(body)) BETWEEN 1 AND 2000),
  author_name TEXT NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ── İç yardımcılar (dışarıdan çağrılamaz) ───────────────────

CREATE OR REPLACE FUNCTION public.school_has_analysis_consent(p_record UUID, p_student UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT EXISTS (SELECT 1 FROM public.school_analysis_consents c WHERE c.record_id = p_record AND c.student_id = p_student);
$$;

-- Cevaplanan her soru bir satır. Cevaplar öğrencinin cihazından geldiği için türler denetlenir; bozuk kayıt sınıfı kilitlemez.
CREATE OR REPLACE FUNCTION public.school_answer_rows(p_student UUID, p_since TIMESTAMPTZ)
RETURNS TABLE (session_id TEXT, completed_at TIMESTAMPTZ, question_id TEXT, pos BIGINT, session_size INTEGER,
               is_correct BOOLEAN, seconds NUMERIC, hinted BOOLEAN)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT q.id::text, q.completed_at, a.e->>'questionId', a.n, jsonb_array_length(q.answers),
         coalesce(a.e->>'isCorrect' = 'true', false),
         CASE WHEN jsonb_typeof(a.e->'timeSpentSeconds') = 'number' THEN (a.e->>'timeSpentSeconds')::numeric END,
         CASE WHEN jsonb_typeof(a.e->'hintLevel') = 'number' THEN (a.e->>'hintLevel')::numeric > 0 ELSE false END
  FROM public.quiz_sessions q
  CROSS JOIN LATERAL jsonb_array_elements(CASE WHEN jsonb_typeof(q.answers) = 'array' THEN q.answers ELSE '[]'::jsonb END) WITH ORDINALITY a(e, n)
  WHERE q.student_id = p_student AND q.completed_at > p_since AND q.completed_at <= now()
    AND a.e->>'selectedOption' IS NOT NULL;
$$;

-- Öğrencinin çalışma ölçümleri. Hızlı: 8 saniyeden kısa (uygulamanın kendi ölçütü), uzun: 90 saniyeden fazla.
CREATE OR REPLACE FUNCTION public.school_study_facts(p_record UUID, p_student UUID, p_class UUID)
RETURNS JSONB LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  WITH r AS MATERIALIZED (SELECT * FROM public.school_answer_rows(p_student, now() - interval '60 days')),
  m AS (SELECT * FROM r WHERE completed_at > now() - interval '30 days')
  SELECT jsonb_build_object(
    'last_study_at', (SELECT max(q.completed_at) FROM public.quiz_sessions q WHERE q.student_id = p_student AND q.completed_at <= now()),
    'answered', (SELECT count(*) FROM m), 'correct', (SELECT count(*) FROM m WHERE is_correct),
    'answered_14', count(*) FILTER (WHERE completed_at > now() - interval '14 days'),
    'correct_14', count(*) FILTER (WHERE completed_at > now() - interval '14 days' AND is_correct),
    'answered_prev14', count(*) FILTER (WHERE completed_at BETWEEN now() - interval '28 days' AND now() - interval '14 days'),
    'correct_prev14', count(*) FILTER (WHERE completed_at BETWEEN now() - interval '28 days' AND now() - interval '14 days' AND is_correct),
    'days_14', count(DISTINCT (completed_at AT TIME ZONE 'Europe/Istanbul')::date) FILTER (WHERE completed_at > now() - interval '14 days'),
    'days_prev14', count(DISTINCT (completed_at AT TIME ZONE 'Europe/Istanbul')::date) FILTER (WHERE completed_at BETWEEN now() - interval '28 days' AND now() - interval '14 days'),
    'fast', (SELECT count(*) FROM m WHERE seconds > 0 AND seconds < 8),
    'fast_correct', (SELECT count(*) FROM m WHERE seconds > 0 AND seconds < 8 AND is_correct),
    'normal', (SELECT count(*) FROM m WHERE seconds BETWEEN 8 AND 90),
    'normal_correct', (SELECT count(*) FROM m WHERE seconds BETWEEN 8 AND 90 AND is_correct),
    'slow', (SELECT count(*) FROM m WHERE seconds > 90),
    'slow_correct', (SELECT count(*) FROM m WHERE seconds > 90 AND is_correct),
    'hinted', (SELECT count(*) FROM m WHERE hinted),
    -- en az 10 soruluk testlerin ilk ve son yarısı
    'first_half', (SELECT count(*) FROM m WHERE session_size >= 10 AND pos * 2 <= session_size),
    'first_half_correct', (SELECT count(*) FROM m WHERE session_size >= 10 AND pos * 2 <= session_size AND is_correct),
    'last_half', (SELECT count(*) FROM m WHERE session_size >= 10 AND pos * 2 > session_size),
    'last_half_correct', (SELECT count(*) FROM m WHERE session_size >= 10 AND pos * 2 > session_size AND is_correct),
    'topics', (SELECT coalesce(jsonb_agg(t ORDER BY t.correct::numeric / t.answered, t.answered DESC), '[]') FROM (
        SELECT tp.id::text AS topic_id, tp.name AS topic_name, tp.unit_id::text AS unit_id, tp."order" AS topic_order, qs.subject_code,
               count(*) AS answered, count(*) FILTER (WHERE r.is_correct) AS correct
        FROM r JOIN public.questions qs ON qs.id::text = r.question_id JOIN public.topics tp ON tp.id::text = qs.topic_id::text
        GROUP BY tp.id, tp.name, tp.unit_id, tp."order", qs.subject_code HAVING count(*) >= 5) t),
    'repeat_mistakes', (SELECT count(*) FROM public.mistake_records w
      WHERE w.student_id = p_student AND NOT coalesce(w.is_solved, false) AND w.review_count >= 2),
    'exams', (SELECT coalesce(jsonb_agg(e ORDER BY e.created_at DESC), '[]') FROM (
        SELECT x.net_score AS net, x.correct, x.wrong, x.empty, x.correct + x.wrong + x.empty AS total, x.created_at
        FROM public.exam_results x WHERE x.student_id = p_student AND x.correct + x.wrong + x.empty > 0
        ORDER BY x.created_at DESC LIMIT 4) e),
    'homework', (SELECT jsonb_build_object('due', count(*), 'missed', count(*) FILTER (WHERE a.done_at IS NULL)) FROM (
        SELECT s.done_at FROM public.school_assignments h
        CROSS JOIN LATERAL public.school_assignment_result(h.id, p_student) s
        WHERE h.class_id = p_class AND h.due_at BETWEEN now() - interval '30 days' AND now()
          -- öğrenci okula katılmadan önceki ödevler sayılmaz
          AND h.due_at > (SELECT z.joined_at FROM public.school_students z WHERE z.id = p_record)
        UNION ALL
        SELECT s.submitted_at FROM public.school_tests h
        LEFT JOIN public.school_test_results s ON s.test_id = h.id AND s.student_id = p_student
        WHERE h.class_id = p_class AND h.due_at BETWEEN now() - interval '30 days' AND now()
          AND h.due_at > (SELECT z.joined_at FROM public.school_students z WHERE z.id = p_record)) a))
  FROM r;
$$;

-- Kişisel görevin ilerlemesi ve konudaki başarı: görevden önceki 60 gün ile sonrası
CREATE OR REPLACE FUNCTION public.school_task_rows(p_record UUID, p_student UUID)
RETURNS TABLE (id UUID, topic_id TEXT, topic_name TEXT, subject_code TEXT, target INTEGER, due_at TIMESTAMPTZ, created_at TIMESTAMPTZ,
               author_name TEXT, answered BIGINT, correct BIGINT, before_answered BIGINT, before_correct BIGINT)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT k.id, k.topic_id, coalesce(tp.name, k.topic_id), s.code, k.target, k.due_at, k.created_at, k.author_name,
    count(*) FILTER (WHERE a.completed_at >= k.created_at), count(*) FILTER (WHERE a.completed_at >= k.created_at AND a.is_correct),
    count(*) FILTER (WHERE a.completed_at < k.created_at), count(*) FILTER (WHERE a.completed_at < k.created_at AND a.is_correct)
  FROM public.school_tasks k
  LEFT JOIN public.topics tp ON tp.id::text = k.topic_id
  LEFT JOIN public.units u ON u.id = tp.unit_id
  LEFT JOIN public.subjects s ON s.id = u.subject_id
  LEFT JOIN LATERAL (
    SELECT z.completed_at, z.is_correct FROM public.school_answer_rows(k.student_id, k.created_at - interval '60 days') z
    JOIN public.questions qs ON qs.id::text = z.question_id AND qs.topic_id::text = k.topic_id) a ON true
  WHERE k.record_id = p_record AND k.student_id = p_student
  GROUP BY k.id, tp.name, s.code ORDER BY k.created_at DESC LIMIT 50;
$$;

-- ── 1. Analiz: öğretmen ve yönetici ─────────────────────────

-- facts, analiz onayı yoksa NULL gelir.
CREATE OR REPLACE FUNCTION public.school_class_insights(p_class UUID)
RETURNS TABLE (record_id UUID, full_name TEXT, facts JSONB)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT x.id, x.full_name,
    CASE WHEN public.school_has_analysis_consent(x.id, x.student_id) THEN public.school_study_facts(x.id, x.student_id, x.class_id) END
  FROM public.school_students x
  WHERE x.class_id = p_class AND x.student_id IS NOT NULL AND public.school_can_view_class(p_class)
  ORDER BY x.full_name;
$$;

CREATE OR REPLACE FUNCTION public.school_student_insight(p_record UUID)
RETURNS JSONB LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
DECLARE x public.school_students; v_ok BOOLEAN;
BEGIN
  SELECT * INTO x FROM public.school_students r WHERE r.id = p_record AND public.school_can_view_class(r.class_id);
  IF NOT FOUND OR x.student_id IS NULL THEN RAISE EXCEPTION 'Öğrenci bulunamadı veya yetkiniz yok' USING ERRCODE = '42501'; END IF;
  v_ok := public.school_has_analysis_consent(x.id, x.student_id);
  RETURN jsonb_build_object(
    'facts', CASE WHEN v_ok THEN public.school_study_facts(x.id, x.student_id, x.class_id) END,
    'tasks', CASE WHEN v_ok THEN (SELECT coalesce(jsonb_agg(t), '[]') FROM public.school_task_rows(x.id, x.student_id) t) ELSE '[]'::jsonb END);
END $$;

-- ── 2. Kişisel görev ────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.school_create_task(p_record UUID, p_topic TEXT, p_target INTEGER, p_due TIMESTAMPTZ)
RETURNS UUID LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE x public.school_students; c public.school_classes; v_id UUID;
BEGIN
  SELECT * INTO x FROM public.school_students r WHERE r.id = p_record AND public.school_can_view_class(r.class_id) FOR UPDATE;
  IF NOT FOUND OR x.student_id IS NULL THEN RAISE EXCEPTION 'Öğrenci bulunamadı veya yetkiniz yok' USING ERRCODE = '42501'; END IF;
  c := public.school_assert_class(x.class_id);
  IF NOT public.school_has_analysis_consent(x.id, x.student_id) THEN RAISE EXCEPTION 'Öğrencinin analiz paylaşımı kapalı'; END IF;
  IF p_due IS NULL OR p_due <= now() THEN RAISE EXCEPTION 'Son tarih ileride olmalı'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.questions q WHERE q.topic_id::text = p_topic) THEN RAISE EXCEPTION 'Bu konuda soru bulunamadı'; END IF;
  IF EXISTS (SELECT 1 FROM public.school_task_rows(x.id, x.student_id) t WHERE t.topic_id = p_topic AND t.answered < t.target AND t.due_at > now()) THEN
    RAISE EXCEPTION 'Öğrencinin bu konuda devam eden bir görevi var';
  END IF;
  INSERT INTO public.school_tasks (record_id, student_id, topic_id, target, due_at, created_by, author_name)
  VALUES (x.id, x.student_id, p_topic, p_target, p_due, auth.uid(), public.school_author_name(c.school_id)) RETURNING id INTO v_id;
  RETURN v_id;
END $$;

CREATE OR REPLACE FUNCTION public.school_delete_task(p_task UUID)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  DELETE FROM public.school_tasks k USING public.school_students x
  WHERE k.id = p_task AND x.id = k.record_id AND public.school_can_view_class(x.class_id);
  IF NOT FOUND THEN RAISE EXCEPTION 'Görev bulunamadı veya yetkiniz yok' USING ERRCODE = '42501'; END IF;
END $$;

-- ── 3. Öğrenci tarafı ───────────────────────────────────────

-- Öğrenci, öğretmeninin gördüğü ölçümlerin aynısını görür. Okula bağlı değilse NULL.
CREATE OR REPLACE FUNCTION public.school_my_analysis(p_student UUID)
RETURNS JSONB LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT jsonb_build_object(
    'facts', CASE WHEN public.school_has_analysis_consent(x.id, x.student_id) THEN public.school_study_facts(x.id, x.student_id, x.class_id) END,
    'tasks', (SELECT coalesce(jsonb_agg(t), '[]') FROM public.school_task_rows(x.id, x.student_id) t WHERE t.due_at > now() - interval '30 days'))
  FROM public.school_students x JOIN public.students st ON st.id = x.student_id AND st.user_id = auth.uid()
  WHERE x.student_id = p_student;
$$;

CREATE OR REPLACE FUNCTION public.school_set_analysis_consent(p_student UUID, p_on BOOLEAN)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE x public.school_students;
BEGIN
  SELECT r.* INTO x FROM public.school_students r JOIN public.students st ON st.id = r.student_id AND st.user_id = auth.uid()
  WHERE r.student_id = p_student;
  IF NOT FOUND THEN RAISE EXCEPTION 'Okul kaydı bulunamadı' USING ERRCODE = '42501'; END IF;
  IF p_on IS TRUE THEN
    INSERT INTO public.school_analysis_consents (record_id, student_id) VALUES (x.id, x.student_id)
    ON CONFLICT (record_id) DO UPDATE SET student_id = EXCLUDED.student_id, created_at = now()
      WHERE school_analysis_consents.student_id <> EXCLUDED.student_id;
    RETURN;
  END IF;
  DELETE FROM public.school_analysis_consents c WHERE c.record_id = x.id;
  -- Onay geri alınınca daha önce iletilmiş raporlardaki analiz de silinir
  UPDATE public.school_sent_reports r
  SET snapshot = jsonb_set(r.snapshot, '{students}', (SELECT jsonb_agg(CASE WHEN e->>'record_id' = x.id::text THEN e - 'facts' ELSE e END ORDER BY n)
    FROM jsonb_array_elements(r.snapshot->'students') WITH ORDINALITY z(e, n)))
  WHERE r.school_id = x.school_id AND r.snapshot->'students' @> jsonb_build_array(jsonb_build_object('record_id', x.id));
END $$;

-- ── 4. Gelişmiş sınıf raporu ────────────────────────────────

-- Eski raporların alanları aynen korunur (students, weak_topics, assignments); üzerine eklenir.
-- Öğrenciye ait her şey students içindedir: öğrenci ayrılınca mevcut tetikleyici hepsini birlikte siler.
CREATE OR REPLACE FUNCTION public.school_report_snapshot(p_class UUID)
RETURNS JSONB LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  WITH j AS (SELECT x.* FROM public.school_students x WHERE x.class_id = p_class AND x.student_id IS NOT NULL),
  a AS (SELECT z.completed_at > now() - interval '30 days' AS is_new, z.is_correct
        FROM j CROSS JOIN LATERAL public.school_answer_rows(j.student_id, now() - interval '60 days') z)
  SELECT jsonb_build_object(
    'version', 2,
    'students', (SELECT coalesce(jsonb_agg(to_jsonb(r) || jsonb_build_object('facts', i.facts) ORDER BY r.full_name), '[]')
      FROM public.school_class_report(p_class) r LEFT JOIN public.school_class_insights(p_class) i ON i.record_id = r.record_id),
    'weak_topics', (SELECT coalesce(jsonb_agg(w), '[]') FROM public.school_class_weak_topics(p_class) w),
    'assignments', (SELECT coalesce(jsonb_agg(s), '[]') FROM public.school_class_assignments(p_class) s),
    'summary', (SELECT jsonb_build_object(
        'students', (SELECT count(*) FROM public.school_students x WHERE x.class_id = p_class),
        'joined', (SELECT count(*) FROM j),
        'active_7d', (SELECT count(*) FROM j WHERE EXISTS (SELECT 1 FROM public.quiz_sessions q
          WHERE q.student_id = j.student_id AND q.completed_at > now() - interval '7 days')),
        'answered', count(*) FILTER (WHERE is_new), 'correct', count(*) FILTER (WHERE is_new AND is_correct),
        'answered_prev', count(*) FILTER (WHERE NOT is_new), 'correct_prev', count(*) FILTER (WHERE NOT is_new AND is_correct)) FROM a),
    'exams', (SELECT coalesce(jsonb_agg(e ORDER BY e.starts_at DESC), '[]') FROM (
        SELECT x.id, x.title, x.starts_at, count(*) FILTER (WHERE r.class_id = p_class) AS student_count,
               count(r.attempt_id) FILTER (WHERE r.class_id = p_class) AS done_count,
               round(avg(r.net) FILTER (WHERE r.class_id = p_class), 2) AS class_net, round(avg(r.net), 2) AS school_net
        FROM public.school_exams x JOIN public.school_exam_classes ec ON ec.exam_id = x.id AND ec.class_id = p_class
        CROSS JOIN LATERAL public.school_exam_rows(x.id) r
        WHERE x.starts_at BETWEEN now() - interval '60 days' AND now() GROUP BY x.id) e));
$$;

CREATE OR REPLACE FUNCTION public.school_report_preview(p_class UUID)
RETURNS JSONB LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF p_class IS NULL OR NOT public.school_can_view_class(p_class) THEN
    RAISE EXCEPTION 'Bu sınıf için yetkiniz yok' USING ERRCODE = '42501';
  END IF;
  RETURN public.school_report_snapshot(p_class);
END $$;

-- p_data: {successes, concerns, requests, urgent, students: {kayıt: not}}
CREATE OR REPLACE FUNCTION public.school_send_report(p_class UUID, p_note TEXT, p_data JSONB)
RETURNS UUID LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE c public.school_classes; v_id UUID; v JSONB;
  v_notes JSONB := CASE WHEN jsonb_typeof(p_data->'students') = 'object' THEN p_data->'students' ELSE '{}'::jsonb END;
BEGIN
  c := public.school_assert_class(p_class);
  IF greatest(length(p_data->>'successes'), length(p_data->>'concerns'), length(p_data->>'requests')) > 2000
     OR EXISTS (SELECT 1 FROM jsonb_each_text(v_notes) n WHERE length(n.value) > 500) THEN
    RAISE EXCEPTION 'Yazdığınız notlar çok uzun';
  END IF;
  v := public.school_report_snapshot(p_class);
  v := v || jsonb_build_object(
    'students', (SELECT coalesce(jsonb_agg(CASE WHEN btrim(coalesce(v_notes->>(e->>'record_id'), '')) <> ''
        THEN e || jsonb_build_object('teacher_note', btrim(v_notes->>(e->>'record_id'))) ELSE e END ORDER BY n), '[]')
      FROM jsonb_array_elements(v->'students') WITH ORDINALITY z(e, n)),
    'teacher', jsonb_build_object('successes', nullif(btrim(p_data->>'successes'), ''), 'concerns', nullif(btrim(p_data->>'concerns'), ''),
      'requests', nullif(btrim(p_data->>'requests'), ''), 'urgent', coalesce(p_data->>'urgent' = 'true', false)),
    -- aynı öğretmenin bu sınıf için gönderdiği bir önceki gelişmiş rapor
    'previous', (SELECT jsonb_build_object('created_at', r.created_at, 'summary', r.snapshot->'summary') FROM public.school_sent_reports r
      WHERE r.class_id = c.id AND r.author_id = auth.uid() AND r.snapshot ? 'summary' ORDER BY r.created_at DESC LIMIT 1));
  INSERT INTO public.school_sent_reports (school_id, class_id, class_name, note, author_id, author_name, snapshot)
  VALUES (c.school_id, c.id, c.name, nullif(btrim(p_note), ''), auth.uid(), public.school_author_name(c.school_id), v)
  RETURNING id INTO v_id;
  RETURN v_id;
END $$;

-- Öğretmenin kendi gönderdikleri: okundu mu, yönetici ne yazdı
CREATE OR REPLACE FUNCTION public.school_reports_sent(p_school UUID)
RETURNS TABLE (id UUID, class_id UUID, class_name TEXT, note TEXT, author_name TEXT, created_at TIMESTAMPTZ, read_at TIMESTAMPTZ,
               snapshot JSONB, reply TEXT, reply_author TEXT, reply_at TIMESTAMPTZ)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT r.id, r.class_id, r.class_name, r.note, r.author_name, r.created_at, r.read_at, r.snapshot, p.body, p.author_name, p.created_at
  FROM public.school_sent_reports r LEFT JOIN public.school_report_replies p ON p.report_id = r.id
  -- öğretmen sınıftan alındıysa o sınıfın öğrenci verisini artık göremez
  WHERE r.school_id = p_school AND r.author_id = auth.uid() AND public.school_can_view_class(r.class_id)
  ORDER BY r.created_at DESC LIMIT 30;
$$;

CREATE OR REPLACE FUNCTION public.school_report_reply_list(p_school UUID)
RETURNS TABLE (report_id UUID, body TEXT, author_name TEXT, created_at TIMESTAMPTZ)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT p.report_id, p.body, p.author_name, p.created_at
  FROM public.school_report_replies p JOIN public.school_sent_reports r ON r.id = p.report_id
  WHERE r.school_id = p_school AND public.school_can_manage(p_school);
$$;

CREATE OR REPLACE FUNCTION public.school_reply_report(p_report UUID, p_body TEXT)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_school UUID;
BEGIN
  SELECT r.school_id INTO v_school FROM public.school_sent_reports r WHERE r.id = p_report;
  IF v_school IS NULL OR NOT public.school_can_manage(v_school) THEN
    RAISE EXCEPTION 'Rapor bulunamadı veya yetkiniz yok' USING ERRCODE = '42501';
  END IF;
  INSERT INTO public.school_report_replies (report_id, body, author_name)
  VALUES (p_report, btrim(p_body), public.school_author_name(v_school))
  ON CONFLICT (report_id) DO UPDATE SET body = EXCLUDED.body, author_name = EXCLUDED.author_name, created_at = now();
END $$;

-- ── Erişim ──────────────────────────────────────────────────

ALTER TABLE public.school_analysis_consents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.school_tasks             ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.school_report_replies    ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.school_analysis_consents, public.school_tasks, public.school_report_replies FROM PUBLIC, anon, authenticated;

DO $$
DECLARE f RECORD;
BEGIN
  FOR f IN
    SELECT p.oid::regprocedure AS sig, p.proname FROM pg_proc p
    WHERE p.pronamespace = 'public'::regnamespace AND p.proname IN (
      'school_has_analysis_consent','school_answer_rows','school_study_facts','school_task_rows','school_report_snapshot',
      'school_class_insights','school_student_insight','school_create_task','school_delete_task','school_my_analysis',
      'school_set_analysis_consent','school_report_preview','school_send_report','school_reports_sent',
      'school_report_reply_list','school_reply_report')
  LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon, authenticated', f.sig);
    IF f.proname NOT IN ('school_has_analysis_consent','school_answer_rows','school_study_facts','school_task_rows','school_report_snapshot') THEN
      EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO authenticated', f.sig);
    END IF;
  END LOOP;
END $$;

COMMIT;

NOTIFY pgrst, 'reload schema';
SELECT 'Çalışma analizi, kişisel görevler ve gelişmiş rapor hazır' AS sonuc;
