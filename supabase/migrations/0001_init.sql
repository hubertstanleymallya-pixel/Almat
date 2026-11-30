-- ALMAT — Phase 2 production schema (PostgreSQL / Supabase).
-- Status: DESIGNED, NOT YET CONNECTED. Phase 1 stores the same shapes on-device.
-- Every private table is owner-scoped with row-level security (RLS).
-- Auth (email/password, verification, reset, Apple, Google) is provided by Supabase Auth
-- (auth.users); passwords are never stored by ALMAT.

create extension if not exists "pgcrypto";

-- Helper: standard owner policy
create or replace function public.almat_owner_policies(tbl regclass) returns void language plpgsql as $$
begin
  execute format('alter table %s enable row level security', tbl);
  execute format('create policy "owner select" on %s for select using (auth.uid() = user_id)', tbl);
  execute format('create policy "owner insert" on %s for insert with check (auth.uid() = user_id)', tbl);
  execute format('create policy "owner update" on %s for update using (auth.uid() = user_id) with check (auth.uid() = user_id)', tbl);
  execute format('create policy "owner delete" on %s for delete using (auth.uid() = user_id)', tbl);
end $$;

create table public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  preferred_name text not null check (char_length(preferred_name) between 1 and 40),
  birth_year int check (birth_year between 1900 and extract(year from now())::int),
  sex text check (sex in ('male','female','unspecified')) default 'unspecified',
  height_cm numeric(5,1) check (height_cm between 80 and 260),
  units text check (units in ('metric','imperial')) default 'metric',
  experience text check (experience in ('beginner','intermediate','advanced')),
  activity_level text check (activity_level in ('sedentary','light','moderate','active','very')),
  sports text[] default '{}', equipment text[] default '{}', limitations text[] default '{}',
  workout_location text, workout_minutes int check (workout_minutes between 5 and 120),
  wake_time time, sleep_time time, timezone text not null default 'UTC',
  show_calories boolean not null default true, language text default 'en',
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
select public.almat_owner_policies('public.profiles');

create table public.wellness_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  goal text not null check (goal in ('weight-management','maintenance','muscle','cardio','strength','flexibility','endurance','healthy')),
  active boolean not null default true, created_at timestamptz not null default now(),
  unique (user_id, goal)
);
select public.almat_owner_policies('public.wellness_goals');

create table public.dietary_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  diets text[] default '{}', allergies text, budget text, cooking_skill text, updated_at timestamptz default now()
);
select public.almat_owner_policies('public.dietary_preferences');

-- Shared reference catalogue (readable by all signed-in users, writable by admins only)
create table public.nutrition_foods (
  id text primary key, name text not null, name_sw text, region text,
  kcal numeric not null, protein numeric not null, carbs numeric not null, fat numeric not null,
  sat_fat numeric, fibre numeric, sugar numeric, sodium_mg numeric,
  units jsonb not null default '{}', source text not null, updated_at timestamptz default now()
);
alter table public.nutrition_foods enable row level security;
create policy "catalogue read" on public.nutrition_foods for select using (auth.role() = 'authenticated');

create table public.exercise_library (id text primary key, data jsonb not null, video_youtube_id text, video_verified_at timestamptz, updated_at timestamptz default now());
alter table public.exercise_library enable row level security;
create policy "catalogue read" on public.exercise_library for select using (auth.role() = 'authenticated');

create table public.sports_library (id text primary key, name text not null, category text not null, met numeric not null check (met > 0), updated_at timestamptz default now());
alter table public.sports_library enable row level security;
create policy "catalogue read" on public.sports_library for select using (auth.role() = 'authenticated');

create table public.food_photos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  storage_path text not null, -- private bucket "food-photos/{user_id}/..."
  created_at timestamptz not null default now(), delete_after timestamptz default now() + interval '30 days'
);
select public.almat_owner_policies('public.food_photos');

create table public.food_scan_results (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  photo_id uuid references public.food_photos(id) on delete set null,
  mode text check (mode in ('photo','label','text','voice','barcode')),
  raw jsonb not null, model text, created_at timestamptz not null default now()
);
select public.almat_owner_policies('public.food_scan_results');

create table public.meals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  local_day date not null,
  slot text not null check (slot in ('breakfast','morning-snack','lunch','afternoon-snack','dinner','evening-snack','drinks')),
  method text, scan_id uuid references public.food_scan_results(id) on delete set null,
  client_id text, -- offline idempotency key
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique (user_id, client_id)
);
create index meals_user_day on public.meals (user_id, local_day);
select public.almat_owner_policies('public.meals');

create table public.meal_ingredients (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  meal_id uuid not null references public.meals(id) on delete cascade,
  name text not null, food_id text references public.nutrition_foods(id),
  qty numeric not null check (qty >= 0), unit text not null, grams numeric not null check (grams >= 0 and grams < 5000),
  per100 jsonb not null, source text not null check (source in ('reference-table','ai-estimate','open-food-facts','user-entered')),
  confidence numeric check (confidence between 0 and 1)
);
create index meal_ingredients_meal on public.meal_ingredients (meal_id);
select public.almat_owner_policies('public.meal_ingredients');

create table public.saved_recipes (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  name text not null, items jsonb not null, created_at timestamptz default now()
);
select public.almat_owner_policies('public.saved_recipes');

create table public.water_intake (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  local_day date not null, ml int not null check (ml between 1 and 3000), logged_at timestamptz not null default now(),
  client_id text, unique (user_id, client_id)
);
create index water_user_day on public.water_intake (user_id, local_day);
select public.almat_owner_policies('public.water_intake');

create table public.workout_plans (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  title text not null, plan jsonb not null, scheduled_for date, created_at timestamptz default now()
);
select public.almat_owner_policies('public.workout_plans');

create table public.workout_sessions (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  plan_id uuid references public.workout_plans(id) on delete set null,
  local_day date not null, title text not null, planned_minutes int, actual_seconds int not null check (actual_seconds >= 0),
  rpe int check (rpe between 1 and 10), feedback text check (feedback in ('too-easy','just-right','too-hard','pain')),
  kcal_active int, completed_at timestamptz not null default now(), client_id text, unique (user_id, client_id)
);
select public.almat_owner_policies('public.workout_sessions');

create table public.workout_exercises (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  session_id uuid not null references public.workout_sessions(id) on delete cascade,
  exercise_id text not null, completed boolean not null, skipped boolean not null, sets int, reps int, seconds int, load_kg numeric
);
select public.almat_owner_policies('public.workout_exercises');

-- Activity records. Device imports carry the HealthKit sample UUID so re-syncs never duplicate,
-- and a manual entry that overlaps an imported workout is flagged rather than double counted.
create table public.activity_records (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  local_day date not null, activity_id text not null, name text not null,
  started_at timestamptz, minutes int not null check (minutes between 1 and 1440),
  kcal_active int, kcal_gross int,
  source text not null check (source in ('manual-estimate','workout','device')),
  external_id text, -- HKWorkout UUID for source='device'
  superseded_by uuid references public.activity_records(id),
  created_at timestamptz default now(),
  unique (user_id, source, external_id)
);
create index activity_user_day on public.activity_records (user_id, local_day);
select public.almat_owner_policies('public.activity_records');

create table public.health_sync_records (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  data_type text not null, anchor text, last_success_at timestamptz, last_error text, authorised boolean,
  unique (user_id, data_type)
);
select public.almat_owner_policies('public.health_sync_records');

create table public.daily_schedules (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  local_day date not null, items jsonb not null, unique (user_id, local_day)
);
select public.almat_owner_policies('public.daily_schedules');

create table public.notifications (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  category text not null check (category in ('hydration','workout','meals','sports','recovery','report','achievements','sleep','almat')),
  enabled boolean not null default true, quiet_start time, quiet_end time, every_min int, unique (user_id, category)
);
select public.almat_owner_policies('public.notifications');

create table public.ai_conversations (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('user','assistant')), content text not null, created_at timestamptz default now()
);
create index ai_conv_user on public.ai_conversations (user_id, created_at);
select public.almat_owner_policies('public.ai_conversations');

create table public.weekly_reports (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  week_start date not null, report jsonb not null, created_at timestamptz default now(), unique (user_id, week_start)
);
select public.almat_owner_policies('public.weekly_reports');

create table public.achievements (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  badge_id text not null, earned_at timestamptz not null default now(), unique (user_id, badge_id)
);
select public.almat_owner_policies('public.achievements');

create table public.companion_customisation (
  user_id uuid primary key references auth.users(id) on delete cascade,
  color text, accessory text, scene text, updated_at timestamptz default now()
);
select public.almat_owner_policies('public.companion_customisation');

create table public.user_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  water_goal_ml int check (water_goal_ml between 500 and 6000), report_day int check (report_day between 0 and 6),
  theme text, reduced_motion boolean default false, settings jsonb default '{}', updated_at timestamptz default now()
);
select public.almat_owner_policies('public.user_settings');

-- Explicit, revocable consents (data minimisation & audit)
create table public.privacy_permissions (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  permission text not null check (permission in ('share_logs_with_ai','ai_memory','store_food_photos','healthkit_upload')),
  granted boolean not null, changed_at timestamptz not null default now()
);
create index privacy_user on public.privacy_permissions (user_id, permission, changed_at desc);
select public.almat_owner_policies('public.privacy_permissions');

create table public.journal_entries (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  local_day date not null, text text not null check (char_length(text) <= 2000), mood int, created_at timestamptz default now()
);
select public.almat_owner_policies('public.journal_entries');

-- Account deletion: deleting auth.users cascades through every table above.
-- Food photos must also be removed from the private storage bucket by the delete-account function.
