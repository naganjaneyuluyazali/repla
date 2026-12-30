-- Repla community tables. These are deliberately prefixed to avoid collisions with other apps in the same Supabase project.
create table if not exists public.repla_preferences (
 user_id uuid primary key references auth.users(id) on delete cascade,
 modes text[] not null default array['resident']::text[],
 locations text[] not null default '{}'::text[],
 categories text[] not null default '{}'::text[],
 onboarding_complete boolean not null default false,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 constraint repla_preferences_modes check (modes <@ array['resident','traveller']::text[])
);
create table if not exists public.repla_experiences (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 mode text not null check (mode in ('resident','traveller')),
 city text not null,
 category text not null,
 place_name text not null,
 body text not null check (char_length(body) between 1 and 1500),
 created_at timestamptz not null default now()
);
create index if not exists repla_experiences_created_idx on public.repla_experiences(created_at desc);
create index if not exists repla_experiences_location_category_idx on public.repla_experiences(lower(city), lower(category), mode);
alter table public.repla_preferences enable row level security;
alter table public.repla_experiences enable row level security;
drop policy if exists "Repla users read own preferences" on public.repla_preferences;
create policy "Repla users read own preferences" on public.repla_preferences for select to authenticated using (auth.uid() = user_id);
drop policy if exists "Repla users insert own preferences" on public.repla_preferences;
create policy "Repla users insert own preferences" on public.repla_preferences for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "Repla users update own preferences" on public.repla_preferences;
create policy "Repla users update own preferences" on public.repla_preferences for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "Repla users read shared experiences" on public.repla_experiences;
create policy "Repla users read shared experiences" on public.repla_experiences for select to authenticated using (true);
drop policy if exists "Repla users publish own experiences" on public.repla_experiences;
create policy "Repla users publish own experiences" on public.repla_experiences for insert to authenticated with check (auth.uid() = user_id);
grant select, insert, update on public.repla_preferences to authenticated;
grant select, insert on public.repla_experiences to authenticated;
