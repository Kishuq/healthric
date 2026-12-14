-- ============================================================
-- SUBSCRIPTIONS — freemium tier system
-- Run this in Supabase SQL Editor after schema_and_rls.sql
-- ============================================================

create table subscriptions (
  user_id uuid primary key references profiles(id) on delete cascade,
  plan text not null default 'free' check (plan in ('free', 'pro', 'ad_free')),
  pass_type text check (pass_type in ('monthly', 'yearly', 'lifetime')),
  status text not null default 'active' check (status in ('active', 'cancelled', 'expired')),
  razorpay_order_id text,
  razorpay_payment_id text,
  expires_at timestamptz,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table subscriptions enable row level security;

-- User can only see their own subscription
create policy "user reads own subscription"
  on subscriptions for select
  using (user_id = auth.uid());

-- Only server-side (service role) or the user themselves can update
-- In practice, upgrades will be done via admin/webhook, but the
-- user needs select access for the frontend to show plan info.
create policy "user updates own subscription"
  on subscriptions for update
  using (user_id = auth.uid());

-- Allow insert for the trigger (runs as SECURITY DEFINER)
-- and for the user themselves
create policy "user inserts own subscription"
  on subscriptions for insert
  with check (user_id = auth.uid());

-- ============================================================
-- AUTO-CREATE SUBSCRIPTION ROW ON SIGNUP
-- This piggybacks on the existing profile trigger approach.
-- Runs as SECURITY DEFINER to bypass RLS.
-- ============================================================

create or replace function public.handle_new_user_subscription()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  insert into public.subscriptions (user_id, plan, status)
  values (new.id, 'free', 'active');
  return new;
end;
$$;

-- Fire after profile is created (which fires after auth.users insert)
create trigger on_profile_created_add_subscription
  after insert on public.profiles
  for each row execute function public.handle_new_user_subscription();
