-- FitQuest: first private, per-user data model.
-- Apply this migration in the Supabase SQL editor after creating a project.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Aventurière',
  total_xp integer not null default 0 check (total_xp >= 0),
  coins integer not null default 0 check (coins >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.exercises (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  area text not null,
  sets integer not null default 2 check (sets > 0),
  reps integer not null default 10 check (reps > 0),
  note text not null default '',
  icon text not null default '🏋️',
  created_at timestamptz not null default now()
);

create table if not exists public.rewards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  description text not null default '',
  cost integer not null check (cost > 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  exercise_id uuid references public.exercises(id) on delete set null,
  exercise_name text not null,
  sets integer not null check (sets > 0),
  reps integer not null check (reps > 0),
  duration_seconds integer not null default 0 check (duration_seconds >= 0),
  xp_awarded integer not null default 0 check (xp_awarded >= 0),
  completed_at timestamptz not null default now()
);

create table if not exists public.reward_redemptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  reward_id uuid references public.rewards(id) on delete set null,
  reward_name text not null,
  coins_spent integer not null check (coins_spent > 0),
  redeemed_at timestamptz not null default now()
);

create index if not exists exercises_user_id_idx on public.exercises(user_id);
create index if not exists rewards_user_id_idx on public.rewards(user_id);
create index if not exists sessions_user_completed_idx on public.sessions(user_id, completed_at desc);
create index if not exists redemptions_user_date_idx on public.reward_redemptions(user_id, redeemed_at desc);

alter table public.profiles enable row level security;
alter table public.exercises enable row level security;
alter table public.rewards enable row level security;
alter table public.sessions enable row level security;
alter table public.reward_redemptions enable row level security;

create policy "profiles_select_own" on public.profiles for select using (auth.uid() = id);
-- Profile rows are created by the auth trigger. Clients may edit the display name,
-- but XP and coins are changed only by trusted database functions.
revoke insert, update on public.profiles from authenticated;
grant update (display_name) on public.profiles to authenticated;

create policy "exercises_select_own" on public.exercises for select using (auth.uid() = user_id);
create policy "exercises_insert_own" on public.exercises for insert with check (auth.uid() = user_id);
create policy "exercises_update_own" on public.exercises for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "exercises_delete_own" on public.exercises for delete using (auth.uid() = user_id);

create policy "rewards_select_own" on public.rewards for select using (auth.uid() = user_id);
create policy "rewards_insert_own" on public.rewards for insert with check (auth.uid() = user_id);
create policy "rewards_update_own" on public.rewards for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "rewards_delete_own" on public.rewards for delete using (auth.uid() = user_id);

create policy "sessions_select_own" on public.sessions for select using (auth.uid() = user_id);
create policy "sessions_delete_own" on public.sessions for delete using (auth.uid() = user_id);

create policy "redemptions_select_own" on public.reward_redemptions for select using (auth.uid() = user_id);

create or replace function public.create_fitquest_profile()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data ->> 'display_name', ''), 'Aventurière')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_fitquest on auth.users;
create trigger on_auth_user_created_fitquest
  after insert on auth.users
  for each row execute procedure public.create_fitquest_profile();

-- Atomic redemption: the server checks the balance and deducts coins in one transaction.
create or replace function public.redeem_fitquest_reward(p_reward_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  current_user_id uuid := auth.uid();
  selected_reward public.rewards%rowtype;
  redemption_id uuid;
begin
  if current_user_id is null then
    raise exception 'Authentication required';
  end if;

  select * into selected_reward
  from public.rewards
  where id = p_reward_id
    and user_id = current_user_id
    and is_active = true
  for update;

  if not found then
    raise exception 'Reward not found';
  end if;

  update public.profiles
  set coins = coins - selected_reward.cost,
      updated_at = now()
  where id = current_user_id
    and coins >= selected_reward.cost;

  if not found then
    raise exception 'Not enough coins';
  end if;

  insert into public.reward_redemptions (user_id, reward_id, reward_name, coins_spent)
  values (current_user_id, selected_reward.id, selected_reward.name, selected_reward.cost)
  returning id into redemption_id;

  return redemption_id;
end;
$$;

revoke all on function public.redeem_fitquest_reward(uuid) from public;
grant execute on function public.redeem_fitquest_reward(uuid) to authenticated;

-- Completing a session updates the profile balance and history atomically.
create or replace function public.complete_fitquest_session(
  p_exercise_id uuid,
  p_sets integer,
  p_reps integer,
  p_duration_seconds integer default 0
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  current_user_id uuid := auth.uid();
  selected_exercise public.exercises%rowtype;
  earned_xp integer;
  session_id uuid;
begin
  if current_user_id is null then
    raise exception 'Authentication required';
  end if;
  if p_sets < 1 or p_reps < 1 or p_duration_seconds < 0 then
    raise exception 'Invalid session values';
  end if;

  select * into selected_exercise
  from public.exercises
  where id = p_exercise_id and user_id = current_user_id
  for share;

  if not found then
    raise exception 'Exercise not found';
  end if;

  earned_xp := 35 + (p_sets * 5);

  update public.profiles
  set total_xp = total_xp + earned_xp,
      coins = coins + earned_xp,
      updated_at = now()
  where id = current_user_id;

  if not found then
    raise exception 'Profile not found';
  end if;

  insert into public.sessions (
    user_id, exercise_id, exercise_name, sets, reps, duration_seconds, xp_awarded
  )
  values (
    current_user_id, selected_exercise.id, selected_exercise.name,
    p_sets, p_reps, p_duration_seconds, earned_xp
  )
  returning id into session_id;

  return session_id;
end;
$$;

revoke all on function public.complete_fitquest_session(uuid, integer, integer, integer) from public;
grant execute on function public.complete_fitquest_session(uuid, integer, integer, integer) to authenticated;
