-- Repla starter schema. Review and test before using with real household data.
create extension if not exists pgcrypto;
create table if not exists public.households (id uuid primary key default gen_random_uuid(), address text not null, created_by uuid not null references auth.users(id) on delete restrict, created_at timestamptz not null default now());
create table if not exists public.household_members (household_id uuid not null references public.households(id) on delete cascade, user_id uuid not null references auth.users(id) on delete cascade, role text not null default 'member' check (role in ('owner','admin','member')), joined_at timestamptz not null default now(), primary key(household_id,user_id));
create table if not exists public.subscription_topics (id text primary key, name text not null, description text not null default '', created_at timestamptz not null default now());
create table if not exists public.member_subscriptions (household_id uuid not null, user_id uuid not null references auth.users(id) on delete cascade, topic_id text not null references public.subscription_topics(id) on delete cascade, enabled boolean not null default true, updated_at timestamptz not null default now(), primary key(household_id,user_id,topic_id), foreign key(household_id,user_id) references public.household_members(household_id,user_id) on delete cascade);
create table if not exists public.updates (id uuid primary key default gen_random_uuid(), household_id uuid not null references public.households(id) on delete cascade, topic_id text not null references public.subscription_topics(id), title text not null, body text not null, published_by uuid not null references auth.users(id), published_at timestamptz not null default now());
insert into public.subscription_topics(id,name,description) values ('home','Home & property','Maintenance, safety and local notices'),('bills','Bills & services','Payments, renewals and service updates'),('community','Neighbourhood','Local news and community events'),('family','Family reminders','Shared household reminders') on conflict(id) do nothing;
alter table public.households enable row level security;
alter table public.household_members enable row level security;
alter table public.member_subscriptions enable row level security;
alter table public.updates enable row level security;
alter table public.subscription_topics enable row level security;
create or replace function public.is_household_member(target_household uuid) returns boolean language sql stable security definer set search_path=public as $$ select exists(select 1 from public.household_members hm where hm.household_id=target_household and hm.user_id=auth.uid()); $$;
create or replace function public.is_household_admin(target_household uuid) returns boolean language sql stable security definer set search_path=public as $$ select exists(select 1 from public.household_members hm where hm.household_id=target_household and hm.user_id=auth.uid() and hm.role in ('owner','admin')); $$;
revoke all on function public.is_household_member(uuid) from public; revoke all on function public.is_household_admin(uuid) from public; grant execute on function public.is_household_member(uuid) to authenticated; grant execute on function public.is_household_admin(uuid) to authenticated;
create policy "members can view their households" on public.households for select to authenticated using(public.is_household_member(id));
create policy "owners can create households" on public.households for insert to authenticated with check(created_by=auth.uid());
create policy "admins can update household details" on public.households for update to authenticated using(public.is_household_admin(id)) with check(public.is_household_admin(id));
create policy "members can view household membership" on public.household_members for select to authenticated using(public.is_household_member(household_id));
create policy "members can view own subscriptions" on public.member_subscriptions for select to authenticated using(user_id=auth.uid() and public.is_household_member(household_id));
create policy "members can set own subscriptions" on public.member_subscriptions for insert to authenticated with check(user_id=auth.uid() and public.is_household_member(household_id));
create policy "members can update own subscriptions" on public.member_subscriptions for update to authenticated using(user_id=auth.uid() and public.is_household_member(household_id)) with check(user_id=auth.uid() and public.is_household_member(household_id));
create policy "members can read updates for subscribed topics" on public.updates for select to authenticated using(public.is_household_member(household_id) and exists(select 1 from public.member_subscriptions ms where ms.household_id=updates.household_id and ms.user_id=auth.uid() and ms.topic_id=updates.topic_id and ms.enabled=true));
create policy "admins can publish updates" on public.updates for insert to authenticated with check(published_by=auth.uid() and public.is_household_admin(household_id));
create policy "authenticated users can read topic catalogue" on public.subscription_topics for select to authenticated using(true);
-- No policy permits client-side member insertion. Add secure expiring, single-use invitations via server-side RPC/Edge Function before multi-user use.
