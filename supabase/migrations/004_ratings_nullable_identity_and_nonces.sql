-- =============================================================================
-- RateHub Tahap 5: Penyesuaian Identitas Opsional Ratings & Anti-Replay Nonces
-- =============================================================================
-- Jalankan SQL ini di Supabase Dashboard -> SQL Editor setelah 001, 002, dan 003.
-- 1. Mengizinkan kolom name dan class bernilai NULL pada public.ratings apabila
--    konfigurasi collect_name atau collect_class dinonaktifkan di Tahap 4.
-- 2. Menambahkan tabel internal public.api_request_nonces (RLS aktif tanpa policy
--    publik) untuk proteksi anti-replay request server-to-server lintas instance.

do $$
declare
  c_name text;
begin
  -- Hapus constraint check lama pada kolom name & class di public.ratings jika ada
  for c_name in
    select conname
    from pg_constraint
    where conrelid = 'public.ratings'::regclass
      and contype = 'c'
      and (
        pg_get_constraintdef(oid) ilike '%name%'
        or pg_get_constraintdef(oid) ilike '%class%'
      )
  loop
    execute format('alter table public.ratings drop constraint if exists %I', c_name);
  end loop;
end $$;

alter table public.ratings
  alter column name drop not null,
  alter column class drop not null;

alter table public.ratings
  add constraint ratings_name_non_empty_check
    check (name is null or char_length(trim(name)) > 0),
  add constraint ratings_class_non_empty_check
    check (class is null or char_length(trim(class)) > 0);

-- Tabel internal anti-replay untuk nonce HMAC API server-to-server
create table if not exists public.api_request_nonces (
  nonce_hash text primary key,
  source text not null check (char_length(trim(source)) > 0),
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_api_request_nonces_expires_at
  on public.api_request_nonces (expires_at);

-- Aktifkan RLS tanpa policy publik: hanya dapat diakses oleh service_role di server
alter table public.api_request_nonces enable row level security;
