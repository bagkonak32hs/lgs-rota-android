-- ═══════════════════════════════════════════════════════════════════════════
-- Soruların konu etiketlerini düzeltir. Supabase → SQL Editor'a yapıştırıp bir kez çalıştırın.
-- Soru metinlerine, cevaplara, öğrenci puanlarına ve XP'ye dokunmaz; tekrar çalıştırmak zararsızdır.
-- Eski etiketler question_topics_backup tablosunda saklanır (geri alma en altta).
-- Aynı liste uygulamada: src/data/questionTopics.json (sonradan eklenen 49 etiket: grade8_topics.sql)
-- ═══════════════════════════════════════════════════════════════════════════
BEGIN;

CREATE TEMP TABLE new_topics ON COMMIT DROP AS
SELECT unnest(v.ids::text[]) AS id, v.topic FROM (VALUES
  (NULL, '{lgs2018-say-fen-q19,lgs2018-say-fen-q20,lgs2018-say-mat-q01,lgs2018-say-mat-q07,lgs2018-soz-din-q09,lgs2018-soz-din-q10,lgs2018-soz-ing-q08,lgs2018-soz-ing-q09,lgs2018-soz-ing-q10,lgs2018-soz-tar-q01,lgs2018-soz-tur-q01,lgs2018-soz-tur-q05,lgs2018-soz-tur-q13,lgs2019-say-fen-q20,lgs2019-say-mat-q01,lgs2019-say-mat-q02,lgs2019-soz-din-q09,lgs2019-soz-din-q10,lgs2019-soz-ing-q09,lgs2019-soz-ing-q10,lgs2019-soz-tar-q01,lgs2019-soz-tur-q01,lgs2020-say-fen-q20,lgs2020-say-mat-q01,lgs2020-soz-din-q09,lgs2020-soz-din-q10,lgs2020-soz-ing-q09,lgs2020-soz-ing-q10,lgs2020-soz-tar-q01,lgs2020-soz-tur-q01,lgs2021-say-fen-q20,lgs2021-say-mat-q01,lgs2021-soz-din-q09,lgs2021-soz-din-q10,lgs2021-soz-ing-q08,lgs2021-soz-ing-q09,lgs2021-soz-ing-q10,lgs2021-soz-tar-q01,lgs2021-soz-tur-q01,lgs2022-say-fen-q05,lgs2024-say-fen-q05,lgs2024-say-fen-q13,lgs2024-say-fen-q19,lgs2024-say-mat-q12,lgs2025-say-fen-q17,lgs2025-say-fen-q19,lgs2025-say-mat-q01,lgs2025-say-mat-q05,lgs2026-say-fen-q05,lgs2026-say-fen-q19}'),
  ('7-fen-u3-t1', '{q-fen-7-001}'),
  ('7-matematik-u2-t2', '{q-mat-7-001}'),
  ('8-din-u1-t1', '{lgs2024-soz-din-q09,q-din-001}'),
  ('8-din-u1-t2', '{lgs-din-002,q-din-002}'),
  ('8-din-u1-t3', '{lgs2023-soz-din-q05,lgs2024-soz-din-q01,lgs2025-soz-din-q03}'),
  ('8-din-u2-t1', '{lgs-din-001}'),
  ('8-din-u2-t2', '{lgs-din-004,lgs2023-soz-din-q02,lgs2024-soz-din-q04,lgs2024-soz-din-q08,lgs2025-soz-din-q07,lgs2026-soz-din-q01,lgs2026-soz-din-q05}'),
  ('8-din-u2-t3', '{lgs2023-soz-din-q04}'),
  ('8-din-u3-t1', '{lgs-din-003,lgs-din-005,lgs2023-soz-din-q08,q-din-003}'),
  ('8-din-u3-t2', '{lgs2022-soz-din-q01,lgs2022-soz-din-q04,lgs2022-soz-din-q09,lgs2024-soz-din-q03,lgs2024-soz-din-q05,lgs2025-soz-din-q01,lgs2025-soz-din-q05,lgs2026-soz-din-q03,lgs2026-soz-din-q09}'),
  ('8-din-u4-t3', '{lgs2022-soz-din-q03}'),
  ('8-fen-u1-t1', '{lgs2022-say-fen-q09,lgs2023-say-fen-q10,lgs2025-say-fen-q10,lgs2026-say-fen-q08}'),
  ('8-fen-u1-t2', '{lgs2023-say-fen-q11}'),
  ('8-fen-u1-t3', '{lgs-fen-008,lgs2024-say-fen-q08,lgs2025-say-fen-q07}'),
  ('8-fen-u2-t1', '{lgs-fen-003,lgs2022-say-fen-q01,lgs2023-say-fen-q03,lgs2024-say-fen-q01,lgs2025-say-fen-q02,q-fen-002}'),
  ('8-fen-u2-t2', '{lgs2022-say-fen-q02,lgs2023-say-fen-q01,lgs2024-say-fen-q02,lgs2026-say-fen-q02}'),
  ('8-fen-u2-t3', '{lgs-fen-007,lgs2023-say-fen-q05,lgs2023-say-fen-q06,lgs2024-say-fen-q04,lgs2026-say-fen-q03}'),
  ('8-fen-u3-t1', '{lgs-fen-009,lgs2023-say-fen-q12,lgs2023-say-fen-q13,lgs2024-say-fen-q10,lgs2025-say-fen-q09}'),
  ('8-fen-u3-t2', '{lgs-fen-004,lgs2022-say-fen-q11,lgs2023-say-fen-q14,lgs2023-say-fen-q16,lgs2024-say-fen-q11,lgs2026-say-fen-q10,q-fen-003,q-fen-004}'),
  ('8-fen-u4-t1', '{lgs2023-say-fen-q18,lgs2026-say-fen-q17}'),
  ('8-fen-u4-t2', '{lgs-fen-002,lgs2022-say-fen-q18,lgs2023-say-fen-q20,lgs2024-say-fen-q18}'),
  ('8-fen-u5-t1', '{lgs2022-say-fen-q15,lgs2024-say-fen-q15,lgs2025-say-fen-q13,lgs2025-say-fen-q14,lgs2026-say-fen-q13,lgs2026-say-fen-q14,lgs2026-say-fen-q15}'),
  ('8-fen-u5-t2', '{lgs-fen-001,q-fen-001}'),
  ('8-fen-u5-t3', '{lgs-fen-006}'),
  ('8-fen-u5-t4', '{lgs-fen-010,lgs2025-say-fen-q15}'),
  ('8-fen-u6-t1', '{lgs-fen-005,q-fen-005}'),
  ('8-ingilizce-u1-t1', '{lgs2022-soz-ing-q07}'),
  ('8-ingilizce-u1-t2', '{lgs-ing-003,lgs2024-soz-ing-q02,lgs2025-soz-ing-q03,q-ing-003}'),
  ('8-ingilizce-u2-t1', '{lgs2022-soz-ing-q01,lgs2022-soz-ing-q04,lgs2023-soz-ing-q01,lgs2023-soz-ing-q04,lgs2023-soz-ing-q05,lgs2024-soz-ing-q08,lgs2024-soz-ing-q09,lgs2025-soz-ing-q01,lgs2025-soz-ing-q07,lgs2026-soz-ing-q01,lgs2026-soz-ing-q02}'),
  ('8-ingilizce-u2-t2', '{lgs2022-soz-ing-q05}'),
  ('8-ingilizce-u3-t1', '{lgs2023-soz-ing-q03,lgs2024-soz-ing-q01,lgs2026-soz-ing-q10}'),
  ('8-ingilizce-u3-t2', '{lgs2023-soz-ing-q08}'),
  ('8-ingilizce-u4-t1', '{lgs2022-soz-ing-q10,lgs2023-soz-ing-q02,lgs2023-soz-ing-q09,lgs2024-soz-ing-q07,lgs2025-soz-ing-q04}'),
  ('8-ingilizce-u5-t1', '{q-ing-004}'),
  ('8-ingilizce-u6-t1', '{lgs2022-soz-ing-q09,lgs2024-soz-ing-q10,lgs2026-soz-ing-q07}'),
  ('8-ingilizce-u6-t2', '{lgs-ing-004,q-ing-005}'),
  ('8-ingilizce-u7-t2', '{lgs2022-soz-ing-q06,lgs2025-soz-ing-q09,lgs2025-soz-ing-q10,lgs2026-soz-ing-q05,lgs2026-soz-ing-q09}'),
  ('8-matematik-u1-t1', '{lgs-mat-014,lgs2019-say-mat-q19,lgs2020-say-mat-q06}'),
  ('8-matematik-u1-t2', '{lgs2018-say-mat-q04,lgs2019-say-mat-q06,lgs2020-say-mat-q08,lgs2020-say-mat-q17,lgs2021-say-mat-q06,lgs2021-say-mat-q11}'),
  ('8-matematik-u10-t1', '{lgs2018-say-mat-q12,lgs2018-say-mat-q14}'),
  ('8-matematik-u10-t2', '{lgs-mat-012,lgs2022-say-mat-q19,lgs2026-say-mat-q20}'),
  ('8-matematik-u11-t2', '{lgs-mat-009,lgs-mat-019,q-mat-018}'),
  ('8-matematik-u11-t3', '{lgs-mat-008,lgs-mat-015,lgs2018-say-mat-q05,lgs2019-say-mat-q12,lgs2020-say-mat-q07,lgs2020-say-mat-q14,lgs2020-say-mat-q16,lgs2021-say-mat-q14,q-mat-005,q-mat-017}'),
  ('8-matematik-u11-t4', '{lgs-mat-010,lgs-mat-017,lgs2019-say-mat-q15,lgs2020-say-mat-q13,lgs2021-say-mat-q17,lgs2022-say-mat-q09,lgs2023-say-mat-q02,lgs2023-say-mat-q19,lgs2024-say-mat-q05,lgs2025-say-mat-q20}'),
  ('8-matematik-u2-t1', '{lgs2020-say-mat-q12,lgs2023-say-mat-q01}'),
  ('8-matematik-u2-t2', '{lgs-mat-001,lgs2019-say-mat-q17,lgs2020-say-mat-q10,lgs2020-say-mat-q18,lgs2021-say-mat-q07,lgs2022-say-mat-q01,lgs2023-say-mat-q14,lgs2024-say-mat-q15,lgs2025-say-mat-q02,lgs2025-say-mat-q14,q-mat-001}'),
  ('8-matematik-u2-t3', '{lgs2018-say-mat-q09,lgs2020-say-mat-q03,lgs2021-say-mat-q04,lgs2023-say-mat-q18,lgs2024-say-mat-q02}'),
  ('8-matematik-u3-t1', '{lgs2018-say-mat-q06,lgs2020-say-mat-q02,lgs2020-say-mat-q11,lgs2021-say-mat-q03,lgs2025-say-mat-q18}'),
  ('8-matematik-u3-t2', '{lgs-mat-002,lgs2018-say-mat-q17,lgs2019-say-mat-q08,lgs2019-say-mat-q16,lgs2020-say-mat-q04,lgs2020-say-mat-q09,lgs2021-say-mat-q18,lgs2023-say-mat-q03,lgs2023-say-mat-q06,lgs2026-say-mat-q06,q-mat-019}'),
  ('8-matematik-u4-t1', '{lgs-mat-003,lgs2018-say-mat-q11,lgs2020-say-mat-q05,lgs2020-say-mat-q15,lgs2021-say-mat-q02,lgs2022-say-mat-q13,lgs2023-say-mat-q08,lgs2023-say-mat-q13,lgs2023-say-mat-q16,lgs2023-say-mat-q17,lgs2024-say-mat-q01,lgs2024-say-mat-q07,lgs2025-say-mat-q06,lgs2026-say-mat-q08}'),
  ('8-matematik-u4-t2', '{lgs2018-say-mat-q13,lgs2020-say-mat-q19,lgs2021-say-mat-q13,lgs2022-say-mat-q07,q-mat-002}'),
  ('8-matematik-u5-t1', '{lgs-mat-004,lgs-mat-020,lgs2018-say-mat-q10,lgs2018-say-mat-q16,lgs2019-say-mat-q11,lgs2019-say-mat-q14,lgs2024-say-mat-q08,lgs2025-say-mat-q08}'),
  ('8-matematik-u5-t2', '{lgs-mat-011,lgs2018-say-mat-q15,lgs2019-say-mat-q10,lgs2021-say-mat-q05,lgs2021-say-mat-q08,lgs2022-say-mat-q04,lgs2024-say-mat-q13,lgs2025-say-mat-q07,lgs2026-say-mat-q07,lgs2026-say-mat-q15}'),
  ('8-matematik-u6-t1', '{lgs-mat-005,q-mat-003}'),
  ('8-matematik-u6-t2', '{lgs-mat-016,lgs2018-say-mat-q03,lgs2019-say-mat-q09,lgs2021-say-mat-q10,lgs2021-say-mat-q19,lgs2024-say-mat-q10,lgs2025-say-mat-q12,lgs2026-say-mat-q17}'),
  ('8-matematik-u7-t2', '{lgs-mat-013,lgs2018-say-mat-q02,lgs2019-say-mat-q07,lgs2021-say-mat-q15}'),
  ('8-matematik-u7-t3', '{lgs-mat-006,lgs-mat-018,lgs2018-say-mat-q08,lgs2019-say-mat-q13,lgs2019-say-mat-q18,lgs2021-say-mat-q12,lgs2022-say-mat-q12,q-mat-004,q-mat-016}'),
  ('8-matematik-u9-t3', '{lgs-mat-007,q-mat-020}'),
  ('8-tarih-u1-t1', '{lgs2018-soz-tar-q02,lgs2020-soz-tar-q03,lgs2021-soz-tar-q02,lgs2022-soz-tar-q01,lgs2023-soz-tar-q03,lgs2026-soz-tar-q01}'),
  ('8-tarih-u1-t2', '{lgs2019-soz-tar-q06,lgs2020-soz-tar-q08,lgs2021-soz-tar-q03,lgs2022-soz-tar-q03,lgs2023-soz-tar-q01,lgs2023-soz-tar-q04,lgs2023-soz-tar-q05,lgs2024-soz-tar-q03,lgs2024-soz-tar-q07,lgs2025-soz-tar-q04,lgs2025-soz-tar-q07}'),
  ('8-tarih-u1-t3', '{lgs-tar-007,lgs2020-soz-tar-q06}'),
  ('8-tarih-u2-t1', '{lgs2018-soz-tar-q03,lgs2020-soz-tar-q04,lgs2020-soz-tar-q07,q-tar-001}'),
  ('8-tarih-u2-t2', '{lgs2019-soz-tar-q02,lgs2023-soz-tar-q07,lgs2025-soz-tar-q05}'),
  ('8-tarih-u2-t3', '{lgs-tar-004,lgs2020-soz-tar-q05,lgs2026-soz-tar-q03,q-tar-004}'),
  ('8-tarih-u3-t1', '{lgs2019-soz-tar-q05,lgs2023-soz-tar-q08,lgs2024-soz-tar-q02,lgs2026-soz-tar-q05,lgs2026-soz-tar-q06}'),
  ('8-tarih-u3-t2', '{lgs2022-soz-tar-q06}'),
  ('8-tarih-u3-t3', '{lgs-tar-002,q-tar-002}'),
  ('8-tarih-u4-t1', '{lgs-tar-006,lgs2022-soz-tar-q07,lgs2022-soz-tar-q08,lgs2024-soz-tar-q08,lgs2025-soz-tar-q09}'),
  ('8-tarih-u4-t3', '{lgs-tar-003,lgs2018-soz-tar-q05,lgs2018-soz-tar-q06,lgs2023-soz-tar-q09,q-tar-003}'),
  ('8-tarih-u4-t4', '{lgs2018-soz-tar-q04,lgs2019-soz-tar-q08}'),
  ('8-tarih-u5-t1', '{lgs-tar-001,lgs-tar-005,lgs-tar-008,lgs2018-soz-tar-q07,lgs2018-soz-tar-q08,lgs2019-soz-tar-q04,lgs2019-soz-tar-q07,lgs2021-soz-tar-q06,lgs2021-soz-tar-q07,lgs2025-soz-tar-q01,lgs2025-soz-tar-q02,q-tar-005}'),
  ('8-tarih-u5-t2', '{lgs2019-soz-tar-q03}'),
  ('8-tarih-u5-t3', '{lgs2021-soz-tar-q08,lgs2024-soz-tar-q01,lgs2025-soz-tar-q10}'),
  ('8-turkce-u1-t1', '{lgs-tur-002,lgs2019-soz-tur-q02,lgs2021-soz-tur-q02,lgs2022-soz-tur-q01,q-tur-001,q-tur-005}'),
  ('8-turkce-u1-t2', '{lgs-tur-009,lgs2020-soz-tur-q02}'),
  ('8-turkce-u1-t3', '{lgs2019-soz-tur-q08,lgs2021-soz-tur-q03}'),
  ('8-turkce-u1-t4', '{lgs2018-soz-tur-q02,lgs2018-soz-tur-q03,lgs2020-soz-tur-q03,lgs2021-soz-tur-q08,lgs2022-soz-tur-q02,lgs2023-soz-tur-q04}'),
  ('8-turkce-u2-t1', '{lgs2021-soz-tur-q13,lgs2026-soz-tur-q07}'),
  ('8-turkce-u2-t2', '{lgs2018-soz-tur-q04}'),
  ('8-turkce-u2-t3', '{lgs-tur-005,lgs2018-soz-tur-q10,lgs2018-soz-tur-q11,lgs2019-soz-tur-q07,lgs2019-soz-tur-q09,lgs2019-soz-tur-q15,lgs2019-soz-tur-q16,lgs2019-soz-tur-q18,lgs2020-soz-tur-q05,lgs2020-soz-tur-q09,lgs2021-soz-tur-q05,lgs2021-soz-tur-q06,lgs2021-soz-tur-q07,lgs2021-soz-tur-q10,lgs2021-soz-tur-q11,lgs2021-soz-tur-q12,lgs2021-soz-tur-q15,lgs2021-soz-tur-q16,lgs2023-soz-tur-q03,lgs2024-soz-tur-q06,lgs2024-soz-tur-q08,lgs2024-soz-tur-q18,lgs2025-soz-tur-q09,lgs2025-soz-tur-q11,lgs2025-soz-tur-q13,lgs2026-soz-tur-q03,lgs2026-soz-tur-q05,lgs2026-soz-tur-q08,lgs2026-soz-tur-q10}'),
  ('8-turkce-u2-t4', '{lgs-tur-006,lgs2026-soz-tur-q12}'),
  ('8-turkce-u2-t5', '{lgs2023-soz-tur-q10,q-tur-002,q-tur-004}'),
  ('8-turkce-u3-t1', '{lgs2023-soz-tur-q11}'),
  ('8-turkce-u3-t2', '{lgs-tur-003,lgs-tur-008,lgs2018-soz-tur-q18,lgs2024-soz-tur-q09,lgs2025-soz-tur-q07}'),
  ('8-turkce-u3-t3', '{lgs2019-soz-tur-q06,lgs2020-soz-tur-q11,lgs2024-soz-tur-q10}'),
  ('8-turkce-u3-t4', '{lgs2020-soz-tur-q12}'),
  ('8-turkce-u4-t1', '{lgs-tur-004,lgs2018-soz-tur-q15,lgs2019-soz-tur-q10,q-tur-003}'),
  ('8-turkce-u4-t2', '{lgs-tur-007,lgs2020-soz-tur-q18}'),
  ('8-turkce-u4-t3', '{lgs2025-soz-tur-q19}'),
  ('8-turkce-u4-t4', '{lgs-tur-001,lgs-tur-010,lgs2019-soz-tur-q03,lgs2024-soz-tur-q04,lgs2025-soz-tur-q05}'),
  ('8-turkce-u4-t5', '{lgs2019-soz-tur-q11,lgs2020-soz-tur-q04,lgs2021-soz-tur-q09,lgs2022-soz-tur-q10}'),
  ('8-turkce-u5-t1', '{lgs2018-soz-tur-q16,lgs2019-soz-tur-q13,lgs2022-soz-tur-q17,lgs2026-soz-tur-q17}'),
  ('8-turkce-u5-t2', '{lgs2018-soz-tur-q17,lgs2019-soz-tur-q12,lgs2020-soz-tur-q17,lgs2023-soz-tur-q19}'),
  ('8-turkce-u5-t3', '{lgs2018-soz-tur-q09,lgs2019-soz-tur-q14,lgs2020-soz-tur-q08,lgs2020-soz-tur-q14,lgs2021-soz-tur-q04,lgs2021-soz-tur-q14,lgs2022-soz-tur-q12,lgs2023-soz-tur-q01,lgs2024-soz-tur-q12,lgs2025-soz-tur-q01,lgs2026-soz-tur-q01}'),
  ('8-turkce-u5-t4', '{lgs2018-soz-tur-q12,lgs2019-soz-tur-q04,lgs2019-soz-tur-q05,lgs2019-soz-tur-q17,lgs2019-soz-tur-q19,lgs2020-soz-tur-q06,lgs2020-soz-tur-q07,lgs2020-soz-tur-q10,lgs2020-soz-tur-q13,lgs2020-soz-tur-q15,lgs2020-soz-tur-q16,lgs2021-soz-tur-q17,lgs2021-soz-tur-q18,lgs2021-soz-tur-q19,lgs2022-soz-tur-q04,lgs2022-soz-tur-q07,lgs2022-soz-tur-q15,lgs2022-soz-tur-q16,lgs2023-soz-tur-q14,lgs2023-soz-tur-q16,lgs2023-soz-tur-q17,lgs2024-soz-tur-q01,lgs2024-soz-tur-q14,lgs2024-soz-tur-q15,lgs2025-soz-tur-q14,lgs2025-soz-tur-q15,lgs2026-soz-tur-q14,lgs2026-soz-tur-q15}')
) v(topic, ids);

-- Açık bir kişisel görevin sayacı etiketle hesaplanır; yarıda kalan görev bozulmasın diye önce denetlenir.
DO $$
DECLARE v TEXT;
BEGIN
  IF to_regclass('public.school_tasks') IS NULL THEN RETURN; END IF;
  SELECT string_agg(DISTINCT s.full_name, ', ') INTO v
  FROM public.school_tasks k
  JOIN public.school_students s ON s.id = k.record_id
  WHERE k.due_at > now()
    AND EXISTS (SELECT 1 FROM public.questions q JOIN new_topics n ON n.id = q.id::text
      WHERE q.topic_id::text IS DISTINCT FROM n.topic AND k.topic_id IN (q.topic_id::text, n.topic));
  IF v IS NOT NULL THEN
    RAISE EXCEPTION 'Hiçbir şey değişmedi: süresi dolmamış kişisel görevi olan öğrenciler var (%). Görevler bitince yeniden çalıştırın.', v;
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS public.question_topics_backup (id TEXT PRIMARY KEY, topic_id TEXT, saved_at TIMESTAMPTZ NOT NULL DEFAULT now());
ALTER TABLE public.question_topics_backup ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.question_topics_backup FROM PUBLIC, anon, authenticated;

INSERT INTO public.question_topics_backup (id, topic_id)
SELECT q.id::text, q.topic_id::text FROM public.questions q JOIN new_topics n ON n.id = q.id::text
ON CONFLICT (id) DO NOTHING;

UPDATE public.questions q SET topic_id = n.topic
FROM new_topics n WHERE n.id = q.id::text AND q.topic_id::text IS DISTINCT FROM n.topic;

-- Yanlış defterindeki kayıtlar da doğru konuda görünsün
UPDATE public.mistake_records m SET topic_id = n.topic
FROM new_topics n WHERE n.id = m.question_id::text AND n.topic IS NOT NULL AND m.topic_id::text IS DISTINCT FROM n.topic;

COMMIT;

SELECT 'KONU ETİKETLERİ HAZIR' AS sonuc, count(*) AS soru, count(DISTINCT topic_id) AS konu, count(*) FILTER (WHERE topic_id IS NULL) AS konusuz
FROM public.questions;

-- Geri almak için (yalnızca gerekirse, başındaki -- işaretlerini kaldırarak):
-- UPDATE public.mistake_records m SET topic_id = b.topic_id FROM public.question_topics_backup b WHERE b.id = m.question_id::text AND b.topic_id IS NOT NULL;
-- UPDATE public.questions q SET topic_id = b.topic_id FROM public.question_topics_backup b WHERE b.id = q.id::text;
