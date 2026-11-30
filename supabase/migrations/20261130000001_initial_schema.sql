-- Initial schema for Smart Habit & Failure Analytics
-- Applied to Supabase project lzdzrxlrrtckrzlosuny

-- 1. Trigger function for updated_at (immutable search_path for security)
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- 2. Table: habits
CREATE TABLE public.habits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (char_length(trim(name)) > 0),
  category TEXT NOT NULL DEFAULT 'Other',
  icon TEXT NOT NULL DEFAULT 'Target',
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_habits_user_active ON public.habits (user_id, is_active);

-- 3. Table: failure_reasons
CREATE TABLE public.failure_reasons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  label TEXT NOT NULL CHECK (char_length(trim(label)) > 0),
  color TEXT NOT NULL DEFAULT '#ef4444',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT failure_reasons_user_label_unique UNIQUE (user_id, label)
);

CREATE INDEX idx_failure_reasons_user_id ON public.failure_reasons (user_id);

-- 4. Table: daily_logs
CREATE TABLE public.daily_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  habit_id UUID NOT NULL REFERENCES public.habits(id) ON DELETE CASCADE,
  log_date DATE NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('completed', 'failed', 'skipped')),
  reason_id UUID NULL REFERENCES public.failure_reasons(id) ON DELETE SET NULL,
  note TEXT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT daily_logs_habit_date_unique UNIQUE (habit_id, log_date)
);

CREATE INDEX idx_daily_logs_user_date ON public.daily_logs (user_id, log_date DESC);
CREATE INDEX idx_daily_logs_reason_id ON public.daily_logs (reason_id) WHERE reason_id IS NOT NULL;

CREATE TRIGGER trg_daily_logs_updated_at
  BEFORE UPDATE ON public.daily_logs
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- 5. Table: daily_reflections
CREATE TABLE public.daily_reflections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  log_date DATE NOT NULL,
  note TEXT NOT NULL DEFAULT '' CHECK (char_length(note) <= 500),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT daily_reflections_user_date_unique UNIQUE (user_id, log_date)
);

CREATE TRIGGER trg_daily_reflections_updated_at
  BEFORE UPDATE ON public.daily_reflections
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- 6. Table: habit_categories
CREATE TABLE public.habit_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (char_length(trim(name)) > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT habit_categories_user_name_unique UNIQUE (user_id, name)
);

-- Enable Row Level Security on all tables
ALTER TABLE public.habits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.failure_reasons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_reflections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.habit_categories ENABLE ROW LEVEL SECURITY;

-- RLS Policies: habits
CREATE POLICY "habits_select_own" ON public.habits
  FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id);

CREATE POLICY "habits_insert_own" ON public.habits
  FOR INSERT TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "habits_update_own" ON public.habits
  FOR UPDATE TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "habits_delete_own" ON public.habits
  FOR DELETE TO authenticated
  USING ((select auth.uid()) = user_id);

-- RLS Policies: failure_reasons
CREATE POLICY "failure_reasons_select_own" ON public.failure_reasons
  FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id);

CREATE POLICY "failure_reasons_insert_own" ON public.failure_reasons
  FOR INSERT TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "failure_reasons_update_own" ON public.failure_reasons
  FOR UPDATE TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "failure_reasons_delete_own" ON public.failure_reasons
  FOR DELETE TO authenticated
  USING ((select auth.uid()) = user_id);

-- RLS Policies: daily_logs
CREATE POLICY "daily_logs_select_own" ON public.daily_logs
  FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id);

CREATE POLICY "daily_logs_insert_own" ON public.daily_logs
  FOR INSERT TO authenticated
  WITH CHECK (
    (select auth.uid()) = user_id
    AND EXISTS (
      SELECT 1 FROM public.habits h
      WHERE h.id = habit_id AND h.user_id = (select auth.uid())
    )
    AND (
      reason_id IS NULL OR EXISTS (
        SELECT 1 FROM public.failure_reasons r
        WHERE r.id = reason_id AND r.user_id = (select auth.uid())
      )
    )
  );

CREATE POLICY "daily_logs_update_own" ON public.daily_logs
  FOR UPDATE TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK (
    (select auth.uid()) = user_id
    AND EXISTS (
      SELECT 1 FROM public.habits h
      WHERE h.id = habit_id AND h.user_id = (select auth.uid())
    )
    AND (
      reason_id IS NULL OR EXISTS (
        SELECT 1 FROM public.failure_reasons r
        WHERE r.id = reason_id AND r.user_id = (select auth.uid())
      )
    )
  );

CREATE POLICY "daily_logs_delete_own" ON public.daily_logs
  FOR DELETE TO authenticated
  USING ((select auth.uid()) = user_id);

-- RLS Policies: daily_reflections
CREATE POLICY "daily_reflections_select_own" ON public.daily_reflections
  FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id);

CREATE POLICY "daily_reflections_insert_own" ON public.daily_reflections
  FOR INSERT TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "daily_reflections_update_own" ON public.daily_reflections
  FOR UPDATE TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "daily_reflections_delete_own" ON public.daily_reflections
  FOR DELETE TO authenticated
  USING ((select auth.uid()) = user_id);

-- RLS Policies: habit_categories
CREATE POLICY "habit_categories_select_own" ON public.habit_categories
  FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id);

CREATE POLICY "habit_categories_insert_own" ON public.habit_categories
  FOR INSERT TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "habit_categories_update_own" ON public.habit_categories
  FOR UPDATE TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "habit_categories_delete_own" ON public.habit_categories
  FOR DELETE TO authenticated
  USING ((select auth.uid()) = user_id);

