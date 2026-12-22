-- LearnSpace AI Learning Assistant Migration (Supabase / PostgreSQL)
-- Version: 002_ai_assistant.sql
-- Adds strict student-isolated conversations, messages, usage logs, and admin AI settings.

CREATE TABLE IF NOT EXISTS public.ai_settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  enabled BOOLEAN NOT NULL DEFAULT TRUE,
  model TEXT NOT NULL DEFAULT 'gemini-4-hydrogen',
  daily_limit_per_student INTEGER NOT NULL DEFAULT 30 CHECK (daily_limit_per_student BETWEEN 1 AND 500),
  requests_per_minute INTEGER NOT NULL DEFAULT 8 CHECK (requests_per_minute BETWEEN 1 AND 60),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO public.ai_settings (id, enabled, model, daily_limit_per_student, requests_per_minute)
VALUES (1, TRUE, 'gemini-4-hydrogen', 30, 8)
ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.ai_conversations (
  id TEXT PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  language TEXT NOT NULL DEFAULT 'en' CHECK (language IN ('en', 'ta')),
  level TEXT NOT NULL DEFAULT 'beginner' CHECK (level IN ('beginner', 'intermediate', 'advanced')),
  course_id TEXT REFERENCES public.courses(id) ON DELETE SET NULL,
  last_interaction_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.ai_messages (
  id BIGSERIAL PRIMARY KEY,
  conversation_id TEXT NOT NULL REFERENCES public.ai_conversations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  content TEXT NOT NULL,
  tokens_used INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.ai_usage_logs (
  id BIGSERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  conversation_id TEXT REFERENCES public.ai_conversations(id) ON DELETE SET NULL,
  model TEXT NOT NULL,
  status TEXT NOT NULL,
  tokens_used INTEGER NOT NULL DEFAULT 0,
  error_message TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ai_conv_user ON public.ai_conversations(user_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_ai_msg_conv ON public.ai_messages(conversation_id, id ASC);
CREATE INDEX IF NOT EXISTS idx_ai_usage_user_time ON public.ai_usage_logs(user_id, created_at DESC);

ALTER TABLE public.ai_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_usage_logs ENABLE ROW LEVEL SECURITY;

-- Strict RLS using TO authenticated & (select auth.uid())
CREATE POLICY "ai_settings_admin_only" ON public.ai_settings
  FOR ALL TO authenticated
  USING (public.is_learnspace_admin())
  WITH CHECK (public.is_learnspace_admin());

CREATE POLICY "ai_conversations_own_select" ON public.ai_conversations
  FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id);

CREATE POLICY "ai_conversations_own_insert" ON public.ai_conversations
  FOR INSERT TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "ai_conversations_own_update" ON public.ai_conversations
  FOR UPDATE TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "ai_conversations_own_delete" ON public.ai_conversations
  FOR DELETE TO authenticated
  USING ((select auth.uid()) = user_id);

CREATE POLICY "ai_messages_own_select" ON public.ai_messages
  FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id);

CREATE POLICY "ai_messages_own_insert" ON public.ai_messages
  FOR INSERT TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "ai_usage_logs_admin_select" ON public.ai_usage_logs
  FOR SELECT TO authenticated
  USING (public.is_learnspace_admin());
