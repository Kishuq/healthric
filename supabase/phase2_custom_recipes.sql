-- ============================================================
-- PHASE 2: CUSTOM RECIPES & INGREDIENT CALCULATOR
-- Run this in Supabase SQL Editor.
-- ============================================================

CREATE TABLE IF NOT EXISTS public.custom_recipes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  servings INTEGER NOT NULL DEFAULT 1 CHECK (servings > 0),
  ingredients JSONB NOT NULL DEFAULT '[]'::jsonb,
  calories INTEGER NOT NULL DEFAULT 0,
  protein_g NUMERIC NOT NULL DEFAULT 0,
  carbs_g NUMERIC NOT NULL DEFAULT 0,
  fat_g NUMERIC NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_custom_recipes_user_created
  ON public.custom_recipes (user_id, created_at DESC);

ALTER TABLE public.custom_recipes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "user manages own custom recipes" ON public.custom_recipes;
CREATE POLICY "user manages own custom recipes"
  ON public.custom_recipes FOR ALL
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());
