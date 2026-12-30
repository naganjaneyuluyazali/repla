-- Extend Repla's own community tables for area-specific subscriptions and postcode matching.
-- Safe to run after 002_repla_community.sql; no existing tables are dropped.
alter table public.repla_preferences
  add column if not exists home_categories text[] not null default '{}'::text[],
  add column if not exists work_categories text[] not null default '{}'::text[],
  add column if not exists travel_categories text[] not null default '{}'::text[];

alter table public.repla_experiences
  add column if not exists area text,
  add column if not exists postcode text;

update public.repla_experiences
set area = case when mode = 'traveller' then 'travel' else 'near-home' end
where area is null;

create index if not exists repla_experiences_area_postcode_category_idx
  on public.repla_experiences(area, upper(postcode), lower(category));
