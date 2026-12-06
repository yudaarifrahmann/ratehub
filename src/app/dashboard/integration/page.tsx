import { Suspense } from "react";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { IntegrationGuide } from "@/components/integration/integration-guide";
import { PageContentSkeleton } from "@/components/shared/loading-skeleton";
import { PageHeader } from "@/components/shared/page-header";
import { requireAdmin } from "@/lib/supabase/auth";

export const metadata: Metadata = {
  title: "Integrasi & Widget",
  description:
    "Panduan pemasangan widget JavaScript mandiri dan dokumentasi integrasi API RateHub.",
};

async function ProtectedIntegrationContent() {
  await requireAdmin();

  const headerList = await headers();
  const host =
    headerList.get("x-forwarded-host") ??
    headerList.get("host") ??
    "localhost:3000";
  const proto =
    headerList.get("x-forwarded-proto") ??
    (host.startsWith("localhost") || host.startsWith("127.0.0.1")
      ? "http"
      : "https");
  const initialOrigin = `${proto}://${host}`;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Integrasi & Widget"
        description="Salin script widget mandiri dan ikuti panduan koneksi backend aplikasi klien dengan API RateHub."
        badge="API v1"
      />

      <IntegrationGuide initialOrigin={initialOrigin} />
    </div>
  );
}

export default function IntegrationPage() {
  return (
    <Suspense fallback={<PageContentSkeleton />}>
      <ProtectedIntegrationContent />
    </Suspense>
  );
}
