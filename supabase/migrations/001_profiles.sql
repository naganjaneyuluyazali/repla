-- Repla user profiles. Run this whole file in Supabase Dashboard > SQL Editor.
-- Addresses are private. RLS limits reads/updates to the authenticated owner.
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  user_id text not null unique,
  first_name text not null default '',
  last_name text not null default '',
  email text not null,
  phone text not null default '',
  home_address jsonb not null default '{}'::jsonb,
  work_address jsonb not null default '{}'::jsonb,
  must_reset_password boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
drop policy if exists "Users can read their own profile" on public.profiles;
create policy "Users can read their own profile" on public.profiles
  for select to authenticated using ((select auth.uid()) = id);
drop policy if exists "Users can update their own profile" on public.profiles;
create policy "Users can update their own profile" on public.profiles
  for update to authenticated using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

create or replace function public.handle_new_repla_user()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles (
    id, user_id, first_name, last_name, email, phone, home_address, work_address, must_reset_password
  ) values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'repla_user_id', 'REPLA-' || upper(substr(replace(new.id::text, '-', ''), 1, 8))),
    coalesce(new.raw_user_meta_data ->> 'first_name', ''),
    coalesce(new.raw_user_meta_data ->> 'last_name', ''),
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'phone', ''),
    coalesce(new.raw_user_meta_data -> 'home_address', '{}'::jsonb),
    coalesce(new.raw_user_meta_data -> 'work_address', '{}'::jsonb),
    coalesce((new.raw_user_meta_data ->> 'must_reset_password')::boolean, false)
  ) on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_repla on auth.users;
create trigger on_auth_user_created_repla after insert on auth.users
  for each row execute function public.handle_new_repla_user();

create or replace function public.set_repla_profile_updated_at()
returns trigger language plpgsql set search_path = ''
as $$
begin new.updated_at = now(); return new; end;
$$;
drop trigger if exists set_repla_profile_updated_at on public.profiles;
create trigger set_repla_profile_updated_at before update on public.profiles
  for each row execute function public.set_repla_profile_updated_at();

grant select on public.profiles to authenticated;
grant update (first_name, last_name, phone, home_address, work_address, must_reset_password) on public.profiles to authenticated;
