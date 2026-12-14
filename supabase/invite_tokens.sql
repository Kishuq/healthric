-- ============================================================
-- INVITE TOKENS — professional → client linking
-- Run this in Supabase SQL Editor after schema_and_rls.sql
-- ============================================================

create table invite_tokens (
  id uuid primary key default gen_random_uuid(),
  professional_id uuid not null references profiles(id) on delete cascade,
  token text not null unique default encode(gen_random_bytes(16), 'hex'),
  expires_at timestamptz not null default (now() + interval '7 days'),
  used_by uuid references profiles(id) on delete set null,
  created_at timestamptz default now()
);

alter table invite_tokens enable row level security;

-- Professional can create invite tokens (must be their own ID)
create policy "professional creates own tokens"
  on invite_tokens for insert
  with check (professional_id = auth.uid());

-- Professional can see all their own tokens
create policy "professional reads own tokens"
  on invite_tokens for select
  using (professional_id = auth.uid());

-- Any authenticated user can read a specific token (to accept it)
-- This is needed so a client can look up the token details
create policy "any user can read token by value"
  on invite_tokens for select
  using (auth.role() = 'authenticated');

-- Client can update a token (to mark it as used)
create policy "client can accept token"
  on invite_tokens for update
  using (
    auth.role() = 'authenticated'
    and used_by is null
    and expires_at > now()
  );
