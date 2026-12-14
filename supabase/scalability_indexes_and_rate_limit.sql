-- ============================================================
-- SCALABILITY INDEXES & AI SCAN RATE-LIMITING
-- Run this in Supabase SQL Editor.
-- ============================================================

-- 1. Composite indexes for high-concurrency queries
CREATE INDEX IF NOT EXISTS idx_meal_logs_client_logged_at
  ON public.meal_logs (client_id, logged_at DESC);

CREATE INDEX IF NOT EXISTS idx_client_prof_links_prof_status
  ON public.client_professional_links (professional_id, status);

-- 2. Track actual AI vision scan attempts (prevents unlogged scan spam)
CREATE TABLE IF NOT EXISTS public.scan_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_scan_attempts_user_created
  ON public.scan_attempts (user_id, created_at DESC);

ALTER TABLE public.scan_attempts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "user reads own scan attempts" ON public.scan_attempts;
CREATE POLICY "user reads own scan attempts"
  ON public.scan_attempts FOR SELECT
  USING (user_id = auth.uid());
