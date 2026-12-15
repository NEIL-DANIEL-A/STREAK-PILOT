-- StreakPilot PostgreSQL Schema (Amplify Gen 3)
-- Every user-owned table uses `user_id text not null default auth.uid() references auth."user"(id) on delete cascade`
-- with Row-Level Security enabled and explicit grants.

-- 1. User Profiles
create table public.profiles (
  id text primary key default auth.uid() references auth."user"(id) on delete cascade,
  display_name text not null default '',
  email text not null default '',
  timezone text not null default 'UTC',
  theme text not null default 'dark' check (theme in ('dark', 'light', 'system')),
  onboarding_completed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "profiles_select_own" on public.profiles for select
  to authenticated using ((select auth.uid()) = id);
create policy "profiles_insert_own" on public.profiles for insert
  to authenticated with check ((select auth.uid()) = id);
create policy "profiles_update_own" on public.profiles for update
  to authenticated using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);
create policy "profiles_delete_own" on public.profiles for delete
  to authenticated using ((select auth.uid()) = id);

grant select, insert, update, delete on public.profiles to authenticated;

-- 2. Public Challenge Templates
create table public.challenge_templates (
  id text primary key,
  name text not null,
  description text not null default '',
  category text not null,
  source_url text not null default '',
  version text not null default '1.0',
  verification_status text not null default 'requires_user_verification'
    check (verification_status in ('verified', 'requires_user_verification')),
  last_verified_at date,
  is_public boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.challenge_templates enable row level security;

create policy "templates_select_public" on public.challenge_templates for select
  to authenticated, anon using (is_public = true);

grant select on public.challenge_templates to authenticated, anon;

-- 3. Challenge Template Rules
create table public.challenge_template_rules (
  id uuid primary key default gen_random_uuid(),
  template_id text not null references public.challenge_templates(id) on delete cascade,
  title text not null,
  description text not null default '',
  rule_type text not null check (rule_type in (
    'DAILY_STREAK', 'WEEKLY_STREAK', 'CONSECUTIVE_WEEKLY',
    'CUMULATIVE_COUNT', 'ONE_TIME', 'MILESTONE', 'FLEXIBLE_RECURRING'
  )),
  frequency text not null check (frequency in ('daily', 'weekly', 'once', 'flexible')),
  required_activity text not null,
  target_value integer not null default 1 check (target_value > 0),
  timezone_policy text not null default 'UTC',
  rule_configuration jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index template_rules_template_idx on public.challenge_template_rules (template_id);
alter table public.challenge_template_rules enable row level security;

create policy "template_rules_select_public" on public.challenge_template_rules for select
  to authenticated, anon using (
    exists (
      select 1 from public.challenge_templates t
      where t.id = template_id and t.is_public = true
    )
  );

grant select on public.challenge_template_rules to authenticated, anon;

-- 4. User Challenges
create table public.user_challenges (
  id uuid primary key default gen_random_uuid(),
  user_id text not null default auth.uid() references auth."user"(id) on delete cascade,
  template_id text references public.challenge_templates(id) on delete set null,
  custom_name text not null,
  description text not null default '',
  category text not null default 'Custom',
  status text not null default 'active' check (status in ('active', 'paused', 'completed', 'archived')),
  start_date date not null default current_date,
  end_date date,
  timezone text not null default 'UTC',
  reminder_preferences jsonb not null default '{"enabled": true}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index user_challenges_user_idx on public.user_challenges (user_id);
alter table public.user_challenges enable row level security;

create policy "challenges_select_own" on public.user_challenges for select
  to authenticated using ((select auth.uid()) = user_id);
create policy "challenges_insert_own" on public.user_challenges for insert
  to authenticated with check ((select auth.uid()) = user_id);
create policy "challenges_update_own" on public.user_challenges for update
  to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "challenges_delete_own" on public.user_challenges for delete
  to authenticated using ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.user_challenges to authenticated;

-- 5. Achievements (Rules attached to a User Challenge)
create table public.achievements (
  id uuid primary key default gen_random_uuid(),
  user_id text not null default auth.uid() references auth."user"(id) on delete cascade,
  challenge_id uuid not null references public.user_challenges(id) on delete cascade,
  title text not null,
  description text not null default '',
  rule_type text not null check (rule_type in (
    'DAILY_STREAK', 'WEEKLY_STREAK', 'CONSECUTIVE_WEEKLY',
    'CUMULATIVE_COUNT', 'ONE_TIME', 'MILESTONE', 'FLEXIBLE_RECURRING'
  )),
  frequency text not null check (frequency in ('daily', 'weekly', 'once', 'flexible')),
  required_activity text not null default 'activity',
  target_value integer not null default 1 check (target_value > 0),
  current_progress integer not null default 0,
  status text not null default 'active' check (status in ('active', 'completed', 'paused')),
  next_due_at timestamptz,
  rule_configuration jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index achievements_user_idx on public.achievements (user_id);
create index achievements_challenge_idx on public.achievements (challenge_id);
alter table public.achievements enable row level security;

create policy "achievements_select_own" on public.achievements for select
  to authenticated using ((select auth.uid()) = user_id);
create policy "achievements_insert_own" on public.achievements for insert
  to authenticated with check ((select auth.uid()) = user_id);
create policy "achievements_update_own" on public.achievements for update
  to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "achievements_delete_own" on public.achievements for delete
  to authenticated using ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.achievements to authenticated;

-- 6. Activity Records (Immutable raw completion log for accurate streak recalculation)
create table public.activity_records (
  id uuid primary key default gen_random_uuid(),
  user_id text not null default auth.uid() references auth."user"(id) on delete cascade,
  achievement_id uuid not null references public.achievements(id) on delete cascade,
  activity_type text not null,
  completed_at timestamptz not null default now(),
  activity_date date not null default current_date,
  source_reference text not null default 'manual' check (source_reference in ('manual', 'external_verified')),
  notes text not null default '',
  idempotency_key text,
  created_at timestamptz not null default now(),
  unique (user_id, idempotency_key)
);

create index activity_records_user_idx on public.activity_records (user_id, completed_at desc);
create index activity_records_achievement_idx on public.activity_records (achievement_id, completed_at desc);
alter table public.activity_records enable row level security;

create policy "activity_select_own" on public.activity_records for select
  to authenticated using ((select auth.uid()) = user_id);
create policy "activity_insert_own" on public.activity_records for insert
  to authenticated with check ((select auth.uid()) = user_id);
create policy "activity_delete_own" on public.activity_records for delete
  to authenticated using ((select auth.uid()) = user_id);

grant select, insert, delete on public.activity_records to authenticated;

-- 7. Reminder Preferences
create table public.reminder_preferences (
  id uuid primary key default gen_random_uuid(),
  user_id text not null unique default auth.uid() references auth."user"(id) on delete cascade,
  enabled boolean not null default true,
  timezone text not null default 'UTC',
  daily_preferences jsonb not null default '{"morningHour": 9, "eveningHour": 19}'::jsonb,
  weekly_preferences jsonb not null default '{"reminderDays": [1, 3, 6, 7]}'::jsonb,
  quiet_hours jsonb not null default '{"enabled": true, "startHour": 22, "endHour": 7}'::jsonb,
  advance_reminder_settings jsonb not null default '{"advanceHours": 6}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.reminder_preferences enable row level security;

create policy "reminders_select_own" on public.reminder_preferences for select
  to authenticated using ((select auth.uid()) = user_id);
create policy "reminders_insert_own" on public.reminder_preferences for insert
  to authenticated with check ((select auth.uid()) = user_id);
create policy "reminders_update_own" on public.reminder_preferences for update
  to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

grant select, insert, update on public.reminder_preferences to authenticated;

-- 8. Push Subscriptions (Multiple devices per user)
create table public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id text not null default auth.uid() references auth."user"(id) on delete cascade,
  device_name text not null default 'Web Browser',
  endpoint text not null,
  public_key text not null,
  auth_key text not null,
  created_at timestamptz not null default now(),
  last_used_at timestamptz,
  unique (user_id, endpoint)
);

create index push_subscriptions_user_idx on public.push_subscriptions (user_id);
alter table public.push_subscriptions enable row level security;

create policy "push_select_own" on public.push_subscriptions for select
  to authenticated using ((select auth.uid()) = user_id);
create policy "push_insert_own" on public.push_subscriptions for insert
  to authenticated with check ((select auth.uid()) = user_id);
create policy "push_update_own" on public.push_subscriptions for update
  to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "push_delete_own" on public.push_subscriptions for delete
  to authenticated using ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.push_subscriptions to authenticated;

-- 9. Notification Logs (Idempotent delivery tracking)
create table public.notification_logs (
  id uuid primary key default gen_random_uuid(),
  user_id text not null default auth.uid() references auth."user"(id) on delete cascade,
  achievement_id uuid references public.achievements(id) on delete set null,
  notification_type text not null,
  idempotency_key text not null,
  scheduled_at timestamptz not null default now(),
  delivered_at timestamptz,
  delivery_status text not null default 'pending' check (delivery_status in ('pending', 'sent', 'failed', 'skipped_quiet_hours')),
  error_message text,
  unique (user_id, idempotency_key)
);

create index notification_logs_user_idx on public.notification_logs (user_id, scheduled_at desc);
alter table public.notification_logs enable row level security;

create policy "notif_logs_select_own" on public.notification_logs for select
  to authenticated using ((select auth.uid()) = user_id);

grant select on public.notification_logs to authenticated;
