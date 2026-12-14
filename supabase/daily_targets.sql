-- ============================================================
-- DAILY TARGETS — user-configurable nutrition goals
-- Run this in Supabase SQL Editor after schema_and_rls.sql
-- ============================================================

create table daily_targets (
  user_id uuid primary key references profiles(id) on delete cascade,
  calories integer not null default 2000,
  protein_g integer not null default 50,
  carbs_g integer not null default 250,
  fat_g integer not null default 65,
  water_glasses integer not null default 8,
  weight_kg numeric,
  height_cm numeric,
  goal_preset text check (goal_preset in ('lose', 'maintain', 'gain')),
  updated_at timestamptz default now()
);

alter table daily_targets enable row level security;

-- Users can only see and manage their own targets
create policy "user reads own targets"
  on daily_targets for select
  using (user_id = auth.uid());

create policy "user inserts own targets"
  on daily_targets for insert
  with check (user_id = auth.uid());

create policy "user updates own targets"
  on daily_targets for update
  using (user_id = auth.uid());

-- Professional can view linked clients' targets (for context)
create policy "professional views linked client targets"
  on daily_targets for select
  using (
    exists (
      select 1 from client_professional_links l
      where l.client_id = daily_targets.user_id
        and l.professional_id = auth.uid()
        and l.status = 'active'
    )
  );
