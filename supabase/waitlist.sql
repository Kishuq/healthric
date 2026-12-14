-- ============================================================
-- WAITLIST — collect emails for Pro plan launch
-- Run this in Supabase SQL Editor after subscriptions.sql
-- ============================================================

create table waitlist (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  created_at timestamptz default now()
);

alter table waitlist enable row level security;

-- Any authenticated user can add their email to the waitlist
create policy "authenticated users can join waitlist"
  on waitlist for insert
  with check (auth.role() = 'authenticated');

-- No client-side reads — you'll check waitlist from the
-- Supabase dashboard or a future admin panel
