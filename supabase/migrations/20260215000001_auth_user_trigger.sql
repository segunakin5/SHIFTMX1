-- =============================================================================
-- Migration: Auto-create employee profile on auth.users signup
-- =============================================================================
-- On Supabase Cloud, email confirmation is required by default.
-- After auth.signUp(), no session exists until the email is confirmed,
-- so the client-side INSERT into employees fails (auth.uid() is null → RLS blocks).
--
-- Fix: a SECURITY DEFINER trigger on auth.users that reads user_metadata
-- (name, role, group, department) and creates the employee row automatically.
-- The client passes extra data via signUp({ options: { data: { ... } } }).
-- =============================================================================

-- The trigger function runs as the DB owner, bypassing RLS.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.employees (
    id,
    auth_user_id,
    name,
    email,
    role,
    group_name,
    department,
    skills,
    employment_status
  ) values (
    new.id::text,
    new.id,
    coalesce(new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)),
    new.email,
    coalesce(new.raw_user_meta_data->>'role', 'EMPLOYEE')::employee_role,
    coalesce(new.raw_user_meta_data->>'group', 'STAFF'),
    coalesce(new.raw_user_meta_data->>'department', 'General'),
    '{}',
    'FT'
  );
  return new;
exception
  when unique_violation then
    -- Profile already exists (e.g. created by an earlier mechanism) — skip
    return new;
end;
$$;

-- Fire after every INSERT on auth.users (i.e. every signup)
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();
