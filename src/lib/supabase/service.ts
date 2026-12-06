import { createClient as createSupabaseClient } from "@supabase/supabase-js";

/**
 * Mengembalikan status kesiapan environment server-only untuk API RateHub.
 * Jangan pernah dipanggil dari browser atau Client Component.
 */
export function isServiceSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  return Boolean(url && serviceRoleKey);
}

/**
 * Membuat Supabase client server-only menggunakan SUPABASE_SERVICE_ROLE_KEY.
 * Digunakan khusus oleh endpoint API backend (mis. /api/v1/config dan /api/v1/ratings)
 * agar tabel database tetap terlindungi oleh RLS ketat untuk anon/user biasa.
 */
export function createServiceClient() {
  if (typeof window !== "undefined") {
    throw new Error(
      "Service Supabase client hanya boleh digunakan di lingkungan server."
    );
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (!url || !serviceRoleKey) {
    throw new Error(
      "Konfigurasi server Supabase belum lengkap. Pastikan NEXT_PUBLIC_SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY tersedia."
    );
  }

  return createSupabaseClient(url, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
