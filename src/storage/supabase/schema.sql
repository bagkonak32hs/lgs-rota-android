-- ============================================================
-- SINAV KOÇUM — Tam Veritabanı Şeması
-- Supabase SQL Editor'da çalıştırın
-- ============================================================

-- ── Müfredat ────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS subjects (
  id          TEXT PRIMARY KEY,
  grade       INTEGER NOT NULL,
  code        TEXT NOT NULL,
  name        TEXT NOT NULL,
  short_name  TEXT,
  color       TEXT,
  icon        TEXT,
  is_lgs_subject BOOLEAN DEFAULT false,
  "order"     INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS units (
  id          TEXT PRIMARY KEY,
  subject_id  TEXT REFERENCES subjects(id) ON DELETE CASCADE,
  name        TEXT NOT NULL,
  "order"     INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS topics (
  id       TEXT PRIMARY KEY,
  unit_id  TEXT REFERENCES units(id) ON DELETE CASCADE,
  name     TEXT NOT NULL,
  "order"  INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS outcomes (
  id          TEXT PRIMARY KEY,
  topic_id    TEXT REFERENCES topics(id) ON DELETE CASCADE,
  code        TEXT,
  description TEXT NOT NULL
);

-- ── Sorular ─────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS questions (
  id              TEXT PRIMARY KEY,
  subject_code    TEXT NOT NULL,
  grade           INTEGER NOT NULL,
  topic_id        TEXT,
  difficulty      TEXT DEFAULT 'medium',
  content_text    TEXT NOT NULL,
  content_image   TEXT,
  options         JSONB NOT NULL,
  correct_answer  TEXT NOT NULL,
  explanation     TEXT,
  source          TEXT,
  tags            TEXT[] DEFAULT '{}',
  page_image_url  TEXT,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_questions_subject_grade ON questions(subject_code, grade);
CREATE INDEX IF NOT EXISTS idx_questions_source        ON questions(source);

-- ── Kullanıcılar ─────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS app_users (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email        TEXT UNIQUE,
  role         TEXT DEFAULT 'student',
  created_at   TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS students (
  id             TEXT PRIMARY KEY,
  user_id        UUID REFERENCES app_users(id),
  name           TEXT NOT NULL,
  grade          INTEGER NOT NULL,
  avatar         TEXT,
  xp             INTEGER DEFAULT 0,
  level          INTEGER DEFAULT 1,
  streak         INTEGER DEFAULT 0,
  last_active_at TIMESTAMPTZ DEFAULT NOW(),
  settings       JSONB DEFAULT '{}',
  created_at     TIMESTAMPTZ DEFAULT NOW()
);

-- ── Lisanslar & Ödemeler ────────────────────────────────────

CREATE TABLE IF NOT EXISTS licenses (
  id            TEXT PRIMARY KEY,
  user_id       UUID REFERENCES app_users(id),
  student_id    TEXT REFERENCES students(id),
  edition       TEXT NOT NULL,
  customer_name TEXT,
  expires_at    TIMESTAMPTZ NOT NULL,
  issued_at     TIMESTAMPTZ DEFAULT NOW(),
  is_active     BOOLEAN DEFAULT true,
  raw_key       TEXT,
  features      JSONB
);

CREATE TABLE IF NOT EXISTS payments (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID REFERENCES app_users(id),
  license_id  UUID REFERENCES licenses(id),
  amount      DECIMAL(10,2) NOT NULL,
  currency    TEXT DEFAULT 'TRY',
  status      TEXT DEFAULT 'pending',
  provider    TEXT,
  provider_id TEXT,
  notes       TEXT,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- ── Sınavlar ────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS exam_definitions (
  id                   TEXT PRIMARY KEY,
  type                 TEXT NOT NULL,
  title                TEXT NOT NULL,
  description          TEXT,
  subjects             TEXT[] NOT NULL,
  question_count       INTEGER NOT NULL,
  time_limit_seconds   INTEGER NOT NULL,
  sessions             JSONB,
  metadata             JSONB DEFAULT '{}',
  is_active            BOOLEAN DEFAULT true,
  created_at           TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS exam_attempts (
  id                      TEXT PRIMARY KEY,
  exam_definition_id      TEXT REFERENCES exam_definitions(id),
  student_id              TEXT REFERENCES students(id),
  state                   TEXT DEFAULT 'in_progress',
  started_at              TIMESTAMPTZ DEFAULT NOW(),
  completed_at            TIMESTAMPTZ,
  answers                 JSONB DEFAULT '[]',
  current_question_index  INTEGER DEFAULT 0,
  current_session_index   INTEGER DEFAULT 0,
  time_remaining_seconds  INTEGER DEFAULT 0,
  is_timer_paused         BOOLEAN DEFAULT false
);

CREATE TABLE IF NOT EXISTS exam_results (
  id                  TEXT PRIMARY KEY,
  attempt_id          TEXT REFERENCES exam_attempts(id),
  student_id          TEXT REFERENCES students(id),
  exam_definition_id  TEXT,
  correct             INTEGER DEFAULT 0,
  wrong               INTEGER DEFAULT 0,
  empty               INTEGER DEFAULT 0,
  total_questions     INTEGER DEFAULT 0,
  net_score           DECIMAL(6,2) DEFAULT 0,
  accuracy_percent    INTEGER DEFAULT 0,
  time_spent_seconds  INTEGER DEFAULT 0,
  subject_results     JSONB DEFAULT '[]',
  created_at          TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_exam_results_student ON exam_results(student_id);

-- ── Alıştırmalar ─────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS quiz_sessions (
  id           TEXT PRIMARY KEY,
  student_id   TEXT REFERENCES students(id),
  mode         TEXT NOT NULL,
  subject_code TEXT,
  topic_id     TEXT,
  started_at   TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  question_ids TEXT[] DEFAULT '{}',
  answers      JSONB DEFAULT '[]',
  score        INTEGER DEFAULT 0
);

-- ── Gamification ─────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS xp_log (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id  TEXT REFERENCES students(id),
  amount      INTEGER NOT NULL,
  source      TEXT NOT NULL,
  description TEXT,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS student_achievements (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id     TEXT REFERENCES students(id),
  achievement_id TEXT NOT NULL,
  earned_at      TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(student_id, achievement_id)
);

-- ── İstatistikler ─────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS student_stats (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id          TEXT REFERENCES students(id),
  date                DATE NOT NULL,
  questions_answered  INTEGER DEFAULT 0,
  correct             INTEGER DEFAULT 0,
  wrong               INTEGER DEFAULT 0,
  time_spent_seconds  INTEGER DEFAULT 0,
  xp_earned           INTEGER DEFAULT 0,
  UNIQUE(student_id, date)
);

-- ── Destek ───────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS support_tickets (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID REFERENCES app_users(id),
  student_id   TEXT REFERENCES students(id),
  subject      TEXT NOT NULL,
  message      TEXT NOT NULL,
  status       TEXT DEFAULT 'open',
  priority     TEXT DEFAULT 'normal',
  created_at   TIMESTAMPTZ DEFAULT NOW(),
  resolved_at  TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS support_replies (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id   UUID REFERENCES support_tickets(id) ON DELETE CASCADE,
  sender_role TEXT NOT NULL,
  message     TEXT NOT NULL,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- ── Konu Hakimiyeti ──────────────────────────────────────────

CREATE TABLE IF NOT EXISTS topic_mastery (
  id                    TEXT PRIMARY KEY,
  student_id            TEXT REFERENCES students(id) ON DELETE CASCADE,
  topic_id              TEXT NOT NULL,
  subject_code          TEXT NOT NULL,
  score                 INTEGER DEFAULT 0,
  level                 TEXT DEFAULT 'beginner',
  total_attempts        INTEGER DEFAULT 0,
  correct_attempts      INTEGER DEFAULT 0,
  last_studied_at       TIMESTAMPTZ DEFAULT NOW(),
  next_review_at        TIMESTAMPTZ DEFAULT NOW(),
  review_interval_days  INTEGER DEFAULT 1,
  updated_at            TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(student_id, topic_id)
);

CREATE INDEX IF NOT EXISTS idx_topic_mastery_student ON topic_mastery(student_id);

-- ── Yanlış Kayıtları ─────────────────────────────────────────

CREATE TABLE IF NOT EXISTS mistake_records (
  id                   TEXT PRIMARY KEY,
  student_id           TEXT REFERENCES students(id) ON DELETE CASCADE,
  question_id          TEXT NOT NULL,
  subject_code         TEXT NOT NULL,
  topic_id             TEXT NOT NULL,
  type                 TEXT NOT NULL DEFAULT 'concept_confusion',
  notes                TEXT,
  last_encountered_at  TIMESTAMPTZ DEFAULT NOW(),
  next_review_at       TIMESTAMPTZ DEFAULT NOW(),
  review_count         INTEGER DEFAULT 0,
  consecutive_correct  INTEGER DEFAULT 0,
  is_solved            BOOLEAN DEFAULT false,
  UNIQUE(student_id, question_id)
);

CREATE INDEX IF NOT EXISTS idx_mistake_records_student    ON mistake_records(student_id);
CREATE INDEX IF NOT EXISTS idx_mistake_records_review     ON mistake_records(student_id, next_review_at);

-- ── Favori Sorular ───────────────────────────────────────────

CREATE TABLE IF NOT EXISTS favorite_questions (
  id          TEXT PRIMARY KEY,
  student_id  TEXT REFERENCES students(id) ON DELETE CASCADE,
  question_id TEXT NOT NULL,
  added_at    TIMESTAMPTZ DEFAULT NOW(),
  note        TEXT,
  UNIQUE(student_id, question_id)
);

CREATE INDEX IF NOT EXISTS idx_favorite_questions_student ON favorite_questions(student_id);

-- ── Admin Ayarları ───────────────────────────────────────────

CREATE TABLE IF NOT EXISTS app_settings (
  key        TEXT PRIMARY KEY,
  value      JSONB,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
