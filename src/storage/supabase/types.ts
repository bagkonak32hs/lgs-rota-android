export type Json = string | number | boolean | null | { [key: string]: Json } | Json[]

export interface Database {
  public: {
    Tables: {
      subjects: {
        Row: { id: string; grade: number; code: string; name: string; short_name: string | null; color: string | null; icon: string | null; is_lgs_subject: boolean; order: number }
        Insert: Omit<Database['public']['Tables']['subjects']['Row'], never>
        Update: Partial<Database['public']['Tables']['subjects']['Row']>
      }
      units: {
        Row: { id: string; subject_id: string; name: string; order: number }
        Insert: Omit<Database['public']['Tables']['units']['Row'], never>
        Update: Partial<Database['public']['Tables']['units']['Row']>
      }
      topics: {
        Row: { id: string; unit_id: string; name: string; order: number }
        Insert: Omit<Database['public']['Tables']['topics']['Row'], never>
        Update: Partial<Database['public']['Tables']['topics']['Row']>
      }
      outcomes: {
        Row: { id: string; topic_id: string; code: string | null; description: string }
        Insert: Omit<Database['public']['Tables']['outcomes']['Row'], never>
        Update: Partial<Database['public']['Tables']['outcomes']['Row']>
      }
      questions: {
        Row: { id: string; subject_code: string; grade: number; topic_id: string | null; difficulty: string; content_text: string; content_image: string | null; options: Json; correct_answer: string; explanation: string | null; source: string | null; tags: string[]; page_image_url: string | null; created_at: string }
        Insert: Omit<Database['public']['Tables']['questions']['Row'], 'created_at'>
        Update: Partial<Database['public']['Tables']['questions']['Row']>
      }
      app_users: {
        Row: { id: string; email: string | null; role: string; created_at: string }
        Insert: Omit<Database['public']['Tables']['app_users']['Row'], 'id' | 'created_at'>
        Update: Partial<Database['public']['Tables']['app_users']['Row']>
      }
      students: {
        Row: { id: string; user_id: string | null; name: string; grade: number; avatar: string | null; xp: number; level: number; streak: number; last_active_at: string; settings: Json; created_at: string }
        Insert: Omit<Database['public']['Tables']['students']['Row'], 'created_at'>
        Update: Partial<Database['public']['Tables']['students']['Row']>
      }
      licenses: {
        Row: { id: string; user_id: string | null; student_id: string | null; edition: string; customer_name: string | null; expires_at: string; issued_at: string; is_active: boolean; raw_key: string | null; features: Json | null }
        Insert: Omit<Database['public']['Tables']['licenses']['Row'], 'issued_at'>
        Update: Partial<Database['public']['Tables']['licenses']['Row']>
      }
      payments: {
        Row: { id: string; user_id: string | null; license_id: string | null; amount: number; currency: string; status: string; provider: string | null; provider_id: string | null; notes: string | null; created_at: string }
        Insert: Omit<Database['public']['Tables']['payments']['Row'], 'id' | 'created_at'>
        Update: Partial<Database['public']['Tables']['payments']['Row']>
      }
      exam_definitions: {
        Row: { id: string; type: string; title: string; description: string | null; subjects: string[]; question_count: number; time_limit_seconds: number; sessions: Json | null; metadata: Json; is_active: boolean; created_at: string }
        Insert: Omit<Database['public']['Tables']['exam_definitions']['Row'], 'created_at'>
        Update: Partial<Database['public']['Tables']['exam_definitions']['Row']>
      }
      exam_attempts: {
        Row: { id: string; exam_definition_id: string | null; student_id: string | null; state: string; started_at: string; completed_at: string | null; answers: Json; current_question_index: number; current_session_index: number; time_remaining_seconds: number; is_timer_paused: boolean }
        Insert: Omit<Database['public']['Tables']['exam_attempts']['Row'], 'started_at'>
        Update: Partial<Database['public']['Tables']['exam_attempts']['Row']>
      }
      exam_results: {
        Row: { id: string; attempt_id: string | null; student_id: string | null; exam_definition_id: string | null; correct: number; wrong: number; empty: number; total_questions: number; net_score: number; accuracy_percent: number; time_spent_seconds: number; subject_results: Json; created_at: string }
        Insert: Omit<Database['public']['Tables']['exam_results']['Row'], 'created_at'>
        Update: Partial<Database['public']['Tables']['exam_results']['Row']>
      }
      quiz_sessions: {
        Row: { id: string; student_id: string | null; mode: string; subject_code: string | null; topic_id: string | null; started_at: string; completed_at: string | null; question_ids: string[]; answers: Json; score: number }
        Insert: Omit<Database['public']['Tables']['quiz_sessions']['Row'], 'started_at'>
        Update: Partial<Database['public']['Tables']['quiz_sessions']['Row']>
      }
      xp_log: {
        Row: { id: string; student_id: string | null; amount: number; source: string; description: string | null; created_at: string }
        Insert: Omit<Database['public']['Tables']['xp_log']['Row'], 'id' | 'created_at'>
        Update: Partial<Database['public']['Tables']['xp_log']['Row']>
      }
      student_achievements: {
        Row: { id: string; student_id: string | null; achievement_id: string; earned_at: string }
        Insert: Omit<Database['public']['Tables']['student_achievements']['Row'], 'id' | 'earned_at'>
        Update: Partial<Database['public']['Tables']['student_achievements']['Row']>
      }
      student_stats: {
        Row: { id: string; student_id: string | null; date: string; questions_answered: number; correct: number; wrong: number; time_spent_seconds: number; xp_earned: number }
        Insert: Omit<Database['public']['Tables']['student_stats']['Row'], 'id'>
        Update: Partial<Database['public']['Tables']['student_stats']['Row']>
      }
      support_tickets: {
        Row: { id: string; user_id: string | null; student_id: string | null; subject: string; message: string; status: string; priority: string; created_at: string; resolved_at: string | null }
        Insert: Omit<Database['public']['Tables']['support_tickets']['Row'], 'id' | 'created_at'>
        Update: Partial<Database['public']['Tables']['support_tickets']['Row']>
      }
      support_replies: {
        Row: { id: string; ticket_id: string | null; sender_role: string; message: string; created_at: string }
        Insert: Omit<Database['public']['Tables']['support_replies']['Row'], 'id' | 'created_at'>
        Update: Partial<Database['public']['Tables']['support_replies']['Row']>
      }
      app_settings: {
        Row: { key: string; value: Json | null; updated_at: string }
        Insert: Omit<Database['public']['Tables']['app_settings']['Row'], 'updated_at'>
        Update: Partial<Database['public']['Tables']['app_settings']['Row']>
      }
    }
  }
}
