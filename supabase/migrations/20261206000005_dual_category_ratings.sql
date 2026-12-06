-- =============================================================================
-- RateHub Redesign Popup: Dual Category Ratings (Tampilan Web & Performa Web)
-- =============================================================================
-- Jalankan SQL ini di Supabase Dashboard -> SQL Editor setelah migration 001–004.
-- Menambahkan kolom website_appearance_rating dan website_performance_rating (1–5)
-- pada public.ratings secara aman tanpa menghapus data rating sebelumnya.

alter table public.ratings
  add column if not exists website_appearance_rating smallint,
  add column if not exists website_performance_rating smallint;

-- Backfill aman untuk data rating lama (jika sudah ada data sebelumnya)
update public.ratings
set
  website_appearance_rating = coalesce(
    website_appearance_rating,
    least(5, greatest(1, round(rating)::smallint))
  ),
  website_performance_rating = coalesce(
    website_performance_rating,
    least(5, greatest(1, round(rating)::smallint))
  )
where website_appearance_rating is null
   or website_performance_rating is null;

alter table public.ratings
  alter column website_appearance_rating set not null,
  alter column website_performance_rating set not null;

alter table public.ratings
  drop constraint if exists ratings_appearance_range_check,
  drop constraint if exists ratings_performance_range_check;

alter table public.ratings
  add constraint ratings_appearance_range_check
    check (website_appearance_rating >= 1 and website_appearance_rating <= 5),
  add constraint ratings_performance_range_check
    check (website_performance_rating >= 1 and website_performance_rating <= 5);

create index if not exists idx_ratings_appearance_rating
  on public.ratings (website_appearance_rating);

create index if not exists idx_ratings_performance_rating
  on public.ratings (website_performance_rating);

-- Perbarui default tampilan dan judul pertanyaan untuk konfigurasi baru
-- (tidak menimpa konfigurasi yang sudah pernah disimpan)
alter table public.rating_configs
  alter column appearance set default '{"theme":"system","accentColor":"#2563eb","borderRadius":"rounded"}'::jsonb;
