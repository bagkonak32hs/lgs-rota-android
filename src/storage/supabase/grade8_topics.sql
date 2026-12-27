-- 8. sınıf: 5 yeni ünite, 14 yeni konu ve konusu boş 49 sorunun etiketi.
-- Yalnızca ekler; mevcut ünite, konu ve etiketli sorulara dokunmaz. Tekrar çalıştırmak zararsızdır.
-- Metni bozuk olduğu için öğrenciye hiç gösterilmeyen 50 soru bilerek konusuz bırakıldı.
BEGIN;

INSERT INTO public.units (id, subject_id, name, "order") VALUES
  ('8-fen-u8', '8-fen', 'Basit Makineler', 8),
  ('8-fen-u9', '8-fen', 'Enerji Dönüşümleri ve Çevre Bilimi', 9),
  ('8-ingilizce-u11', '8-ingilizce', 'Ünite 8 — On the Phone', 8),
  ('8-ingilizce-u12', '8-ingilizce', 'Ünite 9 — Adventures', 9),
  ('8-ingilizce-u13', '8-ingilizce', 'Ünite 10 — Grammar and Vocabulary', 10)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.topics (id, unit_id, name, "order") VALUES
  ('8-fen-u8-t1', '8-fen-u8', 'Basit Makineler', 1),
  ('8-fen-u9-t1', '8-fen-u9', 'Besin Zinciri ve Enerji Akışı', 1),
  ('8-fen-u9-t2', '8-fen-u9', 'Fotosentez ve Solunum', 2),
  ('8-fen-u9-t3', '8-fen-u9', 'Madde Döngüleri ve Sürdürülebilir Yaşam', 3),
  ('8-fen-u2-t5', '8-fen-u2', 'Biyoteknoloji', 5),
  ('8-fen-u2-t6', '8-fen-u2', 'Adaptasyon', 6),
  ('8-fen-u4-t5', '8-fen-u4', 'Periyodik Sistem', 5),
  ('8-fen-u4-t6', '8-fen-u4', 'Maddenin Isı ile Etkileşimi', 6),
  ('8-matematik-u7-t5', '8-matematik-u7', 'Üçgende Açı-Kenar İlişkileri', 5),
  ('8-tarih-u1-t4', '8-tarih-u1', 'Osmanlı Devleti''nin Son Dönemi ve Fikir Akımları', 4),
  ('8-tarih-u3-t4', '8-tarih-u3', 'Millî Mücadele''nin Sanata ve Edebiyata Yansıması', 4),
  ('8-ingilizce-u11-t1', '8-ingilizce-u11', 'Phone Conversations', 1),
  ('8-ingilizce-u12-t1', '8-ingilizce-u12', 'Extreme Sports and Adventures', 1),
  ('8-ingilizce-u13-t1', '8-ingilizce-u13', 'Grammar and Vocabulary', 1)
ON CONFLICT (id) DO NOTHING;

CREATE TEMP TABLE new_topics (id TEXT PRIMARY KEY, topic TEXT NOT NULL) ON COMMIT DROP;
INSERT INTO new_topics VALUES
  ('lgs-ing-001', '8-ingilizce-u13-t1'),
  ('lgs-ing-002', '8-ingilizce-u13-t1'),
  ('lgs-ing-005', '8-ingilizce-u13-t1'),
  ('lgs-ing-006', '8-ingilizce-u13-t1'),
  ('lgs-ing-007', '8-ingilizce-u13-t1'),
  ('lgs-ing-008', '8-ingilizce-u13-t1'),
  ('lgs2018-say-mat-q18', '8-matematik-u7-t5'),
  ('lgs2018-soz-tur-q07', '8-turkce-u2-t2'),
  ('lgs2018-soz-tur-q08', '8-turkce-u4-t5'),
  ('lgs2019-say-mat-q05', '8-matematik-u4-t2'),
  ('lgs2020-soz-tar-q02', '8-tarih-u1-t4'),
  ('lgs2021-say-mat-q09', '8-matematik-u2-t1'),
  ('lgs2021-say-mat-q16', '8-matematik-u7-t5'),
  ('lgs2021-soz-tar-q04', '8-tarih-u3-t4'),
  ('lgs2021-soz-tar-q05', '8-tarih-u3-t4'),
  ('lgs2022-say-fen-q04', '8-fen-u2-t5'),
  ('lgs2022-say-fen-q06', '8-fen-u9-t2'),
  ('lgs2022-say-fen-q07', '8-fen-u9-t3'),
  ('lgs2022-say-fen-q08', '8-fen-u9-t3'),
  ('lgs2022-say-fen-q12', '8-fen-u8-t1'),
  ('lgs2022-say-fen-q13', '8-fen-u8-t1'),
  ('lgs2022-say-fen-q16', '8-fen-u4-t5'),
  ('lgs2022-say-fen-q20', '8-fen-u4-t6'),
  ('lgs2022-soz-ing-q02', '8-ingilizce-u11-t1'),
  ('lgs2023-say-fen-q07', '8-fen-u2-t5'),
  ('lgs2023-say-fen-q08', '8-fen-u2-t6'),
  ('lgs2023-soz-din-q01', '8-din-u1-t3'),
  ('lgs2023-soz-ing-q06', '8-ingilizce-u11-t1'),
  ('lgs2023-soz-ing-q07', '8-ingilizce-u11-t1'),
  ('lgs2024-say-fen-q07', '8-fen-u9-t3'),
  ('lgs2024-say-fen-q12', '8-fen-u8-t1'),
  ('lgs2024-say-fen-q16', '8-fen-u4-t5'),
  ('lgs2024-soz-ing-q04', '8-ingilizce-u2-t1'),
  ('lgs2024-soz-ing-q06', '8-ingilizce-u12-t1'),
  ('lgs2025-say-fen-q04', '8-fen-u9-t1'),
  ('lgs2025-say-fen-q06', '8-fen-u9-t3'),
  ('lgs2025-say-fen-q11', '8-fen-u8-t1'),
  ('lgs2025-say-fen-q12', '8-fen-u8-t1'),
  ('lgs2025-say-mat-q16', '8-matematik-u7-t5'),
  ('lgs2025-soz-ing-q05', '8-ingilizce-u11-t1'),
  ('lgs2025-soz-ing-q08', '8-ingilizce-u12-t1'),
  ('lgs2026-say-fen-q06', '8-fen-u9-t3'),
  ('lgs2026-say-fen-q11', '8-fen-u8-t1'),
  ('lgs2026-say-fen-q12', '8-fen-u8-t1'),
  ('lgs2026-soz-din-q07', '8-din-u3-t1'),
  ('lgs2026-soz-ing-q04', '8-ingilizce-u11-t1'),
  ('lgs2026-soz-ing-q06', '8-ingilizce-u12-t1'),
  ('q-ing-001', '8-ingilizce-u13-t1'),
  ('q-ing-002', '8-ingilizce-u13-t1');

UPDATE public.questions q SET topic_id = n.topic
FROM new_topics n WHERE n.id = q.id::text AND q.topic_id IS NULL;

-- Bu sorularda şimdiden yanlış yapan öğrencinin defterinde de konu görünsün
UPDATE public.mistake_records m SET topic_id = n.topic
FROM new_topics n WHERE n.id = m.question_id::text AND COALESCE(m.topic_id::text, '') = '';

COMMIT;

SELECT '8. SINIF KONULARI HAZIR' AS sonuc,
  (SELECT count(*) FROM public.topics WHERE id::text IN ('8-fen-u8-t1', '8-fen-u9-t1', '8-fen-u9-t2', '8-fen-u9-t3', '8-fen-u2-t5', '8-fen-u2-t6', '8-fen-u4-t5', '8-fen-u4-t6', '8-matematik-u7-t5', '8-tarih-u1-t4', '8-tarih-u3-t4', '8-ingilizce-u11-t1', '8-ingilizce-u12-t1', '8-ingilizce-u13-t1')) AS yeni_konu,
  count(*) FILTER (WHERE topic_id IS NOT NULL) AS etiketli_soru,
  count(*) FILTER (WHERE topic_id IS NULL) AS konusuz_kalan
FROM public.questions WHERE grade = 8;
