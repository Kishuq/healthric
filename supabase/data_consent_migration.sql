-- ============================================================
-- LOW-RISK ANONYMIZED INSIGHTS & CONSENT MIGRATION
-- Run this in Supabase SQL Editor.
-- ============================================================

-- 1. Opt-in consent flag on profiles (defaults to false)
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS analytics_consent BOOLEAN NOT NULL DEFAULT false;

-- 2. De-identified, aggregated nutrition trends view (no PII, no photos, k >= 50)
CREATE OR REPLACE VIEW public.anonymized_nutrition_trends AS
SELECT
  date_trunc('day', m.logged_at)::date AS meal_date,
  m.meal_type,
  COUNT(*) AS meal_count,
  ROUND(AVG(m.calories), 1) AS avg_calories,
  ROUND(AVG(m.protein_g), 1) AS avg_protein_g,
  ROUND(AVG(m.carbs_g), 1) AS avg_carbs_g,
  ROUND(AVG(m.fat_g), 1) AS avg_fat_g
FROM public.meal_logs m
JOIN public.profiles p ON p.id = m.client_id
WHERE p.analytics_consent = true
GROUP BY date_trunc('day', m.logged_at)::date, m.meal_type
HAVING COUNT(DISTINCT m.client_id) >= 50;

-- Restrict view access to service_role only (never expose to anon/authenticated clients)
REVOKE ALL ON public.anonymized_nutrition_trends FROM anon, authenticated;
