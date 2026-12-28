-- curriculum_7_8.sql değişikliğini geri alır. Öğrenci kaydı ve soru silmez:
-- yeni konular arşive alınır, yeni sorular testlerden çıkar; eski ad, sıra ve etiketler yedekten aynen döner.
BEGIN;

UPDATE public.units u SET subject_id = b.old->>'subject_id', name = b.old->>'name', "order" = (b.old->>'order')::int
FROM public.curriculum_backup b WHERE b.kind = 'unit' AND b.id = u.id::text;
UPDATE public.topics t SET unit_id = b.old->>'unit_id', name = b.old->>'name', "order" = (b.old->>'order')::int
FROM public.curriculum_backup b WHERE b.kind = 'topic' AND b.id = t.id::text;
UPDATE public.questions x SET topic_id = b.old->>'topic_id', grade = (b.old->>'grade')::int
FROM public.curriculum_backup b WHERE b.kind = 'question' AND b.id = x.id::text;
UPDATE public.mistake_records m SET topic_id = b.old->>'topic_id'
FROM public.curriculum_backup b WHERE b.kind = 'mistake' AND b.id = m.id::text;
UPDATE public.school_assignments a SET topic_id = b.old->>'topic_id'
FROM public.curriculum_backup b WHERE b.kind = 'assignment' AND b.id = a.id::text;
UPDATE public.school_tasks a SET topic_id = b.old->>'topic_id'
FROM public.curriculum_backup b WHERE b.kind = 'task' AND b.id = a.id::text;

UPDATE public.topics SET unit_id = 'arsiv-' || left(id::text, 1) WHERE id::text IN ('8-matematik-u3-t3', '8-matematik-u5-t3', '8-matematik-u5-t4', '8-matematik-u7-t6', '8-matematik-u12-t1', '8-matematik-u10-t3', '8-fen-u2-t7', '8-fen-u4-t7', '8-fen-u5-t5', '8-fen-u5-t6', '8-din-u5-t2', '8-din-u5-t1', '8-din-u7-t1', '8-din-u7-t2', '8-tarih-u6-t1', '8-tarih-u6-t2', '8-tarih-u8-t1', '8-tarih-u8-t2', '8-ingilizce-u14-t1', '8-turkce-u1-t5', '8-turkce-u4-t6', '8-turkce-u4-t7', '8-turkce-u5-t5', '7-din-u1-t4', '7-din-u1-t5', '7-din-u1-t6', '7-din-u3-t5', '7-din-u3-t6', '7-din-u5-t1', '7-din-u5-t2', '7-din-u5-t3', '7-din-u6-t1', '7-din-u6-t2', '7-fen-u6-t6', '7-fen-u6-t5', '7-fen-u5-t4', '7-fen-u4-t5', '7-fen-u4-t6', '7-sosyal-u1-t4', '7-sosyal-u1-t5', '7-sosyal-u2-t5', '7-sosyal-u5-t4', '7-sosyal-u5-t5', '7-sosyal-u5-t6', '7-sosyal-u4-t4', '7-sosyal-u8-t1', '7-sosyal-u8-t2', '7-sosyal-u8-t3', '7-ingilizce-u12-t1', '7-matematik-u6-t4', '7-matematik-u7-t6', '7-matematik-u9-t1', '7-matematik-u9-t2', '7-matematik-u9-t3', '7-matematik-u10-t1', '7-matematik-u10-t2', '7-matematik-u8-t4', '7-turkce-u2-t4', '7-turkce-u3-t5', '7-turkce-u3-t6');
UPDATE public.units SET subject_id = NULL WHERE id::text IN ('7-din-u5', '7-din-u6', '7-ingilizce-u12', '7-matematik-u10', '7-matematik-u9', '7-sosyal-u8', '8-din-u5', '8-din-u7', '8-ingilizce-u14', '8-matematik-u12', '8-tarih-u6', '8-tarih-u7', '8-tarih-u8');
UPDATE public.questions SET grade = 0 WHERE id::text LIKE 'm78-%';
DROP TABLE public.curriculum_backup;

COMMIT;
SELECT 'ESKİ KONU DÜZENİ GERİ GELDİ' AS sonuc;
