-- ============================================================
-- AD-FREE MONETIZATION MIGRATION
-- Run this in Supabase SQL Editor
-- ============================================================

-- 1. Update check constraint on subscriptions plan to include 'ad_free'
ALTER TABLE public.subscriptions 
  DROP CONSTRAINT IF EXISTS subscriptions_plan_check;

ALTER TABLE public.subscriptions 
  ADD CONSTRAINT subscriptions_plan_check 
  CHECK (plan IN ('free', 'pro', 'ad_free'));

-- 2. Add pass tracking columns
ALTER TABLE public.subscriptions
  ADD COLUMN IF NOT EXISTS pass_type TEXT CHECK (pass_type IN ('monthly', 'yearly', 'lifetime')),
  ADD COLUMN IF NOT EXISTS razorpay_order_id TEXT,
  ADD COLUMN IF NOT EXISTS razorpay_payment_id TEXT,
  ADD COLUMN IF NOT EXISTS expires_at TIMESTAMPTZ;

-- 3. Stored function to activate Ad-Free Pass (callable from service role or user upon verified payment)
CREATE OR REPLACE FUNCTION public.activate_ad_free_pass(
  p_user_id UUID,
  p_pass_type TEXT,
  p_order_id TEXT DEFAULT NULL,
  p_payment_id TEXT DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_expiry TIMESTAMPTZ := NULL;
BEGIN
  IF p_pass_type = 'monthly' THEN
    v_expiry := now() + interval '30 days';
  ELSIF p_pass_type = 'yearly' THEN
    v_expiry := now() + interval '365 days';
  ELSE
    -- Lifetime has no expiry
    v_expiry := NULL;
  END IF;

  INSERT INTO public.subscriptions (
    user_id,
    plan,
    status,
    pass_type,
    razorpay_order_id,
    razorpay_payment_id,
    expires_at,
    updated_at
  )
  VALUES (
    p_user_id,
    'ad_free',
    'active',
    p_pass_type,
    p_order_id,
    p_payment_id,
    v_expiry,
    now()
  )
  ON CONFLICT (user_id) DO UPDATE SET
    plan = 'ad_free',
    status = 'active',
    pass_type = EXCLUDED.pass_type,
    razorpay_order_id = EXCLUDED.razorpay_order_id,
    razorpay_payment_id = EXCLUDED.razorpay_payment_id,
    expires_at = EXCLUDED.expires_at,
    updated_at = now();
END;
$$;
