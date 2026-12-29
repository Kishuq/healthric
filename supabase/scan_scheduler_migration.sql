-- ============================================================
-- AD-SUPPORTED SCAN SCHEDULER & PROVIDER RATE-LIMIT STATE
-- Run this in Supabase SQL Editor.
-- ============================================================

-- 1. Per-user backend cooldown tracking (prevents refresh/multi-tab bypass)
CREATE TABLE IF NOT EXISTS public.scan_cooldowns (
  user_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  last_scan_at TIMESTAMPTZ,
  next_allowed_at TIMESTAMPTZ,
  cooldown_reason TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.scan_cooldowns ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "user reads own scan cooldown" ON public.scan_cooldowns;
CREATE POLICY "user reads own scan cooldown"
  ON public.scan_cooldowns FOR SELECT
  USING (user_id = auth.uid());

-- 2. Global provider rate-limit circuit breaker (updated by Edge Function service_role)
CREATE TABLE IF NOT EXISTS public.provider_rate_state (
  provider TEXT PRIMARY KEY,
  blocked_until TIMESTAMPTZ,
  remaining_requests INTEGER,
  remaining_tokens INTEGER,
  reset_after_seconds INTEGER,
  reason TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.provider_rate_state ENABLE ROW LEVEL SECURITY;
-- No client policies: service_role only.
