-- =============================================================================
-- RateHub Tahap 3: Tabel Ratings & Kebijakan RLS
-- =============================================================================
-- Jalankan SQL ini di Supabase Dashboard -> SQL Editor setelah 001_create_admin_users.sql.
-- Tabel ini menyimpan data rating yang masuk dari website eksternal (tahap awal: 'webpkl')
-- dan siap menampung snapshot konfigurasi rating pada Tahap 4.

create extension if not exists pgcrypto;

create table if not exists public.ratings (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) > 0),
  class text not null check (char_length(trim(class)) > 0),
  rating numeric(5, 2) not null check (rating > 0),
  comment text,
  source text not null default 'webpkl' check (char_length(trim(source)) > 0),
  config_snapshot jsonb,
  created_at timestamptz not null default now()
);

-- Indeks untuk query statistik terbaru, filter nilai rating, sumber, dan pagination
create index if not exists idx_ratings_created_at_desc
  on public.ratings (created_at desc);

create index if not exists idx_ratings_rating
  on public.ratings (rating);

create index if not exists idx_ratings_source
  on public.ratings (source);

-- Aktifkan Row Level Security (RLS)
alter table public.ratings enable row level security;

-- Hanya administrator yang terdaftar dan berstatus aktif (is_active = true)
-- di public.admin_users yang diperbolehkan membaca data rating.
-- Tidak ada akses SELECT untuk anon maupun user biasa.
-- Policy INSERT publik belum dibuat pada Tahap 3 (akan dirancang pada tahap API penerimaan rating).
drop policy if exists "Active admins can view ratings" on public.ratings;

create policy "Active admins can view ratings"
  on public.ratings
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.admin_users admin
      where admin.id = auth.uid()
        and admin.is_active = true
    )
  );
