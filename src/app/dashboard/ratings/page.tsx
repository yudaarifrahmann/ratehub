import { Suspense } from "react";
import type { Metadata } from "next";
import { RatingsManager } from "@/components/ratings/ratings-manager";
import { PageContentSkeleton } from "@/components/shared/loading-skeleton";
import { PageHeader } from "@/components/shared/page-header";
import { requireAdmin } from "@/lib/supabase/auth";
import {
  getRatingsPageData,
  parseRatingsFilters,
} from "@/lib/supabase/ratings";

export const metadata: Metadata = {
  title: "Data Rating",
  description: "Daftar dan riwayat rating dari website terintegrasi.",
};

interface RatingsSearchParams {
  q?: string;
  rating?: string;
  category?: string;
  from?: string;
  to?: string;
  page?: string;
}

async function ProtectedRatingsContent({
  searchParams,
}: {
  searchParams: Promise<RatingsSearchParams>;
}) {
  await requireAdmin();
  const resolvedParams = await searchParams;
  const filters = parseRatingsFilters(resolvedParams);
  const result = await getRatingsPageData(filters);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Data Rating"
        description="Lihat, cari, filter, dan periksa detail penilaian Tampilan Web serta Performa Web."
        badge={
          result.ok ? `${result.data.totalCount} Total` : undefined
        }
      />

      <RatingsManager result={result} filters={filters} />
    </div>
  );
}

export default function RatingsPage({
  searchParams,
}: {
  searchParams: Promise<RatingsSearchParams>;
}) {
  return (
    <Suspense fallback={<PageContentSkeleton />}>
      <ProtectedRatingsContent searchParams={searchParams} />
    </Suspense>
  );
}
