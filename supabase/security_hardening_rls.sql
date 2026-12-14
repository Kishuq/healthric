-- ============================================================
-- DATABASE SECURITY HARDENING (RLS & COLUMN PROTECTION)
-- Run this in Supabase SQL Editor.
-- ============================================================

-- 1. Lock down subscriptions (if table exists): clients can READ their own row only.
--    All inserts/updates must come from service_role or the SECURITY DEFINER signup trigger.
DO $$
BEGIN
  IF to_regclass('public.subscriptions') IS NOT NULL THEN
    DROP POLICY IF EXISTS "user updates own subscription" ON public.subscriptions;
    DROP POLICY IF EXISTS "user inserts own subscription" ON public.subscriptions;
  END IF;
END $$;

-- 2. Prevent privilege escalation on profiles (role, bonus_scans)
--    Clients may update full_name, business_name, analytics_consent, etc.,
--    but cannot promote themselves to 'professional' or inflate bonus_scans.
CREATE OR REPLACE FUNCTION public.protect_profile_sensitive_columns()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  -- Allow service_role / postgres admin operations
  IF current_setting('request.jwt.claim.role', true) = 'service_role' OR auth.uid() IS NULL THEN
    RETURN NEW;
  END IF;

  IF NEW.role IS DISTINCT FROM OLD.role THEN
    RAISE EXCEPTION 'Cannot modify role directly';
  END IF;

  IF NEW.bonus_scans IS DISTINCT FROM OLD.bonus_scans THEN
    RAISE EXCEPTION 'Cannot modify bonus_scans directly';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_profile_sensitive_columns ON public.profiles;
CREATE TRIGGER trg_protect_profile_sensitive_columns
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_profile_sensitive_columns();
