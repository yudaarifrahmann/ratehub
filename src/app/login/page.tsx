import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import {
  LoginForm,
  type LoginNotice,
} from "@/components/auth/login-form";
import { BrandLogo } from "@/components/layout/brand-logo";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getActiveAdmin } from "@/lib/supabase/auth";

export const metadata: Metadata = {
  title: "Login Admin",
  description: "Halaman masuk administrator platform RateHub.",
};

interface LoginSearchParams {
  error?: string;
  status?: string;
}

function resolveInitialNotice(params: LoginSearchParams): LoginNotice | null {
  if (params.error === "session_expired") {
    return {
      variant: "error",
      message: "Sesi Anda telah berakhir. Silakan masuk kembali.",
    };
  }

  if (params.error === "unauthorized") {
    return {
      variant: "error",
      message:
        "Akun Anda tidak memiliki akses administrator atau sedang dinonaktifkan.",
    };
  }

  if (params.error === "unconfigured") {
    return {
      variant: "error",
      message:
        "Layanan autentikasi belum dikonfigurasi. Periksa environment variables sistem.",
    };
  }

  if (params.status === "logged_out") {
    return {
      variant: "info",
      message: "Anda telah keluar dari sesi administrator.",
    };
  }

  return null;
}

function LoginCardSkeleton() {
  return (
    <Card className="w-full">
      <CardHeader className="space-y-3">
        <Skeleton className="h-8 w-36" />
        <Skeleton className="h-5 w-48" />
        <Skeleton className="h-3.5 w-64" />
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-1.5">
          <Skeleton className="h-3.5 w-20" />
          <Skeleton className="h-8 w-full" />
        </div>
        <div className="space-y-1.5">
          <Skeleton className="h-3.5 w-20" />
          <Skeleton className="h-8 w-full" />
        </div>
        <Skeleton className="h-8 w-full" />
      </CardContent>
    </Card>
  );
}

async function LoginContent({
  searchParams,
}: {
  searchParams: Promise<LoginSearchParams>;
}) {
  const admin = await getActiveAdmin();
  if (admin) {
    redirect("/dashboard");
  }

  const resolvedParams = await searchParams;
  const initialNotice = resolveInitialNotice(resolvedParams);

  return <LoginForm initialNotice={initialNotice} />;
}

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<LoginSearchParams>;
}) {
  return (
    <div className="flex min-h-screen flex-col justify-between bg-background px-4 py-5 sm:px-6">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between">
        <BrandLogo href="/login" subtitle="Rating Platform" />
        <ThemeToggle />
      </header>

      <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10">
        <Suspense fallback={<LoginCardSkeleton />}>
          <LoginContent searchParams={searchParams} />
        </Suspense>
      </main>

      <footer className="mx-auto flex w-full max-w-5xl flex-col items-center justify-between gap-2 border-t border-border pt-4 text-xs text-muted-foreground sm:flex-row">
        <span>RateHub · Centralized Rating Management</span>
        <span>Akses khusus administrator</span>
      </footer>
    </div>
  );
}
