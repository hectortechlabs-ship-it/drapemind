-- DrapeMind AI: core schema.
-- Conventions: owner_id always references the authenticated user, every table has RLS
-- (see the _security migration), array columns hold small controlled vocabularies that are
-- validated in the application layer, and jsonb is reserved for computed reports.
create extension if not exists vector with schema extensions;
create extension if not exists pg_trgm with schema extensions;
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create type public.item_status as enum
  ('available','worn','needs_washing','washing','drying','ironing','dry_cleaner','repair','archived');
create type public.job_status as enum ('queued','processing','completed','failed','cancelled');

-- ───────────── identity ─────────────
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text check (char_length(display_name) <= 80),
  avatar_path text,
  age_range text, gender_identity text, occupation text,
  country text, city text, latitude double precision, longitude double precision,
  timezone text not null default 'Asia/Kolkata',
  currency text not null default 'INR' check (currency in ('INR','USD','EUR','GBP')),
  locale text not null default 'en' check (locale in ('en','hi','gu')),
  onboarded_at timestamptz,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.user_preferences (
  owner_id uuid primary key references public.profiles(id) on delete cascade,
  aesthetics text[] not null default '{}', categories text[] not null default '{}',
  favourite_colours text[] not null default '{}', disliked_colours text[] not null default '{}',
  brands text[] not null default '{}', fabrics text[] not null default '{}',
  avoid_materials text[] not null default '{}', cultural text[] not null default '{}',
  modesty text, climate text, comfort text, preferred_fit text,
  monthly_budget numeric(12,2) check (monthly_budget >= 0),
  avoid_repeat_days smallint not null default 5 check (avoid_repeat_days between 0 and 60),
  scoring_weights jsonb,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.user_measurements (
  owner_id uuid primary key references public.profiles(id) on delete cascade,
  height_cm numeric(5,1) check (height_cm between 50 and 260),
  chest_cm numeric(5,1), waist_cm numeric(5,1), hips_cm numeric(5,1), inseam_cm numeric(5,1),
  top_size text, bottom_size text, shoe_size text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
-- One row per recalculation, so the style timeline is real history rather than an estimate.
create table public.style_profiles (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  aesthetics jsonb not null, colours jsonb not null default '{}',
  source text not null check (source in ('quiz','feedback','wear','manual')),
  created_at timestamptz not null default now()
);
create index on public.style_profiles (owner_id, created_at desc);
create table public.style_quiz_responses (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  look_id text not null, liked boolean not null, favourite boolean not null default false,
  created_at timestamptz not null default now(), unique (owner_id, look_id)
);
create table public.colour_profiles (
  owner_id uuid primary key references public.profiles(id) on delete cascade,
  undertone text not null check (undertone in ('warm','cool','neutral','olive')),
  contrast text not null check (contrast in ('low','medium','high')),
  palette jsonb not null, confidence numeric(3,2) check (confidence between 0 and 1),
  notes text, source text not null check (source in ('ai','manual')),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);

-- ───────────── wardrobe ─────────────
create table public.wardrobes (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  kind text not null default 'home' check (kind in ('home','hostel','office','travel','storage')),
  is_default boolean not null default false,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create unique index wardrobes_one_default on public.wardrobes (owner_id) where is_default;
create index on public.wardrobes (owner_id);
create table public.wardrobe_members (
  wardrobe_id uuid not null references public.wardrobes(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(), primary key (wardrobe_id, user_id)
);
create index on public.wardrobe_members (user_id);
create table public.clothing_categories (
  slug text primary key, label text not null,
  slot text not null check (slot in ('top','bottom','onepiece','set','layer','footwear','accessory','drape')),
  wash_after_wears smallint, sort smallint not null default 0, active boolean not null default true
);
create table public.clothing_items (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  wardrobe_id uuid references public.wardrobes(id) on delete set null,
  name text not null check (char_length(name) between 1 and 120),
  category text not null references public.clothing_categories(slug),
  subcategory text, brand text, pattern text not null default 'solid', material text, fit text, size text,
  seasons text[] not null default '{}', occasions text[] not null default '{}',
  formality smallint not null default 2 check (formality between 1 and 5),
  warmth smallint not null default 2 check (warmth between 1 and 5),
  purchase_date date, purchase_price numeric(12,2) check (purchase_price >= 0),
  currency text not null default 'INR' check (currency in ('INR','USD','EUR','GBP')),
  purchase_location text,
  condition text not null default 'good' check (condition in ('new','excellent','good','fair','worn_out')),
  status public.item_status not null default 'available', available_on date,
  is_favourite boolean not null default false,
  wear_count integer not null default 0 check (wear_count >= 0),
  wears_since_wash integer not null default 0, last_worn_on date,
  care_instructions text, care_source text check (care_source in ('label','user','guidance')),
  notes text, ai_confidence numeric(3,2) check (ai_confidence between 0 and 1),
  user_verified boolean not null default false, is_demo boolean not null default false,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index on public.clothing_items (owner_id, created_at desc, id);
create index on public.clothing_items (owner_id, status);
create index on public.clothing_items (owner_id, category);
create index on public.clothing_items (wardrobe_id);
create index on public.clothing_items (category);
create index clothing_items_name_trgm on public.clothing_items using gin (name extensions.gin_trgm_ops);
create table public.clothing_images (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.clothing_items(id) on delete cascade,
  kind text not null check (kind in ('original','cutout','thumbnail')),
  bucket text not null check (bucket in ('wardrobe-originals','wardrobe-cutouts','wardrobe-thumbnails')),
  path text not null, width int, height int,
  created_at timestamptz not null default now(), unique (item_id, kind), unique (bucket, path)
);
create table public.clothing_colours (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.clothing_items(id) on delete cascade,
  hex text not null check (hex ~ '^#[0-9A-Fa-f]{6}$'), name text not null,
  is_primary boolean not null default false,
  proportion numeric(4,3) check (proportion between 0 and 1), position smallint not null default 0
);
create index on public.clothing_colours (item_id);
create unique index clothing_colours_one_primary on public.clothing_colours (item_id) where is_primary;
create table public.clothing_embeddings (
  item_id uuid primary key references public.clothing_items(id) on delete cascade,
  embedding extensions.vector(512) not null, model text not null,
  created_at timestamptz not null default now()
);
create index on public.clothing_embeddings using hnsw (embedding extensions.vector_cosine_ops);
create table public.clothing_tags (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 40), unique (owner_id, name)
);
create table public.clothing_tag_relations (
  item_id uuid not null references public.clothing_items(id) on delete cascade,
  tag_id uuid not null references public.clothing_tags(id) on delete cascade, primary key (item_id, tag_id)
);
create index on public.clothing_tag_relations (tag_id);
-- Explicit pairing verdicts from the user; they override the computed heuristic.
create table public.clothing_compatibility (
  owner_id uuid not null references public.profiles(id) on delete cascade,
  item_a uuid not null references public.clothing_items(id) on delete cascade,
  item_b uuid not null references public.clothing_items(id) on delete cascade,
  verdict smallint not null check (verdict in (-1, 1)),
  created_at timestamptz not null default now(),
  primary key (item_a, item_b), check (item_a < item_b)
);
create index on public.clothing_compatibility (owner_id);
create index on public.clothing_compatibility (item_b);
create table public.collections (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index on public.collections (owner_id);
create table public.collection_items (
  collection_id uuid not null references public.collections(id) on delete cascade,
  item_id uuid not null references public.clothing_items(id) on delete cascade,
  created_at timestamptz not null default now(), primary key (collection_id, item_id)
);
create index on public.collection_items (item_id);

-- ───────────── outfits & calendar ─────────────
create table public.events (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120), starts_on date not null,
  occasion text, dress_code text, people text[] not null default '{}', group_label text,
  avoid_repeat boolean not null default true, notes text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index on public.events (owner_id, starts_on);
create table public.outfits (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  name text not null default 'Untitled look', occasion text,
  source text not null default 'generated' check (source in ('generated','builder','stylist','recreated','packing')),
  scores jsonb, explanation text, board jsonb, notes text, is_favourite boolean not null default false,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index on public.outfits (owner_id, created_at desc);
create table public.outfit_items (
  outfit_id uuid not null references public.outfits(id) on delete cascade,
  item_id uuid not null references public.clothing_items(id) on delete cascade,
  slot text not null, primary key (outfit_id, item_id)
);
create index on public.outfit_items (item_id);
create table public.outfit_feedback (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  outfit_id uuid references public.outfits(id) on delete set null,
  item_ids uuid[] not null, rating smallint not null check (rating in (-1, 1)),
  reason text, occasion text, created_at timestamptz not null default now()
);
create index on public.outfit_feedback (owner_id, created_at desc);
create index on public.outfit_feedback (outfit_id);
create table public.outfit_recommendations (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  request jsonb not null, results jsonb not null,
  created_at timestamptz not null default now()
);
create index on public.outfit_recommendations (owner_id, created_at desc);
create table public.outfit_calendar (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  outfit_id uuid not null references public.outfits(id) on delete cascade,
  event_id uuid references public.events(id) on delete set null,
  planned_on date not null,
  status text not null default 'planned' check (status in ('planned','worn','skipped')),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique (owner_id, planned_on, outfit_id)
);
create index on public.outfit_calendar (outfit_id);
create index on public.outfit_calendar (event_id);
create table public.wear_history (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  item_id uuid not null references public.clothing_items(id) on delete cascade,
  outfit_id uuid references public.outfits(id) on delete set null,
  event_id uuid references public.events(id) on delete set null,
  worn_on date not null default current_date,
  created_at timestamptz not null default now(), unique (item_id, worn_on)
);
create index on public.wear_history (owner_id, worn_on desc);
create index on public.wear_history (outfit_id);
create index on public.wear_history (event_id);
create table public.laundry_records (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  item_id uuid not null references public.clothing_items(id) on delete cascade,
  from_status public.item_status not null, to_status public.item_status not null,
  created_at timestamptz not null default now()
);
create index on public.laundry_records (owner_id, created_at desc);
create index on public.laundry_records (item_id);

-- ───────────── shopping ─────────────
create table public.shopping_candidates (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  category text not null references public.clothing_categories(slug),
  attributes jsonb not null, price numeric(12,2) check (price >= 0),
  currency text not null default 'INR', brand text, source_url text, image_path text,
  report jsonb, score smallint check (score between 0 and 100), decision text,
  status text not null default 'considering' check (status in ('considering','purchased','skipped')),
  item_id uuid references public.clothing_items(id) on delete set null, decided_at timestamptz,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index on public.shopping_candidates (owner_id, created_at desc);
create index on public.shopping_candidates (category);
create index on public.shopping_candidates (item_id);
create table public.shopping_recommendations (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  request text not null, budget numeric(12,2), currency text, plan jsonb not null,
  created_at timestamptz not null default now()
);
create index on public.shopping_recommendations (owner_id, created_at desc);
create table public.purchase_comparisons (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  candidate_ids uuid[] not null check (cardinality(candidate_ids) between 2 and 4),
  result jsonb not null, created_at timestamptz not null default now()
);
create index on public.purchase_comparisons (owner_id);
create table public.wishlists (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  category text references public.clothing_categories(slug), colour_hex text,
  target_price numeric(12,2), currency text not null default 'INR',
  priority smallint not null default 2 check (priority between 1 and 3), reason text,
  candidate_id uuid references public.shopping_candidates(id) on delete set null,
  created_at timestamptz not null default now()
);
create index on public.wishlists (owner_id);
create index on public.wishlists (category);
create index on public.wishlists (candidate_id);
create table public.wardrobe_gap_reports (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  report jsonb not null, created_at timestamptz not null default now()
);
create index on public.wardrobe_gap_reports (owner_id, created_at desc);
create table public.wardrobe_analytics (
  owner_id uuid not null references public.profiles(id) on delete cascade,
  captured_on date not null default current_date, snapshot jsonb not null, primary key (owner_id, captured_on)
);

-- ───────────── travel ─────────────
create table public.travel_plans (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  destination text not null, starts_on date not null, ends_on date not null,
  purpose text, activities text[] not null default '{}', laundry_available boolean not null default false,
  max_items smallint, plan jsonb, created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(), check (ends_on >= starts_on)
);
create index on public.travel_plans (owner_id, starts_on);
create table public.packing_items (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.travel_plans(id) on delete cascade,
  item_id uuid references public.clothing_items(id) on delete set null,
  label text not null, quantity smallint not null default 1 check (quantity > 0),
  packed boolean not null default false, position smallint not null default 0
);
create index on public.packing_items (plan_id);
create index on public.packing_items (item_id);

-- ───────────── AI ─────────────
create table public.ai_conversations (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  title text not null default 'New conversation',
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index on public.ai_conversations (owner_id, updated_at desc);
create table public.ai_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.ai_conversations(id) on delete cascade,
  role text not null check (role in ('user','assistant')), content text not null default '', cards jsonb,
  created_at timestamptz not null default now()
);
create index on public.ai_messages (conversation_id, created_at);
create table public.ai_processing_jobs (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null, status public.job_status not null default 'processing',
  idempotency_key text not null, provider text, model text,
  input_tokens int, output_tokens int, cost_usd numeric(12,6),
  output jsonb, error text, created_at timestamptz not null default now(), finished_at timestamptz,
  unique (owner_id, kind, idempotency_key)
);
create index on public.ai_processing_jobs (status, created_at);
create table public.virtual_try_on_jobs (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  item_id uuid references public.clothing_items(id) on delete set null,
  candidate_id uuid references public.shopping_candidates(id) on delete set null,
  person_path text, result_path text, provider text, provider_job_id text,
  status public.job_status not null default 'queued', error text, attempts smallint not null default 0,
  is_saved boolean not null default false,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index on public.virtual_try_on_jobs (owner_id, created_at desc);
create index on public.virtual_try_on_jobs (item_id);
create index on public.virtual_try_on_jobs (candidate_id);

-- ───────────── engagement, billing, governance ─────────────
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null, title text not null, body text, link text, dedupe_key text,
  read_at timestamptz, created_at timestamptz not null default now(), unique (owner_id, dedupe_key)
);
create index on public.notifications (owner_id, created_at desc);
create table public.notification_preferences (
  owner_id uuid primary key references public.profiles(id) on delete cascade,
  morning_outfit boolean not null default false, morning_hour smallint not null default 7 check (morning_hour between 0 and 23),
  laundry boolean not null default true, events boolean not null default true,
  updated_at timestamptz not null default now()
);
create table public.user_devices (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  push_token text not null unique, platform text not null check (platform in ('ios','android','web')),
  created_at timestamptz not null default now()
);
create index on public.user_devices (owner_id);
create table public.plans (
  id text primary key, name text not null, price_inr numeric(10,2) not null, price_usd numeric(10,2) not null,
  limits jsonb not null, features text[] not null default '{}',
  razorpay_plan_id text, stripe_price_id text, active boolean not null default true, sort smallint not null default 0
);
create table public.subscriptions (
  owner_id uuid primary key references public.profiles(id) on delete cascade,
  plan_id text not null references public.plans(id) default 'free',
  provider text check (provider in ('razorpay','stripe','app_store','play_store')),
  provider_subscription_id text unique, status text not null default 'active',
  current_period_end timestamptz, cancel_at_period_end boolean not null default false,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index on public.subscriptions (plan_id);
create table public.payment_transactions (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references public.profiles(id) on delete set null,
  provider text not null, provider_event_id text not null, provider_payment_id text,
  kind text not null, amount numeric(12,2), currency text, status text not null,
  created_at timestamptz not null default now(), unique (provider, provider_event_id)
);
create index on public.payment_transactions (owner_id, created_at desc);
create table public.usage_records (
  owner_id uuid not null references public.profiles(id) on delete cascade,
  metric text not null, period date not null, used integer not null default 0 check (used >= 0),
  primary key (owner_id, metric, period)
);
create table public.challenges (
  id text primary key, name text not null, description text not null, days smallint not null,
  active boolean not null default true
);
create table public.challenge_participants (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  challenge_id text not null references public.challenges(id), started_on date not null default current_date,
  status text not null default 'active' check (status in ('active','completed','abandoned')),
  created_at timestamptz not null default now()
);
create unique index on public.challenge_participants (owner_id, challenge_id) where status = 'active';
create index on public.challenge_participants (challenge_id);
create table public.sharing_invitations (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  wardrobe_id uuid references public.wardrobes(id) on delete cascade,
  outfit_id uuid references public.outfits(id) on delete cascade,
  token text not null unique default encode(extensions.gen_random_bytes(18), 'hex'),
  label text, status text not null default 'pending' check (status in ('pending','accepted','revoked')),
  accepted_by uuid references public.profiles(id) on delete set null,
  expires_at timestamptz not null default now() + interval '14 days',
  created_at timestamptz not null default now(), check (num_nonnulls(wardrobe_id, outfit_id) = 1)
);
create index on public.sharing_invitations (owner_id);
create index on public.sharing_invitations (wardrobe_id);
create index on public.sharing_invitations (outfit_id);
create index on public.sharing_invitations (accepted_by);
create table public.consent_records (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  purpose text not null check (purpose in ('selfie_analysis','virtual_try_on','ai_photo_processing','model_training','terms')),
  granted boolean not null, policy_version text not null default '2026-12',
  created_at timestamptz not null default now()
);
create index on public.consent_records (owner_id, purpose, created_at desc);
create table public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references public.profiles(id) on delete set null,
  email text, subject text not null check (char_length(subject) between 3 and 160),
  message text not null check (char_length(message) between 5 and 4000),
  status text not null default 'open' check (status in ('open','in_progress','resolved')),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index on public.support_tickets (owner_id);
create index on public.support_tickets (status, created_at);
create table public.audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid, action text not null, target text, details jsonb, created_at timestamptz not null default now()
);
create index on public.audit_logs (created_at desc);
create table public.admin_roles (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  role text not null check (role in ('owner','support','finance','operations')),
  created_at timestamptz not null default now()
);
create table public.feature_flags (
  key text primary key, enabled boolean not null default true, description text, updated_at timestamptz not null default now()
);
create table public.weather_cache (
  key text primary key, payload jsonb not null, fetched_at timestamptz not null default now()
);

do $$ declare t text; begin
  for t in select table_name from information_schema.columns
           where table_schema='public' and column_name='updated_at' loop
    execute format('create or replace function public.set_updated_at() returns trigger language plpgsql set search_path='''' as
      $f$ begin new.updated_at = now(); return new; end $f$');
    execute format('create trigger set_updated_at before update on public.%I for each row execute function public.set_updated_at()', t);
  end loop; end $$;
revoke execute on function public.set_updated_at() from public, anon, authenticated;
