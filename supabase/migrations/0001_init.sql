-- TrailBE schema
-- Run in Supabase SQL editor.

create extension if not exists "pgcrypto";

-- ============================================================
-- PROFILES (1:1 auth.users)
-- ============================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null,
  role text not null default 'user' check (role in ('user','admin')),
  created_at timestamptz not null default now()
);

-- ============================================================
-- TRACES
-- ============================================================
create type trace_status as enum ('pending','approved','rejected');
create type trace_kind   as enum ('trail','gravel','both');

create table if not exists public.traces (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  status trace_status not null default 'pending',

  -- i18n title/description (jsonb {fr, nl, en})
  title jsonb not null,
  description jsonb not null default '{}'::jsonb,

  kind trace_kind not null default 'trail',
  region text not null,           -- e.g. "Ardennes", "Brabant Wallon", "Limburg"
  start_location text,
  difficulty smallint not null check (difficulty between 1 and 5),
  technicality smallint not null check (technicality between 1 and 5),
  beauty smallint not null check (beauty between 1 and 5),

  distance_km numeric(6,2) not null,
  elevation_gain_m integer not null,
  elevation_loss_m integer not null,
  avg_slope_m_per_km numeric(6,2) generated always as
    (case when distance_km > 0 then elevation_gain_m / distance_km else 0 end) stored,

  gpx_path text not null,         -- storage path in 'gpx' bucket
  bbox jsonb,                     -- {minLat,minLng,maxLat,maxLng}
  preview_geojson jsonb,          -- simplified line for cards / search map
  elevation_profile jsonb,        -- [{d:km, e:m}, ...] sampled

  created_at timestamptz not null default now(),
  approved_at timestamptz,
  approved_by uuid references public.profiles(id)
);

create index if not exists traces_region_idx on public.traces(region);
create index if not exists traces_status_idx on public.traces(status);
create index if not exists traces_kind_idx   on public.traces(kind);
create index if not exists traces_difficulty_idx on public.traces(difficulty);

-- ============================================================
-- PHOTOS
-- ============================================================
create table if not exists public.trace_photos (
  id uuid primary key default gen_random_uuid(),
  trace_id uuid not null references public.traces(id) on delete cascade,
  storage_path text not null,
  caption text,
  position smallint not null default 0,
  created_at timestamptz not null default now()
);

-- ============================================================
-- COMMENTS
-- ============================================================
create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  trace_id uuid not null references public.traces(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 4000),
  created_at timestamptz not null default now()
);

create index if not exists comments_trace_idx on public.comments(trace_id);

-- ============================================================
-- Helpers
-- ============================================================
create or replace function public.is_admin(uid uuid)
returns boolean language sql security definer as $$
  select exists(select 1 from public.profiles where id = uid and role = 'admin');
$$;

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer as $$
begin
  insert into public.profiles(id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email,'@',1)));
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================
-- RLS
-- ============================================================
alter table public.profiles     enable row level security;
alter table public.traces       enable row level security;
alter table public.trace_photos enable row level security;
alter table public.comments     enable row level security;

-- profiles: anyone reads, owner updates
drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles for select using (true);
drop policy if exists profiles_update on public.profiles;
create policy profiles_update on public.profiles for update using (auth.uid() = id);

-- traces: public reads only approved; author reads own; admin reads all
drop policy if exists traces_select_public on public.traces;
create policy traces_select_public on public.traces
  for select using (
    status = 'approved'
    or author_id = auth.uid()
    or public.is_admin(auth.uid())
  );

drop policy if exists traces_insert_auth on public.traces;
create policy traces_insert_auth on public.traces
  for insert with check (author_id = auth.uid());

drop policy if exists traces_update_admin on public.traces;
create policy traces_update_admin on public.traces
  for update using (public.is_admin(auth.uid()) or author_id = auth.uid());

drop policy if exists traces_delete_admin on public.traces;
create policy traces_delete_admin on public.traces
  for delete using (public.is_admin(auth.uid()) or author_id = auth.uid());

-- photos
drop policy if exists photos_select on public.trace_photos;
create policy photos_select on public.trace_photos
  for select using (
    exists (select 1 from public.traces t
            where t.id = trace_id
              and (t.status='approved' or t.author_id = auth.uid() or public.is_admin(auth.uid())))
  );
drop policy if exists photos_write on public.trace_photos;
create policy photos_write on public.trace_photos
  for all using (
    exists (select 1 from public.traces t
            where t.id = trace_id
              and (t.author_id = auth.uid() or public.is_admin(auth.uid())))
  ) with check (
    exists (select 1 from public.traces t
            where t.id = trace_id
              and (t.author_id = auth.uid() or public.is_admin(auth.uid())))
  );

-- comments
drop policy if exists comments_select on public.comments;
create policy comments_select on public.comments
  for select using (
    exists (select 1 from public.traces t
            where t.id = trace_id
              and (t.status='approved' or t.author_id = auth.uid() or public.is_admin(auth.uid())))
  );
drop policy if exists comments_insert on public.comments;
create policy comments_insert on public.comments
  for insert with check (author_id = auth.uid());
drop policy if exists comments_delete on public.comments;
create policy comments_delete on public.comments
  for delete using (author_id = auth.uid() or public.is_admin(auth.uid()));

-- ============================================================
-- Storage buckets (run separately if needed)
--   insert into storage.buckets (id,name,public) values ('gpx','gpx',true)
--     on conflict do nothing;
--   insert into storage.buckets (id,name,public) values ('photos','photos',true)
--     on conflict do nothing;
-- ============================================================
