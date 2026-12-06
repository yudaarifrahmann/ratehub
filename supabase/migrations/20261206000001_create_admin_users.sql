-- =============================================================================
-- RateHub Tahap 2: Tabel Administrator & Kebijakan RLS
-- =============================================================================
-- Jalankan SQL ini di Supabase Dashboard -> SQL Editor (urutan ke-1).
-- Tabel ini memisahkan akun autentikasi umum (auth.users) dengan daftar
-- administrator resmi yang berhak mengakses dashboard RateHub.

create table if not exists public.admin_users (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text,
  role text not null default 'admin' check (role in ('super_admin', 'admin')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_admin_users_active
  on public.admin_users (id)
  where is_active = true;

-- Fungsi & trigger otomatis untuk memperbarui kolom updated_at
create or replace function public.handle_admin_users_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_admin_users_updated_at on public.admin_users;

create trigger set_admin_users_updated_at
  before update on public.admin_users
  for each row
  execute function public.handle_admin_users_updated_at();

-- Aktifkan Row Level Security (RLS)
alter table public.admin_users enable row level security;

-- Hanya user terautentikasi yang dapat membaca baris miliknya sendiri.
-- Tidak ada policy INSERT/UPDATE/DELETE untuk anon maupun authenticated user
-- sehingga tidak ada pendaftaran atau eskalasi hak akses dari sisi client.
drop policy if exists "Admin can view own admin record" on public.admin_users;

create policy "Admin can view own admin record"
  on public.admin_users
  for select
  to authenticated
  using (auth.uid() = id);

-- =============================================================================
-- Contoh Pembuatan Admin Pertama (Jalankan Manual di Supabase SQL Editor)
-- =============================================================================
-- 1. Buat user terlebih dahulu di Supabase Dashboard -> Authentication -> Users
--    (Add user -> Create new user) dengan email & password admin yang diinginkan.
-- 2. Lalu jalankan query berikut dengan mengganti EMAIL_ADMIN_ANDA:
--
-- insert into public.admin_users (id, email, full_name, role, is_active)
-- select id, email, 'Administrator RateHub', 'super_admin', true
-- from auth.users
-- where email = 'EMAIL_ADMIN_ANDA'
-- on conflict (id) do update
-- set
--   email = excluded.email,
--   full_name = excluded.full_name,
--   role = excluded.role,
--   is_active = true;
