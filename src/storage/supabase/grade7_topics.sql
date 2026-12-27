-- 7. sınıf: 8 yeni ünite, 14 yeni konu ve konusu boş 93 sorunun etiketi.
-- Yalnızca ekler; mevcut ünite, konu ve etiketli sorulara dokunmaz. Tekrar çalıştırmak zararsızdır.
BEGIN;

INSERT INTO public.units (id, subject_id, name, "order") VALUES
  ('7-fen-u7', '7-fen', 'Vücudumuzdaki Sistemler', 7),
  ('7-fen-u8', '7-fen', 'Elektriklenme', 8),
  ('7-fen-u9', '7-fen', 'Sürdürülebilir Yaşam ve Enerji', 9),
  ('7-ingilizce-u8', '7-ingilizce', 'Ünite 8 — School Life', 8),
  ('7-ingilizce-u9', '7-ingilizce', 'Ünite 9 — Classroom Life', 9),
  ('7-ingilizce-u10', '7-ingilizce', 'Ünite 10 — Personal Life and Well-Being', 10),
  ('7-ingilizce-u11', '7-ingilizce', 'Ünite 11 — Family Life and Home', 11),
  ('7-turkce-u7', '7-turkce', 'İletişim ve Medya', 7)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.topics (id, unit_id, name, "order") VALUES
  ('7-fen-u7-t1', '7-fen-u7', 'Sindirim Sistemi', 1),
  ('7-fen-u7-t2', '7-fen-u7', 'Dolaşım Sistemi', 2),
  ('7-fen-u7-t3', '7-fen-u7', 'Solunum Sistemi', 3),
  ('7-fen-u7-t4', '7-fen-u7', 'Boşaltım Sistemi', 4),
  ('7-fen-u7-t5', '7-fen-u7', 'Organ Bağışı ve Sağlıklı Yaşam', 5),
  ('7-fen-u8-t1', '7-fen-u8', 'Elektrik Yükleri', 1),
  ('7-fen-u8-t2', '7-fen-u8', 'Elektriklenme Çeşitleri', 2),
  ('7-fen-u9-t1', '7-fen-u9', 'Besin Zinciri ve Enerji Akışı', 1),
  ('7-fen-u9-t2', '7-fen-u9', 'Su Ayak İzi ve Tasarruf', 2),
  ('7-ingilizce-u8-t1', '7-ingilizce-u8', 'School Life and Activities', 1),
  ('7-ingilizce-u9-t1', '7-ingilizce-u9', 'Classroom Language and Objects', 1),
  ('7-ingilizce-u10-t1', '7-ingilizce-u10', 'Health and Daily Habits', 1),
  ('7-ingilizce-u11-t1', '7-ingilizce-u11', 'Family and Home', 1),
  ('7-turkce-u7-t1', '7-turkce-u7', 'İletişim, Haklar ve Medya Okuryazarlığı', 1)
ON CONFLICT (id) DO NOTHING;

CREATE TEMP TABLE new_topics (id TEXT PRIMARY KEY, topic TEXT NOT NULL) ON COMMIT DROP;
INSERT INTO new_topics VALUES
  ('b7-008-ing', '7-ingilizce-u9-t1'),
  ('b7-012-ing', '7-ingilizce-u8-t1'),
  ('b7-014-fen', '7-fen-u7-t1'),
  ('b7-016-ing', '7-ingilizce-u8-t1'),
  ('b7-024-ing', '7-ingilizce-u11-t1'),
  ('b7-026-fen', '7-fen-u7-t2'),
  ('b7-030-fen', '7-fen-u7-t2'),
  ('b7-036-ing', '7-ingilizce-u10-t1'),
  ('b7-042-fen', '7-fen-u9-t1'),
  ('b7-044-ing', '7-ingilizce-u10-t1'),
  ('b7-054-fen', '7-fen-u8-t2'),
  ('b7-056-ing', '7-ingilizce-u8-t1'),
  ('b7-058-fen', '7-fen-u9-t1'),
  ('b7-059-tur', '7-turkce-u7-t1'),
  ('b7-072-ing', '7-ingilizce-u10-t1'),
  ('b7-074-fen', '7-fen-u9-t2'),
  ('b7-080-ing', '7-ingilizce-u8-t1'),
  ('b7-083-tur', '7-turkce-u7-t1'),
  ('b7-084-ing', '7-ingilizce-u10-t1'),
  ('b7-086-fen', '7-fen-u7-t4'),
  ('b7-088-ing', '7-ingilizce-u11-t1'),
  ('b7-092-ing', '7-ingilizce-u11-t1'),
  ('b7-094-fen', '7-fen-u7-t2'),
  ('b7-100-ing', '7-ingilizce-u11-t1'),
  ('b7-102-fen', '7-fen-u8-t2'),
  ('b7-106-fen', '7-fen-u8-t2'),
  ('b7-108-ing', '7-ingilizce-u8-t1'),
  ('b7-112-ing', '7-ingilizce-u11-t1'),
  ('b7-114-fen', '7-fen-u8-t2'),
  ('b7-115-tur', '7-turkce-u7-t1'),
  ('b7-116-ing', '7-ingilizce-u10-t1'),
  ('b7-126-fen', '7-fen-u8-t2'),
  ('b7-130-fen', '7-fen-u9-t1'),
  ('b7-134-fen', '7-fen-u7-t1'),
  ('b7-138-fen', '7-fen-u9-t2'),
  ('b7-142-fen', '7-fen-u8-t1'),
  ('b7-147-tur', '7-turkce-u3-t4'),
  ('b7-148-ing', '7-ingilizce-u10-t1'),
  ('b7-150-fen', '7-fen-u9-t1'),
  ('b7-152-ing', '7-ingilizce-u10-t1'),
  ('b7-160-ing', '7-ingilizce-u9-t1'),
  ('b7-163-tur', '7-turkce-u7-t1'),
  ('b7-164-ing', '7-ingilizce-u9-t1'),
  ('b7-166-fen', '7-fen-u7-t1'),
  ('b7-172-ing', '7-ingilizce-u11-t1'),
  ('b7-174-fen', '7-fen-u7-t3'),
  ('b7-178-fen', '7-fen-u8-t1'),
  ('b7-184-ing', '7-ingilizce-u9-t1'),
  ('b7-190-fen', '7-fen-u7-t5'),
  ('b7-196-ing', '7-ingilizce-u8-t1'),
  ('b7-200-ing', '7-ingilizce-u10-t1'),
  ('b7-206-fen', '7-fen-u8-t1'),
  ('b7-208-ing', '7-ingilizce-u8-t1'),
  ('b7-216-ing', '7-ingilizce-u8-t1'),
  ('b7-220-ing', '7-ingilizce-u9-t1'),
  ('b7-222-fen', '7-fen-u8-t1'),
  ('b7-226-fen', '7-fen-u7-t3'),
  ('b7-228-ing', '7-ingilizce-u11-t1'),
  ('b7-230-fen', '7-fen-u7-t5'),
  ('b7-232-ing', '7-ingilizce-u9-t1'),
  ('b7-238-fen', '7-fen-u9-t1'),
  ('b7-250-fen', '7-fen-u7-t2'),
  ('b7-252-ing', '7-ingilizce-u10-t1'),
  ('b7-264-ing', '7-ingilizce-u11-t1'),
  ('b7-268-ing', '7-ingilizce-u9-t1'),
  ('b7-274-fen', '7-fen-u8-t1'),
  ('b7-280-ing', '7-ingilizce-u10-t1'),
  ('b7-282-fen', '7-fen-u7-t1'),
  ('b7-284-ing', '7-ingilizce-u10-t1'),
  ('b7-288-ing', '7-ingilizce-u9-t1'),
  ('b7-290-fen', '7-fen-u7-t3'),
  ('b7-300-ing', '7-ingilizce-u9-t1'),
  ('b7-302-fen', '7-fen-u7-t1'),
  ('b7-306-fen', '7-fen-u8-t1'),
  ('b7-308-ing', '7-ingilizce-u10-t1'),
  ('b7-314-fen', '7-fen-u9-t1'),
  ('b7-320-ing', '7-ingilizce-u11-t1'),
  ('b7-322-fen', '7-fen-u7-t4'),
  ('b7-324-ing', '7-ingilizce-u10-t1'),
  ('b7-326-fen', '7-fen-u7-t3'),
  ('b7-342-fen', '7-fen-u7-t2'),
  ('b7-344-ing', '7-ingilizce-u9-t1'),
  ('b7-350-fen', '7-fen-u7-t4'),
  ('b7-354-fen', '7-fen-u8-t2'),
  ('b7-362-fen', '7-fen-u7-t1'),
  ('b7-368-ing', '7-ingilizce-u8-t1'),
  ('b7-372-ing', '7-ingilizce-u11-t1'),
  ('b7-376-ing', '7-ingilizce-u9-t1'),
  ('b7-380-ing', '7-ingilizce-u11-t1'),
  ('b7-384-ing', '7-ingilizce-u8-t1'),
  ('b7-392-ing', '7-ingilizce-u8-t1'),
  ('b7-395-tur', '7-turkce-u7-t1'),
  ('b7-400-ing', '7-ingilizce-u8-t1');

UPDATE public.questions q SET topic_id = n.topic
FROM new_topics n WHERE n.id = q.id::text AND q.topic_id IS NULL;

-- Bu sorularda şimdiden yanlış yapan öğrencinin defterinde de konu görünsün
UPDATE public.mistake_records m SET topic_id = n.topic
FROM new_topics n WHERE n.id = m.question_id::text AND m.topic_id IS NULL;

COMMIT;

SELECT '7. SINIF KONULARI HAZIR' AS sonuc, count(*) AS soru, count(*) FILTER (WHERE topic_id IS NULL) AS konusuz
FROM public.questions WHERE id::text LIKE 'b7-%';
