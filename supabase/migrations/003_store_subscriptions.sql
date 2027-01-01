-- Persist individual store follows per area and category. Existing preferences remain unchanged.
alter table public.repla_preferences
  add column if not exists store_subscriptions jsonb not null default '{"near-home": {}, "near-work": {}, "travel": {}}'::jsonb;
