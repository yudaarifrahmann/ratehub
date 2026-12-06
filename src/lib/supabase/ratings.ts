import {
  formatJakartaFullDate,
  formatJakartaShortDate,
  getJakartaDateKey,
  getJakartaDayEndIso,
  getJakartaDayStartIso,
  getLastNDaysJakartaKeys,
  isValidDateKey,
} from "@/lib/format/date";
import { createClient } from "./server";
import type {
  DashboardStatistics,
  RatingRecord,
  RatingsPageResult,
  RatingsQueryFilters,
  RatingTrendPoint,
} from "./types";

const BATCH_SIZE = 1000;
const TREND_DAYS = 14;
const DEFAULT_RATING_SCALE = [5, 4, 3, 2, 1];

export type DataResult<T> =
  | { ok: true; data: T }
  | { ok: false; errorMessage: string };

interface RawRatingRow {
  id: string;
  name: string | null;
  class: string | null;
  rating: number | string;
  comment: string | null;
  source: string;
  config_snapshot: Record<string, unknown> | null;
  created_at: string;
}

function normalizeRatingRow(row: RawRatingRow): RatingRecord {
  return {
    id: row.id,
    name: row.name,
    class: row.class,
    rating: Number(row.rating),
    comment: row.comment,
    source: row.source,
    config_snapshot: row.config_snapshot,
    created_at: row.created_at,
  };
}

function sanitizePostgrestSearch(input: string): string {
  return input.replace(/[,().%\\]/g, " ").replace(/\s+/g, " ").trim();
}

/**
 * Mengambil seluruh nilai rating secara bertahap per 1000 baris agar perhitungan
 * rata-rata tetap akurat ketika jumlah data melampaui batas default PostgREST.
 */
async function fetchAverageRating(
  totalRatings: number
): Promise<number | null> {
  if (totalRatings === 0) {
    return null;
  }

  const supabase = await createClient();
  let sum = 0;
  let count = 0;

  for (let offset = 0; offset < totalRatings; offset += BATCH_SIZE) {
    const { data, error } = await supabase
      .from("ratings")
      .select("rating")
      .order("created_at", { ascending: false })
      .range(offset, offset + BATCH_SIZE - 1);

    if (error) {
      throw error;
    }

    if (!data || data.length === 0) {
      break;
    }

    for (const row of data) {
      const numericValue = Number(row.rating);
      if (Number.isFinite(numericValue)) {
        sum += numericValue;
        count += 1;
      }
    }
  }

  if (count === 0) {
    return null;
  }

  return Number((sum / count).toFixed(2));
}

async function fetchTrendPoints(
  trendKeys: string[],
  startIso: string,
  endIso: string
): Promise<RatingTrendPoint[]> {
  const supabase = await createClient();
  const buckets = new Map<string, { sum: number; count: number }>();

  for (const key of trendKeys) {
    buckets.set(key, { sum: 0, count: 0 });
  }

  let offset = 0;
  while (true) {
    const { data, error } = await supabase
      .from("ratings")
      .select("rating, created_at")
      .gte("created_at", startIso)
      .lte("created_at", endIso)
      .order("created_at", { ascending: true })
      .range(offset, offset + BATCH_SIZE - 1);

    if (error) {
      throw error;
    }

    if (!data || data.length === 0) {
      break;
    }

    for (const row of data) {
      const dateKey = getJakartaDateKey(row.created_at);
      const bucket = buckets.get(dateKey);
      if (!bucket) continue;

      const numericValue = Number(row.rating);
      bucket.count += 1;
      if (Number.isFinite(numericValue)) {
        bucket.sum += numericValue;
      }
    }

    if (data.length < BATCH_SIZE) {
      break;
    }

    offset += BATCH_SIZE;
  }

  return trendKeys.map((dateKey) => {
    const bucket = buckets.get(dateKey) ?? { sum: 0, count: 0 };
    return {
      date: dateKey,
      label: formatJakartaShortDate(dateKey),
      fullDate: formatJakartaFullDate(dateKey),
      count: bucket.count,
      averageRating:
        bucket.count > 0
          ? Number((bucket.sum / bucket.count).toFixed(2))
          : null,
    };
  });
}

/**
 * Mengambil statistik aktual dashboard langsung dari Supabase PostgreSQL
 * dengan perhitungan hari ini berdasarkan zona waktu Asia/Jakarta.
 */
export async function getDashboardStatistics(): Promise<
  DataResult<DashboardStatistics>
> {
  try {
    const supabase = await createClient();
    const todayKey = getJakartaDateKey(new Date());
    const todayStartIso = getJakartaDayStartIso(todayKey);
    const todayEndIso = getJakartaDayEndIso(todayKey);
    const trendKeys = getLastNDaysJakartaKeys(TREND_DAYS);
    const trendStartIso = getJakartaDayStartIso(trendKeys[0]);

    const [totalResult, todayResult, recentResult, trendResult] =
      await Promise.all([
        supabase
          .from("ratings")
          .select("id", { count: "exact", head: true }),
        supabase
          .from("ratings")
          .select("id", { count: "exact", head: true })
          .gte("created_at", todayStartIso)
          .lte("created_at", todayEndIso),
        supabase
          .from("ratings")
          .select(
            "id, name, class, rating, comment, source, config_snapshot, created_at"
          )
          .order("created_at", { ascending: false })
          .limit(5),
        fetchTrendPoints(trendKeys, trendStartIso, todayEndIso),
      ]);

    if (totalResult.error) throw totalResult.error;
    if (todayResult.error) throw todayResult.error;
    if (recentResult.error) throw recentResult.error;

    const totalRatings = totalResult.count ?? 0;
    const todayRatings = todayResult.count ?? 0;
    const averageRating = await fetchAverageRating(totalRatings);
    const recentRatings = (
      (recentResult.data ?? []) as RawRatingRow[]
    ).map(normalizeRatingRow);

    return {
      ok: true,
      data: {
        totalRatings,
        averageRating,
        todayRatings,
        recentRatings,
        trend: trendResult,
      },
    };
  } catch {
    return {
      ok: false,
      errorMessage:
        "Gagal memuat statistik rating dari database. Pastikan tabel ratings sudah tersedia dan dapat diakses.",
    };
  }
}

async function fetchRatingFilterOptions(): Promise<number[]> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("ratings")
      .select("rating")
      .limit(500);

    if (error || !data) {
      return DEFAULT_RATING_SCALE;
    }

    const merged = new Set<number>(DEFAULT_RATING_SCALE);
    for (const row of data) {
      const value = Number(row.rating);
      if (Number.isFinite(value) && value > 0) {
        merged.add(value);
      }
    }

    return Array.from(merged).sort((a, b) => b - a);
  } catch {
    return DEFAULT_RATING_SCALE;
  }
}

export function parseRatingsFilters(params: {
  q?: string;
  rating?: string;
  from?: string;
  to?: string;
  page?: string;
}): RatingsQueryFilters {
  const query = typeof params.q === "string" ? params.q.trim() : "";
  const ratingRaw = typeof params.rating === "string" ? params.rating.trim() : "";
  const numericRating = Number(ratingRaw);
  const rating =
    ratingRaw && Number.isFinite(numericRating) && numericRating > 0
      ? String(numericRating)
      : "";

  const dateFrom = isValidDateKey(params.from) ? params.from : "";
  const dateTo = isValidDateKey(params.to) ? params.to : "";
  const parsedPage = Number.parseInt(params.page ?? "1", 10);
  const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;

  return {
    query,
    rating,
    dateFrom,
    dateTo,
    page,
    pageSize: 10,
  };
}

/**
 * Mengambil data rating terpaginasi dari database Supabase beserta filter
 * pencarian nama/kelas, nilai rating, dan rentang tanggal Asia/Jakarta.
 */
export async function getRatingsPageData(
  filters: RatingsQueryFilters
): Promise<DataResult<RatingsPageResult>> {
  try {
    const supabase = await createClient();

    const buildFilteredQuery = () => {
      let q = supabase
        .from("ratings")
        .select(
          "id, name, class, rating, comment, source, config_snapshot, created_at",
          { count: "exact" }
        );

      const safeQuery = sanitizePostgrestSearch(filters.query);
      if (safeQuery) {
        q = q.or(`name.ilike.%${safeQuery}%,class.ilike.%${safeQuery}%`);
      }

      if (filters.rating) {
        q = q.eq("rating", Number(filters.rating));
      }

      if (filters.dateFrom) {
        q = q.gte("created_at", getJakartaDayStartIso(filters.dateFrom));
      }

      if (filters.dateTo) {
        q = q.lte("created_at", getJakartaDayEndIso(filters.dateTo));
      }

      return q;
    };

    const offset = (filters.page - 1) * filters.pageSize;

    const [pageQueryResult, ratingOptions] = await Promise.all([
      buildFilteredQuery()
        .order("created_at", { ascending: false })
        .range(offset, offset + filters.pageSize - 1),
      fetchRatingFilterOptions(),
    ]);

    if (pageQueryResult.error) {
      throw pageQueryResult.error;
    }

    const totalCount = pageQueryResult.count ?? 0;
    const totalPages = Math.max(1, Math.ceil(totalCount / filters.pageSize));
    const safePage = Math.min(filters.page, totalPages);

    let rows = (pageQueryResult.data ?? []) as RawRatingRow[];

    if (safePage !== filters.page && totalCount > 0) {
      const clampedOffset = (safePage - 1) * filters.pageSize;
      const clampedResult = await buildFilteredQuery()
        .order("created_at", { ascending: false })
        .range(clampedOffset, clampedOffset + filters.pageSize - 1);

      if (clampedResult.error) {
        throw clampedResult.error;
      }

      rows = (clampedResult.data ?? []) as RawRatingRow[];
    }

    return {
      ok: true,
      data: {
        items: rows.map(normalizeRatingRow),
        totalCount,
        totalPages,
        currentPage: safePage,
        pageSize: filters.pageSize,
        ratingOptions,
      },
    };
  } catch {
    return {
      ok: false,
      errorMessage:
        "Gagal mengambil daftar rating dari database. Pastikan koneksi Supabase dan tabel ratings sudah siap.",
    };
  }
}
