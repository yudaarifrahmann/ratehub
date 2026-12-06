import { io } from "next/cache";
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
  RatingCategoryFilter,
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
  website_appearance_rating: number | null;
  website_performance_rating: number | null;
  comment: string | null;
  source: string;
  config_snapshot: Record<string, unknown> | null;
  created_at: string;
}

function clampLegacyScore(value: number | string): number {
  const num = Number(value);
  if (!Number.isFinite(num)) return 1;
  return Math.min(5, Math.max(1, Math.round(num)));
}

function normalizeRatingRow(row: RawRatingRow): RatingRecord {
  const numericRating = Number(row.rating);
  const appearanceRating =
    typeof row.website_appearance_rating === "number" &&
    Number.isFinite(row.website_appearance_rating)
      ? row.website_appearance_rating
      : clampLegacyScore(row.rating);
  const performanceRating =
    typeof row.website_performance_rating === "number" &&
    Number.isFinite(row.website_performance_rating)
      ? row.website_performance_rating
      : clampLegacyScore(row.rating);

  return {
    id: row.id,
    name: row.name,
    class: row.class,
    rating: Number.isFinite(numericRating)
      ? numericRating
      : Number(((appearanceRating + performanceRating) / 2).toFixed(2)),
    website_appearance_rating: appearanceRating,
    website_performance_rating: performanceRating,
    comment: row.comment,
    source: row.source,
    config_snapshot: row.config_snapshot,
    created_at: row.created_at,
  };
}

function sanitizePostgrestSearch(input: string): string {
  return input.replace(/[,().%\\]/g, " ").replace(/\s+/g, " ").trim();
}

interface AverageRatingSummary {
  averageRating: number | null;
  averageAppearanceRating: number | null;
  averagePerformanceRating: number | null;
}

async function fetchAverageRatings(
  totalRatings: number
): Promise<AverageRatingSummary> {
  if (totalRatings === 0) {
    return {
      averageRating: null,
      averageAppearanceRating: null,
      averagePerformanceRating: null,
    };
  }

  const supabase = await createClient();
  let sumOverall = 0;
  let countOverall = 0;
  let sumAppearance = 0;
  let countAppearance = 0;
  let sumPerformance = 0;
  let countPerformance = 0;

  for (let offset = 0; offset < totalRatings; offset += BATCH_SIZE) {
    const { data, error } = await supabase
      .from("ratings")
      .select("rating, website_appearance_rating, website_performance_rating")
      .order("created_at", { ascending: false })
      .range(offset, offset + BATCH_SIZE - 1);

    if (error) {
      throw error;
    }

    if (!data || data.length === 0) {
      break;
    }

    for (const row of data) {
      const overallVal = Number(row.rating);
      if (Number.isFinite(overallVal)) {
        sumOverall += overallVal;
        countOverall += 1;
      }

      const appearanceVal =
        row.website_appearance_rating !== null &&
        row.website_appearance_rating !== undefined
          ? Number(row.website_appearance_rating)
          : clampLegacyScore(row.rating);
      if (Number.isFinite(appearanceVal)) {
        sumAppearance += appearanceVal;
        countAppearance += 1;
      }

      const performanceVal =
        row.website_performance_rating !== null &&
        row.website_performance_rating !== undefined
          ? Number(row.website_performance_rating)
          : clampLegacyScore(row.rating);
      if (Number.isFinite(performanceVal)) {
        sumPerformance += performanceVal;
        countPerformance += 1;
      }
    }
  }

  return {
    averageRating:
      countOverall > 0 ? Number((sumOverall / countOverall).toFixed(2)) : null,
    averageAppearanceRating:
      countAppearance > 0
        ? Number((sumAppearance / countAppearance).toFixed(2))
        : null,
    averagePerformanceRating:
      countPerformance > 0
        ? Number((sumPerformance / countPerformance).toFixed(2))
        : null,
  };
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
  await io();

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
            "id, name, class, rating, website_appearance_rating, website_performance_rating, comment, source, config_snapshot, created_at"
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
    const averages = await fetchAverageRatings(totalRatings);
    const recentRatings = (
      (recentResult.data ?? []) as RawRatingRow[]
    ).map(normalizeRatingRow);

    return {
      ok: true,
      data: {
        totalRatings,
        averageRating: averages.averageRating,
        averageAppearanceRating: averages.averageAppearanceRating,
        averagePerformanceRating: averages.averagePerformanceRating,
        todayRatings,
        recentRatings,
        trend: trendResult,
      },
    };
  } catch {
    return {
      ok: false,
      errorMessage:
        "Gagal memuat statistik rating dari database. Pastikan tabel ratings dan migration terbaru sudah tersedia.",
    };
  }
}

export function parseRatingsFilters(params: {
  q?: string;
  rating?: string;
  category?: string;
  from?: string;
  to?: string;
  page?: string;
}): RatingsQueryFilters {
  const query = typeof params.q === "string" ? params.q.trim() : "";
  const ratingRaw = typeof params.rating === "string" ? params.rating.trim() : "";
  const numericRating = Number(ratingRaw);
  const rating =
    ratingRaw &&
    Number.isInteger(numericRating) &&
    numericRating >= 1 &&
    numericRating <= 5
      ? String(numericRating)
      : "";

  const category: RatingCategoryFilter =
    params.category === "appearance" || params.category === "performance"
      ? params.category
      : "all";

  const dateFrom = isValidDateKey(params.from) ? params.from : "";
  const dateTo = isValidDateKey(params.to) ? params.to : "";
  const parsedPage = Number.parseInt(params.page ?? "1", 10);
  const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;

  return {
    query,
    rating,
    category,
    dateFrom,
    dateTo,
    page,
    pageSize: 10,
  };
}

/**
 * Mengambil data rating terpaginasi dari database Supabase beserta filter
 * pencarian nama/kelas, nilai rating per aspek, dan rentang tanggal Asia/Jakarta.
 */
export async function getRatingsPageData(
  filters: RatingsQueryFilters
): Promise<DataResult<RatingsPageResult>> {
  await io();

  try {
    const supabase = await createClient();

    const buildFilteredQuery = () => {
      let q = supabase
        .from("ratings")
        .select(
          "id, name, class, rating, website_appearance_rating, website_performance_rating, comment, source, config_snapshot, created_at",
          { count: "exact" }
        );

      const safeQuery = sanitizePostgrestSearch(filters.query);
      if (safeQuery) {
        q = q.or(`name.ilike.%${safeQuery}%,class.ilike.%${safeQuery}%`);
      }

      if (filters.rating) {
        const numericScore = Number(filters.rating);
        if (filters.category === "appearance") {
          q = q.eq("website_appearance_rating", numericScore);
        } else if (filters.category === "performance") {
          q = q.eq("website_performance_rating", numericScore);
        } else {
          q = q.or(
            `website_appearance_rating.eq.${numericScore},website_performance_rating.eq.${numericScore}`
          );
        }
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

    const pageQueryResult = await buildFilteredQuery()
      .order("created_at", { ascending: false })
      .range(offset, offset + filters.pageSize - 1);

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
        ratingOptions: DEFAULT_RATING_SCALE,
      },
    };
  } catch {
    return {
      ok: false,
      errorMessage:
        "Gagal mengambil daftar rating dari database. Pastikan koneksi Supabase dan migration terbaru sudah siap.",
    };
  }
}
