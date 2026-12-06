import { Suspense } from "react";
import type { Metadata } from "next";
import { RatingConfigManager } from "@/components/configuration/rating-config-manager";
import { PageContentSkeleton } from "@/components/shared/loading-skeleton";
import { PageHeader } from "@/components/shared/page-header";
import { requireAdmin } from "@/lib/supabase/auth";
import { getRatingConfig } from "@/lib/supabase/rating-configs";

export const metadata: Metadata = {
  title: "Konfigurasi Rating",
  description:
    "Pengaturan struktur pertanyaan, skala nilai, identitas, dan tampilan popup rating RateHub.",
};

async function ProtectedConfigurationContent() {
  await requireAdmin();
  const result = await getRatingConfig();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Konfigurasi Rating"
        description="Atur pertanyaan, skala penilaian, validasi field, dan tampilan popup untuk website terintegrasi (WebPKL SMKN 1 Kawali)."
        badge={
          result.ok && result.data.config
            ? result.data.config.is_active
              ? "Aktif"
              : "Nonaktif"
            : undefined
        }
      />

      <RatingConfigManager result={result} />
    </div>
  );
}

export default function ConfigurationPage() {
  return (
    <Suspense fallback={<PageContentSkeleton />}>
      <ProtectedConfigurationContent />
    </Suspense>
  );
}
