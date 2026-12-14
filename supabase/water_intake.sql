-- ============================================================
-- WATER INTAKE — daily water glass tracking
-- Run this in Supabase SQL Editor after daily_targets.sql
-- ============================================================

create table water_intake (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  date date not null default current_date,
  glasses integer not null default 0,
  updated_at timestamptz default now(),
  unique (user_id, date)
);

alter table water_intake enable row level security;

create policy "user manages own water intake"
  on water_intake for all
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- Professional can view linked clients' water intake
create policy "professional views linked client water"
  on water_intake for select
  using (
    exists (
      select 1 from client_professional_links l
      where l.client_id = water_intake.user_id
        and l.professional_id = auth.uid()
        and l.status = 'active'
    )
  );
