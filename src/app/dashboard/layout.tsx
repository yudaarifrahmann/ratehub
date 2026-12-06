import * as React from "react";
import { Suspense } from "react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { DashboardShellSkeleton } from "@/components/shared/loading-skeleton";
import { requireAdmin } from "@/lib/supabase/auth";

async function ProtectedDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const admin = await requireAdmin();

  return <DashboardShell admin={admin}>{children}</DashboardShell>;
}

export default function DashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <Suspense fallback={<DashboardShellSkeleton />}>
      <ProtectedDashboardLayout>{children}</ProtectedDashboardLayout>
    </Suspense>
  );
}
