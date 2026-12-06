"use client";

import { useRouter } from "next/navigation";
import { AlertCircle, RefreshCw } from "lucide-react";
import { cn } from "cn";
import { Button } from "@/components/ui/button";

interface ErrorStateProps {
  title?: string;
  description: string;
  className?: string;
}

export function ErrorState({
  title = "Gagal memuat data",
  description,
  className,
}: ErrorStateProps) {
  const router = useRouter();

  return (
    <div
      role="alert"
      className={cn(
        "flex flex-col items-center justify-center rounded-xl border border-destructive/30 bg-destructive/5 px-6 py-10 text-center",
        className
      )}
    >
      <div className="flex size-10 items-center justify-center rounded-lg border border-destructive/30 bg-background text-destructive">
        <AlertCircle className="size-5" />
      </div>
      <h3 className="mt-3 text-sm font-medium text-foreground">{title}</h3>
      <p className="mt-1 max-w-md text-xs leading-relaxed text-muted-foreground">
        {description}
      </p>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => router.refresh()}
        className="mt-4"
      >
        <RefreshCw className="size-3.5" />
        <span>Muat Ulang</span>
      </Button>
    </div>
  );
}
