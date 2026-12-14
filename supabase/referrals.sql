-- ============================================================
-- REFERRALS, BONUS SCANS & SCAN QUOTAS SCHEMA
-- ============================================================

-- 1. Extend profiles with referral and bonus tracking
alter table profiles 
  add column if not exists referral_code text unique,
  add column if not exists referred_by uuid references profiles(id),
  add column if not exists bonus_scans int default 0;

-- 2. User referrals table
create table if not exists user_referrals (
  id uuid primary key default gen_random_uuid(),
  referrer_id uuid not null references profiles(id) on delete cascade,
  referred_user_id uuid not null references profiles(id) on delete cascade,
  bonus_awarded int not null default 3,
  created_at timestamptz default now(),
  unique(referrer_id, referred_user_id)
);

alter table user_referrals enable row level security;

create policy "users can view their referrals"
  on user_referrals for select
  using (referrer_id = auth.uid() or referred_user_id = auth.uid());

-- 3. Daily scan tracking helper table (optional fallback if counting meal_logs)
create table if not exists daily_scan_usage (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  scan_date date not null default current_date,
  scans_used int not null default 1,
  bonus_scans_used int not null default 0,
  updated_at timestamptz default now(),
  unique(user_id, scan_date)
);

alter table daily_scan_usage enable row level security;

create policy "users manage own scan usage"
  on daily_scan_usage for all
  using (user_id = auth.uid())
  with check (user_id = auth.uid());
