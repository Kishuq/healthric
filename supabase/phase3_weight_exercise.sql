-- ============================================================
-- PHASE 3: WEIGHT & EXERCISE TRACKING TABLES
-- Run this in Supabase SQL Editor.
-- ============================================================

CREATE TABLE IF NOT EXISTS public.weight_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  weight_kg NUMERIC NOT NULL CHECK (weight_kg > 15 AND weight_kg < 400),
  logged_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_weight_logs_user_logged
  ON public.weight_logs (user_id, logged_at DESC);

ALTER TABLE public.weight_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "user manages own weight logs" ON public.weight_logs;
CREATE POLICY "user manages own weight logs"
  ON public.weight_logs FOR ALL
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE TABLE IF NOT EXISTS public.exercise_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  activity TEXT NOT NULL,
  duration_min INTEGER NOT NULL DEFAULT 30 CHECK (duration_min > 0),
  calories_burned INTEGER NOT NULL DEFAULT 150 CHECK (calories_burned >= 0),
  logged_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_exercise_logs_user_logged
  ON public.exercise_logs (user_id, logged_at DESC);

ALTER TABLE public.exercise_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "user manages own exercise logs" ON public.exercise_logs;
CREATE POLICY "user manages own exercise logs"
  ON public.exercise_logs FOR ALL
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());
