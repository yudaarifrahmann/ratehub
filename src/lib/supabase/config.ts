export interface SupabaseConfig {
  url: string;
  anonKey: string;
}

/**
 * Memeriksa apakah environment variables Supabase sudah terisi.
 * Aman dipanggil pada tahap inisialisasi sebelum kredensial dikonfigurasi.
 */
export function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  return Boolean(url && anonKey);
}

/**
 * Mengambil dan memvalidasi environment variables Supabase.
 * Hanya membaca variabel publik resmi tanpa kredensial hardcode.
 */
export function getSupabaseEnv(): SupabaseConfig {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  if (!url || !anonKey) {
    throw new Error(
      "Konfigurasi Supabase belum lengkap. Pastikan NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY sudah diisi di .env.local."
    );
  }

  return { url, anonKey };
}
