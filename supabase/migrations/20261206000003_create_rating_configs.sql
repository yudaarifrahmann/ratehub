-- =============================================================================
-- RateHub Tahap 4: Tabel Konfigurasi Rating (public.rating_configs) & RLS
-- =============================================================================
-- Jalankan SQL ini di Supabase Dashboard -> SQL Editor (urutan ke-3,
-- setelah 20261206000001 dan 20261206000002).
-- Untuk MVP, tabel ini menyimpan satu konfigurasi utama/aktif
-- (dijamin oleh singleton_key = true) bagi integrasi awal WebPKL SMKN 1 Kawali.

create extension if not exists pgcrypto;

create table if not exists public.rating_configs (
  id uuid primary key default gen_random_uuid(),
  singleton_key boolean not null default true unique check (singleton_key = true),
  name text not null default 'WebPKL SMKN 1 Kawali' check (char_length(trim(name)) > 0),
  is_active boolean not null default true,
  rating_type text not null default 'stars' check (rating_type in ('stars', 'numeric')),
  rating_scale smallint not null default 5 check (rating_scale in (5, 10)),
  question_title text not null check (char_length(trim(question_title)) > 0),
  question_description text,
  collect_name boolean not null default true,
  collect_class boolean not null default true,
  enable_comment boolean not null default true,
  require_comment boolean not null default false,
  require_rating boolean not null default true,
  popup_enabled boolean not null default true,
  popup_title text not null check (char_length(trim(popup_title)) > 0),
  popup_description text,
  popup_position text not null default 'bottom-right' check (popup_position in ('center', 'bottom-right', 'bottom-left')),
  popup_delay integer not null default 3 check (popup_delay in (0, 3, 5, 10)),
  popup_frequency text not null default 'once_per_user' check (popup_frequency in ('every_visit', 'once_per_session', 'once_per_user')),
  submit_label text not null default 'Kirim Rating' check (char_length(trim(submit_label)) > 0),
  success_message text not null default 'Terima kasih! Penilaian Anda berhasil dikirim.' check (char_length(trim(success_message)) > 0),
  appearance jsonb not null default '{"theme":"system","accentColor":"#18181b","borderRadius":"rounded"}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint rating_configs_type_scale_check check (
    (rating_type = 'stars' and rating_scale = 5)
    or (rating_type = 'numeric' and rating_scale in (5, 10))
  ),
  constraint rating_configs_comment_check check (
    enable_comment or not require_comment
  ),
  constraint rating_configs_appearance_object_check check (
    jsonb_typeof(appearance) = 'object'
  )
);

-- Fungsi & trigger otomatis untuk memperbarui kolom updated_at saat konfigurasi berubah
create or replace function public.handle_rating_configs_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_rating_configs_updated_at on public.rating_configs;

create trigger set_rating_configs_updated_at
  before update on public.rating_configs
  for each row
  execute function public.handle_rating_configs_updated_at();

-- Aktifkan Row Level Security (RLS)
alter table public.rating_configs enable row level security;

-- Hanya admin aktif (is_active = true di public.admin_users) yang dapat membaca,
-- membuat, dan memperbarui konfigurasi melalui session terautentikasi.
-- Tidak ada akses SELECT/INSERT/UPDATE/DELETE untuk anon maupun pengguna umum.
drop policy if exists "Active admins can view rating configs" on public.rating_configs;
drop policy if exists "Active admins can insert rating configs" on public.rating_configs;
drop policy if exists "Active admins can update rating configs" on public.rating_configs;

create policy "Active admins can view rating configs"
  on public.rating_configs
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

create policy "Active admins can insert rating configs"
  on public.rating_configs
  for insert
  to authenticated
  with check (
    exists (
      select 1
      from public.admin_users admin
      where admin.id = auth.uid()
        and admin.is_active = true
    )
  );

create policy "Active admins can update rating configs"
  on public.rating_configs
  for update
  to authenticated
  using (
    exists (
      select 1
      from public.admin_users admin
      where admin.id = auth.uid()
        and admin.is_active = true
    )
  )
  with check (
    exists (
      select 1
      from public.admin_users admin
      where admin.id = auth.uid()
        and admin.is_active = true
    )
  );
