import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  Gauge,
  Layout,
  MessageSquare,
} from "lucide-react";
import { RatingTrendChart } from "@/components/dashboard/rating-trend-chart";
import { RecentRatingsList } from "@/components/dashboard/recent-ratings-list";
import { ErrorState } from "@/components/shared/error-state";
import { DashboardOverviewSkeleton } from "@/components/shared/loading-skeleton";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { Button } from "@/components/ui/button";
import { formatRatingScore } from "@/lib/format/date";
import { requireAdmin } from "@/lib/supabase/auth";
import { getDashboardStatistics } from "@/lib/supabase/ratings";

export const metadata: Metadata = {
  title: "Dashboard",
  description: "Ringkasan statistik dan data rating aktual RateHub.",
};

async function ProtectedDashboardContent() {
  await requireAdmin();
  const result = await getDashboardStatistics();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Overview Dashboard"
        description="Statistik aktual rating Tampilan Web dan Performa Web di RateHub (zona waktu Asia/Jakarta)."
        actions={
          <Button size="sm" asChild>
            <Link href="/dashboard/ratings">
              <span>Lihat Data Rating</span>
              <ArrowRight className="size-3.5" />
            </Link>
          </Button>
        }
      />

      {!result.ok ? (
        <ErrorState
          title="Gagal memuat statistik dashboard"
          description={result.errorMessage}
        />
      ) : (
        <>
          <section
            aria-label="Ringkasan statistik rating"
            className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
          >
            <StatCard
              label="Total Rating"
              value={String(result.data.totalRatings)}
              helperText={
                result.data.totalRatings > 0
                  ? result.data.averageRating !== null
                    ? `Rata-rata gabungan ${formatRatingScore(result.data.averageRating)} / 5`
                    : "Total keseluruhan data rating masuk"
                  : "Belum ada rating yang tersimpan"
              }
              icon={MessageSquare}
            />
            <StatCard
              label="Rata-rata Tampilan Web"
              value={
                result.data.averageAppearanceRating !== null
                  ? formatRatingScore(result.data.averageAppearanceRating)
                  : "—"
              }
              helperText={
                result.data.averageAppearanceRating !== null
                  ? "Rata-rata skor Tampilan Web (1–5)"
                  : "Belum ada nilai rating"
              }
              icon={Layout}
            />
            <StatCard
              label="Rata-rata Performa Web"
              value={
                result.data.averagePerformanceRating !== null
                  ? formatRatingScore(result.data.averagePerformanceRating)
                  : "—"
              }
              helperText={
                result.data.averagePerformanceRating !== null
                  ? "Rata-rata skor Performa Web (1–5)"
                  : "Belum ada nilai rating"
              }
              icon={Gauge}
            />
            <StatCard
              label="Rating Hari Ini"
              value={String(result.data.todayRatings)}
              helperText="Diterima hari ini (WIB / Asia/Jakarta)"
              icon={CalendarDays}
            />
          </section>

          <section className="grid gap-4 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <RatingTrendChart
                data={result.data.trend}
                hasAnyRatings={result.data.trend.some(
                  (point) => point.count > 0
                )}
              />
            </div>

            <div className="lg:col-span-5">
              <RecentRatingsList ratings={result.data.recentRatings} />
            </div>
          </section>
        </>
      )}
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<DashboardOverviewSkeleton />}>
      <ProtectedDashboardContent />
    </Suspense>
  );
}
