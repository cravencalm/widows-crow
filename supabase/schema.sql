-- Widow's Crow CMS schema
-- Run once in Supabase: Dashboard → SQL Editor → paste → Run.

create extension if not exists "pgcrypto";

create table if not exists albums (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  cover_path text,
  price_pence integer not null default 800 check (price_pence >= 50),
  zip_url text, -- private Google Drive link, only shown to paid buyers
  published boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists tracks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  audio_path text not null,
  cover_path text,
  duration_seconds integer,
  album_id uuid references albums(id) on delete set null,
  for_sale boolean not null default true,
  price_pence integer not null default 150 check (price_pence >= 50),
  published boolean not null default true,
  featured boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

alter table tracks add column if not exists featured boolean not null default false;

create table if not exists videos (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  youtube_id text not null,
  published boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists gallery (
  id uuid primary key default gen_random_uuid(),
  image_path text not null,
  alt text not null default '',
  caption text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists zips (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  file_path text not null,
  file_size integer,
  description text,
  published boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists purchases (
  id uuid primary key default gen_random_uuid(),
  stripe_session_id text unique not null,
  item_type text not null check (item_type in ('track','album')),
  item_id uuid not null,
  email text,
  amount_pence integer,
  created_at timestamptz not null default now()
);

-- Lock everything down: only the server (service-role key) can read/write.
alter table albums enable row level security;
alter table tracks enable row level security;
alter table videos enable row level security;
alter table gallery enable row level security;
alter table zips enable row level security;
alter table purchases enable row level security;

-- Storage: covers & gallery are public; audio & zips are private (served via signed URLs).
insert into storage.buckets (id, name, public) values
  ('covers', 'covers', true),
  ('gallery', 'gallery', true),
  ('audio', 'audio', false),
  ('zips', 'zips', false)
on conflict (id) do nothing;
