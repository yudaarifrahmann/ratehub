import { Suspense } from "react";
import type { Metadata } from "next";
import { CheckCircle2, Database, KeyRound, ShieldCheck } from "lucide-react";
import { ThemeSettingsCard } from "@/components/dashboard/theme-settings-card";
import { EmptyState } from "@/components/shared/empty-state";
import { PageContentSkeleton } from "@/components/shared/loading-skeleton";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { requireAdmin } from "@/lib/supabase/auth";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const metadata: Metadata = {
  title: "Pengaturan",
  description: "Pengaturan tampilan, koneksi Supabase, dan sistem RateHub.",
};

async function ProtectedSettingsContent() {
  const admin = await requireAdmin();

  const supabaseReady = isSupabaseConfigured();
  const hasUrl = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL?.trim());
  const hasAnonKey = Boolean(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim());

  const envItems = [
    {
      key: "NEXT_PUBLIC_SUPABASE_URL",
      configured: hasUrl,
      description: "Endpoint URL project Supabase",
    },
    {
      key: "NEXT_PUBLIC_SUPABASE_ANON_KEY",
      configured: hasAnonKey,
      description: "Public anonymous key dari dashboard Supabase",
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Pengaturan"
        description="Preferensi antarmuka dan kesiapan konfigurasi dasar platform RateHub."
        badge="Tahap 2"
      />

      <ThemeSettingsCard />

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="text-base font-medium">
                Koneksi Supabase
              </CardTitle>
              <Badge
                variant={supabaseReady ? "secondary" : "outline"}
                className="font-normal"
              >
                {supabaseReady ? "Siap" : "Belum Diisi"}
              </Badge>
            </div>
            <CardDescription className="text-xs">
              Status environment variables yang dibutuhkan untuk Supabase client.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {envItems.map((item) => (
              <div
                key={item.key}
                className="flex items-center justify-between gap-3 rounded-lg border border-border px-3 py-2.5"
              >
                <div className="flex min-w-0 items-start gap-2.5">
                  {item.configured ? (
                    <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-foreground" />
                  ) : (
                    <Database className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                  )}
                  <div className="min-w-0">
                    <p className="truncate font-mono text-xs font-medium text-foreground">
                      {item.key}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {item.description}
                    </p>
                  </div>
                </div>
                <Badge variant="outline" className="shrink-0 font-normal">
                  {item.configured ? "Terisi" : "Kosong"}
                </Badge>
              </div>
            ))}

            <p className="text-xs leading-relaxed text-muted-foreground">
              Salin atau isi variabel di atas pada file{" "}
              <code className="rounded bg-muted px-1 py-0.5 font-mono text-[11px] text-foreground">
                .env.local
              </code>{" "}
              tanpa menuliskan kredensial langsung di dalam kode.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="text-base font-medium">
                Sesi Admin & Integrasi API
              </CardTitle>
              <KeyRound className="size-4 text-muted-foreground" />
            </div>
            <CardDescription className="text-xs">
              Informasi sesi administrator aktif dan persiapan token integrasi.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-muted/30 px-3 py-2.5">
              <div className="min-w-0">
                <p className="truncate text-xs font-medium text-foreground">
                  {admin.fullName || admin.email}
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  {admin.email}
                </p>
              </div>
              <Badge variant="secondary" className="shrink-0 font-normal">
                {admin.role}
              </Badge>
            </div>

            <EmptyState
              icon={ShieldCheck}
              badge="Tahap Berikutnya"
              title="Manajemen API integrasi belum diaktifkan"
              description="Pengelolaan API key untuk WebPKL SMKN 1 Kawali dan website eksternal lainnya akan ditambahkan pada tahap lanjutan."
              className="py-5"
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function SettingsPage() {
  return (
    <Suspense fallback={<PageContentSkeleton />}>
      <ProtectedSettingsContent />
    </Suspense>
  );
}
