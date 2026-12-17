-- ═══════════════════════════════════════════════════════════════════════════
-- SINAV KOÇUM — Tam Veritabanı Şeması
-- Yeni Supabase projesinde SQL Editor'a yapıştır ve çalıştır.
-- ═══════════════════════════════════════════════════════════════════════════

-- ── 1. app_users ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.app_users (
  id        UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email     TEXT,
  role      TEXT DEFAULT 'student',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ── 2. students ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.students (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id        UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  name           TEXT NOT NULL,
  grade          INTEGER NOT NULL CHECK (grade IN (7, 8)),
  avatar         JSONB,
  xp             INTEGER DEFAULT 0,
  level          INTEGER DEFAULT 1,
  streak         INTEGER DEFAULT 0,
  last_active_at TIMESTAMPTZ DEFAULT NOW(),
  settings       JSONB DEFAULT '{}',
  created_at     TIMESTAMPTZ DEFAULT NOW()
);

-- ── 3. app_settings ─────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.app_settings (
  key        TEXT PRIMARY KEY,
  value      JSONB,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ── 4. subjects ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.subjects (
  id             TEXT PRIMARY KEY,
  grade          INTEGER NOT NULL,
  code           TEXT NOT NULL,
  name           TEXT NOT NULL,
  short_name     TEXT,
  color          TEXT,
  icon           TEXT,
  is_lgs_subject BOOLEAN DEFAULT FALSE,
  "order"        INTEGER DEFAULT 0
);

-- ── 5. units ────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.units (
  id         TEXT PRIMARY KEY,
  subject_id TEXT REFERENCES public.subjects(id) ON DELETE CASCADE,
  name       TEXT NOT NULL,
  "order"    INTEGER DEFAULT 0
);

-- ── 6. topics ───────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.topics (
  id      TEXT PRIMARY KEY,
  unit_id TEXT REFERENCES public.units(id) ON DELETE CASCADE,
  name    TEXT NOT NULL,
  "order" INTEGER DEFAULT 0
);

-- ── 7. outcomes ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.outcomes (
  id          TEXT PRIMARY KEY,
  topic_id    TEXT REFERENCES public.topics(id) ON DELETE CASCADE,
  description TEXT NOT NULL,
  "order"     INTEGER DEFAULT 0
);

-- ── 8. questions ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.questions (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_code   TEXT NOT NULL,
  grade          INTEGER NOT NULL,
  topic_id       TEXT REFERENCES public.topics(id) ON DELETE SET NULL,
  difficulty     TEXT DEFAULT 'medium' CHECK (difficulty IN ('easy','medium','hard')),
  content_text   TEXT NOT NULL,
  content_image  TEXT,
  options        JSONB NOT NULL,
  correct_answer TEXT NOT NULL,
  explanation    TEXT,
  source         TEXT,
  tags           TEXT[] DEFAULT '{}',
  page_image_url TEXT,
  created_at     TIMESTAMPTZ DEFAULT NOW()
);

-- ── 9. quiz_sessions ────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.quiz_sessions (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id   UUID REFERENCES public.students(id) ON DELETE CASCADE,
  mode         TEXT,
  subject_code TEXT,
  topic_id     TEXT,
  started_at   TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  question_ids TEXT[] DEFAULT '{}',
  answers      JSONB DEFAULT '[]',
  score        INTEGER DEFAULT 0
);

-- ── 10. xp_log ──────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.xp_log (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id  UUID REFERENCES public.students(id) ON DELETE CASCADE,
  amount      INTEGER NOT NULL,
  source      TEXT,
  description TEXT,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- ── 11. student_stats ───────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.student_stats (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id          UUID REFERENCES public.students(id) ON DELETE CASCADE,
  date                DATE NOT NULL,
  questions_answered  INTEGER DEFAULT 0,
  correct             INTEGER DEFAULT 0,
  wrong               INTEGER DEFAULT 0,
  xp_earned           INTEGER DEFAULT 0,
  UNIQUE (student_id, date)
);

-- ── 12. topic_mastery ───────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.topic_mastery (
  id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id           UUID REFERENCES public.students(id) ON DELETE CASCADE,
  topic_id             TEXT REFERENCES public.topics(id) ON DELETE CASCADE,
  subject_code         TEXT,
  score                NUMERIC DEFAULT 0,
  level                TEXT DEFAULT 'beginner',
  total_attempts       INTEGER DEFAULT 0,
  correct_attempts     INTEGER DEFAULT 0,
  last_studied_at      TIMESTAMPTZ DEFAULT NOW(),
  next_review_at       TIMESTAMPTZ DEFAULT NOW(),
  review_interval_days INTEGER DEFAULT 1,
  updated_at           TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (student_id, topic_id)
);

-- ── 13. student_achievements ────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.student_achievements (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id     UUID REFERENCES public.students(id) ON DELETE CASCADE,
  achievement_id TEXT NOT NULL,
  earned_at      TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (student_id, achievement_id)
);

-- ── 14. mistake_records ─────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.mistake_records (
  id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id           UUID REFERENCES public.students(id) ON DELETE CASCADE,
  question_id          TEXT,
  subject_code         TEXT,
  topic_id             TEXT,
  wrong_answer         TEXT,
  type                 TEXT DEFAULT 'concept_confusion',
  last_encountered_at  TIMESTAMPTZ DEFAULT NOW(),
  next_review_at       TIMESTAMPTZ DEFAULT NOW(),
  review_count         INTEGER DEFAULT 0,
  consecutive_correct  INTEGER DEFAULT 0,
  is_solved            BOOLEAN DEFAULT FALSE,
  created_at           TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (student_id, question_id)
);

-- ── 15. favorite_questions ──────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.favorite_questions (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id  UUID REFERENCES public.students(id) ON DELETE CASCADE,
  question_id UUID REFERENCES public.questions(id) ON DELETE CASCADE,
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (student_id, question_id)
);

-- ── 16. exam_definitions ────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.exam_definitions (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  type                TEXT NOT NULL,
  title               TEXT NOT NULL,
  description         TEXT,
  subjects            JSONB DEFAULT '[]',
  question_count      INTEGER DEFAULT 0,
  time_limit_seconds  INTEGER DEFAULT 0,
  sessions            JSONB DEFAULT '[]',
  metadata            JSONB DEFAULT '{}',
  is_active           BOOLEAN DEFAULT TRUE,
  created_at          TIMESTAMPTZ DEFAULT NOW()
);

-- ── 17. exam_attempts ───────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.exam_attempts (
  id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  exam_definition_id      UUID REFERENCES public.exam_definitions(id) ON DELETE CASCADE,
  student_id              UUID REFERENCES public.students(id) ON DELETE CASCADE,
  state                   TEXT DEFAULT 'in_progress',
  started_at              TIMESTAMPTZ DEFAULT NOW(),
  completed_at            TIMESTAMPTZ,
  answers                 JSONB DEFAULT '{}',
  current_question_index  INTEGER DEFAULT 0,
  current_session_index   INTEGER DEFAULT 0,
  time_remaining_seconds  INTEGER DEFAULT 0,
  is_timer_paused         BOOLEAN DEFAULT FALSE
);

-- ── 18. exam_results ────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.exam_results (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  attempt_id          UUID REFERENCES public.exam_attempts(id) ON DELETE CASCADE,
  student_id          UUID REFERENCES public.students(id) ON DELETE CASCADE,
  exam_definition_id  UUID REFERENCES public.exam_definitions(id) ON DELETE CASCADE,
  correct             INTEGER DEFAULT 0,
  wrong               INTEGER DEFAULT 0,
  empty               INTEGER DEFAULT 0,
  total_questions     INTEGER DEFAULT 0,
  net_score           NUMERIC DEFAULT 0,
  accuracy_percent    NUMERIC DEFAULT 0,
  time_spent_seconds  INTEGER DEFAULT 0,
  subject_results     JSONB DEFAULT '{}',
  created_at          TIMESTAMPTZ DEFAULT NOW()
);

-- ── 19. licenses ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.licenses (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id  UUID REFERENCES public.students(id) ON DELETE CASCADE,
  license_key TEXT,
  activated_at TIMESTAMPTZ DEFAULT NOW(),
  expires_at  TIMESTAMPTZ,
  is_active   BOOLEAN DEFAULT TRUE
);

-- ═══════════════════════════════════════════════════════════════════════════
-- ROW LEVEL SECURITY (RLS)
-- ═══════════════════════════════════════════════════════════════════════════

-- Her tablo için RLS aktif et
ALTER TABLE public.app_users           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.students            ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.app_settings        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subjects            ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.units               ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.topics              ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.outcomes            ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.questions           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiz_sessions       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.xp_log             ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_stats       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.topic_mastery       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mistake_records     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.favorite_questions  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exam_definitions    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exam_attempts       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exam_results        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.licenses            ENABLE ROW LEVEL SECURITY;

-- ── app_users: sadece kendi satırı ──────────────────────────────────────────
CREATE POLICY "app_users_self" ON public.app_users
  FOR ALL USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- ── students: kendi user_id'sine ait profiller ──────────────────────────────
CREATE POLICY "students_owner" ON public.students
  FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- ── app_settings: herkes okur, herkes yazar (global ayarlar) ────────────────
CREATE POLICY "app_settings_all" ON public.app_settings
  FOR ALL USING (true) WITH CHECK (true);

-- ── Müfredat tabloları: herkes okur ─────────────────────────────────────────
CREATE POLICY "subjects_read"  ON public.subjects  FOR SELECT USING (true);
CREATE POLICY "units_read"     ON public.units     FOR SELECT USING (true);
CREATE POLICY "topics_read"    ON public.topics    FOR SELECT USING (true);
CREATE POLICY "outcomes_read"  ON public.outcomes  FOR SELECT USING (true);

-- ── questions: herkes okur, giriş yapmış kullanıcı yazar ────────────────────
CREATE POLICY "questions_read"  ON public.questions FOR SELECT USING (true);
CREATE POLICY "questions_write" ON public.questions
  FOR ALL USING (auth.uid() IS NOT NULL) WITH CHECK (auth.uid() IS NOT NULL);

-- ── Öğrenciye ait tablolar: kendi student_id'leri üzerinde ──────────────────
-- NOT: WITH CHECK olmadan FOR ALL USING INSERT/UPSERT'i reddeder!

CREATE POLICY "quiz_sessions_owner" ON public.quiz_sessions
  FOR ALL
  USING (student_id IN (SELECT id FROM public.students WHERE user_id = auth.uid()))
  WITH CHECK (student_id IN (SELECT id FROM public.students WHERE user_id = auth.uid()));

CREATE POLICY "xp_log_owner" ON public.xp_log
  FOR ALL
  USING (student_id IN (SELECT id FROM public.students WHERE user_id = auth.uid()))
  WITH CHECK (student_id IN (SELECT id FROM public.students WHERE user_id = auth.uid()));

CREATE POLICY "student_stats_owner" ON public.student_stats
  FOR ALL
  USING (student_id IN (SELECT id FROM public.students WHERE user_id = auth.uid()))
  WITH CHECK (student_id IN (SELECT id FROM public.students WHERE user_id = auth.uid()));

CREATE POLICY "topic_mastery_owner" ON public.topic_mastery
  FOR ALL
  USING (student_id IN (SELECT id FROM public.students WHERE user_id = auth.uid()))
  WITH CHECK (student_id IN (SELECT id FROM public.students WHERE user_id = auth.uid()));

CREATE POLICY "student_achievements_owner" ON public.student_achievements
  FOR ALL
  USING (student_id IN (SELECT id FROM public.students WHERE user_id = auth.uid()))
  WITH CHECK (student_id IN (SELECT id FROM public.students WHERE user_id = auth.uid()));

CREATE POLICY "mistake_records_owner" ON public.mistake_records
  FOR ALL
  USING (student_id IN (SELECT id FROM public.students WHERE user_id = auth.uid()))
  WITH CHECK (student_id IN (SELECT id FROM public.students WHERE user_id = auth.uid()));

CREATE POLICY "favorite_questions_owner" ON public.favorite_questions
  FOR ALL
  USING (student_id IN (SELECT id FROM public.students WHERE user_id = auth.uid()))
  WITH CHECK (student_id IN (SELECT id FROM public.students WHERE user_id = auth.uid()));

CREATE POLICY "exam_attempts_owner" ON public.exam_attempts
  FOR ALL
  USING (student_id IN (SELECT id FROM public.students WHERE user_id = auth.uid()))
  WITH CHECK (student_id IN (SELECT id FROM public.students WHERE user_id = auth.uid()));

CREATE POLICY "exam_results_owner" ON public.exam_results
  FOR ALL
  USING (student_id IN (SELECT id FROM public.students WHERE user_id = auth.uid()))
  WITH CHECK (student_id IN (SELECT id FROM public.students WHERE user_id = auth.uid()));

CREATE POLICY "licenses_owner" ON public.licenses
  FOR ALL
  USING (student_id IN (SELECT id FROM public.students WHERE user_id = auth.uid()))
  WITH CHECK (student_id IN (SELECT id FROM public.students WHERE user_id = auth.uid()));

-- ── exam_definitions: herkes okur ───────────────────────────────────────────
CREATE POLICY "exam_definitions_read" ON public.exam_definitions
  FOR SELECT USING (true);
CREATE POLICY "exam_definitions_write" ON public.exam_definitions
  FOR ALL USING (auth.uid() IS NOT NULL) WITH CHECK (auth.uid() IS NOT NULL);

-- ═══════════════════════════════════════════════════════════════════════════
-- İNDEKSLER (performans)
-- ═══════════════════════════════════════════════════════════════════════════
CREATE INDEX IF NOT EXISTS idx_students_user_id        ON public.students(user_id);
CREATE INDEX IF NOT EXISTS idx_quiz_sessions_student   ON public.quiz_sessions(student_id);
CREATE INDEX IF NOT EXISTS idx_xp_log_student          ON public.xp_log(student_id);
CREATE INDEX IF NOT EXISTS idx_topic_mastery_student   ON public.topic_mastery(student_id);
CREATE INDEX IF NOT EXISTS idx_mistake_records_student ON public.mistake_records(student_id);
CREATE INDEX IF NOT EXISTS idx_favorite_q_student      ON public.favorite_questions(student_id);
CREATE INDEX IF NOT EXISTS idx_questions_subject       ON public.questions(subject_code, grade);
CREATE INDEX IF NOT EXISTS idx_exam_attempts_student   ON public.exam_attempts(student_id);
