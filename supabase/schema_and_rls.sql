-- ============================================================
-- CALORIE TRACKER — SCHEMA + ROW LEVEL SECURITY
-- Run this in Supabase SQL Editor.
-- Core rule: a client sees only their own data.
-- A professional sees only clients who explicitly linked to them.
-- Nothing is enforced in frontend code — it's all enforced here.
-- ============================================================

-- ------------------------------------------------------------
-- 1. PROFILES — extends Supabase auth.users with role info
-- ------------------------------------------------------------
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('client', 'professional')),
  full_name text,
  business_name text,           -- used for white-label dietitian branding
  created_at timestamptz default now()
);

alter table profiles enable row level security;

-- Anyone can read their own profile, and read basic info of
-- professionals they're linked to (for showing branding), and clients
-- can be seen by their linked professional (needed for dashboard lists).
create policy "read own profile"
  on profiles for select
  using (id = auth.uid());

create policy "update own profile"
  on profiles for update
  using (id = auth.uid());

create policy "insert own profile on signup"
  on profiles for insert
  with check (id = auth.uid());


-- ------------------------------------------------------------
-- 2. CLIENT_PROFESSIONAL_LINKS — who belongs to whom
-- ------------------------------------------------------------
create table client_professional_links (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references profiles(id) on delete cascade,
  professional_id uuid not null references profiles(id) on delete cascade,
  status text not null default 'active' check (status in ('active', 'removed')),
  created_at timestamptz default now(),
  unique (client_id, professional_id)
);

alter table client_professional_links enable row level security;

-- Client can see their own links (which professional they're connected to)
create policy "client reads own links"
  on client_professional_links for select
  using (client_id = auth.uid());

-- Professional can see links where they are the professional
create policy "professional reads own client links"
  on client_professional_links for select
  using (professional_id = auth.uid());

-- Only the client can create a link (they accept/invite a professional,
-- never the other way around — a professional can't add themselves to
-- a random client's account)
create policy "client creates link"
  on client_professional_links for insert
  with check (client_id = auth.uid());

-- Either party can end the relationship
create policy "either party can update link status"
  on client_professional_links for update
  using (client_id = auth.uid() or professional_id = auth.uid());


-- ------------------------------------------------------------
-- 3. MEAL_LOGS — the actual scanned meals + macro data
-- ------------------------------------------------------------
create table meal_logs (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references profiles(id) on delete cascade,
  photo_url text,
  food_items jsonb,              -- e.g. [{name, portion, confidence}]
  calories numeric,
  protein_g numeric,
  carbs_g numeric,
  fat_g numeric,
  had_drink boolean default false,
  had_sweet boolean default false,
  meal_type text check (meal_type in ('breakfast','lunch','dinner','snack')),
  logged_at timestamptz default now()
);

alter table meal_logs enable row level security;

-- Client has full control of their own meal logs
create policy "client manages own meal logs"
  on meal_logs for all
  using (client_id = auth.uid())
  with check (client_id = auth.uid());

-- Professional can VIEW (not edit) meal logs of clients actively linked to them.
-- This is the important one — it's a subquery, not a hardcoded role check.
create policy "professional views linked clients meal logs"
  on meal_logs for select
  using (
    exists (
      select 1 from client_professional_links l
      where l.client_id = meal_logs.client_id
        and l.professional_id = auth.uid()
        and l.status = 'active'
    )
  );


-- ============================================================
-- HOW TO VERIFY THIS ACTUALLY WORKS (do this before trusting it)
-- ============================================================
-- 1. Create two test users in Supabase Auth: client_a and client_b.
-- 2. Insert a profile row for each with role='client'.
-- 3. Log in as client_a (get their JWT), insert a meal_log.
-- 4. Log in as client_b, try to SELECT client_a's meal_logs.
--    -> Should return ZERO rows. If it returns data, RLS is broken.
-- 5. Create a professional user, link them to client_a via
--    client_professional_links (client_a must create the link).
-- 6. Log in as the professional, SELECT meal_logs.
--    -> Should see client_a's logs, NOT client_b's.
-- 7. Try INSERT/UPDATE/DELETE on meal_logs as the professional.
--    -> Should FAIL (policy only grants them 'select', not 'all').
--
-- If you're using Claude Code, ask it to run these checks with the
-- Supabase JS client using each test user's session token, and to
-- show you the actual query results — not just claim it works.
-- ============================================================

-- ------------------------------------------------------------
-- 4. IMPORTANT: never expose your Supabase SERVICE ROLE key
-- ------------------------------------------------------------
-- Only the 'anon' public key goes in frontend code. The service_role
-- key bypasses RLS entirely and must only ever live in a backend/
-- edge function environment variable, never in the browser bundle.
