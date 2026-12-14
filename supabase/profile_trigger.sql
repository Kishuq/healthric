-- ============================================================
-- AUTO-CREATE PROFILE ON SIGNUP (via database trigger)
-- 
-- This solves the RLS problem when email confirmation is enabled:
-- After signUp(), the user has no active session yet (waiting for
-- email confirmation), so auth.uid() is null and the RLS policy
-- blocks the client-side insert.
--
-- Instead, we pass the role as user metadata during signup, and
-- this trigger reads it server-side to create the profile row.
-- The trigger runs as SECURITY DEFINER = bypasses RLS.
-- ============================================================

-- Function that creates a profiles row from auth.users metadata
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'role', 'client')
  );
  return new;
end;
$$;

-- Trigger: fires after every new user is inserted into auth.users
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
