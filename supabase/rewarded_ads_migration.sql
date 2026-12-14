-- ============================================================
-- REWARDED ADS FOR FREE SCANS MIGRATION
-- Run this in Supabase SQL Editor.
-- ============================================================

-- 1. Track rewarded ad claims per user per day (prevents abuse)
CREATE TABLE IF NOT EXISTS public.rewarded_ad_claims (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_rewarded_ad_claims_user_created
  ON public.rewarded_ad_claims (user_id, created_at DESC);

ALTER TABLE public.rewarded_ad_claims ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "user reads own rewarded ad claims" ON public.rewarded_ad_claims;
CREATE POLICY "user reads own rewarded ad claims"
  ON public.rewarded_ad_claims FOR SELECT
  USING (user_id = auth.uid());

-- 2. RPC to grant +1 bonus scan after watching a rewarded ad (max 5/day)
CREATE OR REPLACE FUNCTION public.grant_rewarded_ad_scan()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_today_claims INTEGER;
  v_new_bonus INTEGER;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  SELECT COUNT(*) INTO v_today_claims
  FROM public.rewarded_ad_claims
  WHERE user_id = v_user_id
    AND created_at >= date_trunc('day', now());

  IF v_today_claims >= 5 THEN
    RAISE EXCEPTION 'Daily rewarded ad limit reached (5/day)';
  END IF;

  INSERT INTO public.rewarded_ad_claims (user_id) VALUES (v_user_id);

  UPDATE public.profiles
  SET bonus_scans = COALESCE(bonus_scans, 0) + 1
  WHERE id = v_user_id
  RETURNING bonus_scans INTO v_new_bonus;

  RETURN COALESCE(v_new_bonus, 1);
END;
$$;
