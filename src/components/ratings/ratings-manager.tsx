"use client";

import * as React from "react";
import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  Loader2,
  RotateCcw,
  Search,
  Star,
  X,
} from "lucide-react";
import { RatingBadge } from "@/components/ratings/rating-badge";
import { RatingDetailDialog } from "@/components/ratings/rating-detail-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { TableRowsSkeleton } from "@/components/shared/loading-skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  formatJakartaDateTime,
  formatRatingScore,
} from "@/lib/format/date";
import type { DataResult } from "@/lib/supabase/ratings";
import type {
  RatingCategoryFilter,
  RatingRecord,
  RatingsPageResult,
  RatingsQueryFilters,
} from "@/lib/supabase/types";

interface RatingsManagerProps {
  result: DataResult<RatingsPageResult>;
  filters: RatingsQueryFilters;
}

function buildRatingsUrl(next: Partial<RatingsQueryFilters>): string {
  const params = new URLSearchParams();

  if (next.query) params.set("q", next.query);
  if (next.rating) params.set("rating", next.rating);
  if (next.category && next.category !== "all") {
    params.set("category", next.category);
  }
  if (next.dateFrom) params.set("from", next.dateFrom);
  if (next.dateTo) params.set("to", next.dateTo);
  if (next.page && next.page > 1) params.set("page", String(next.page));

  const queryString = params.toString();
  return queryString ? `/dashboard/ratings?${queryString}` : "/dashboard/ratings";
}

function getVisiblePageNumbers(currentPage: number, totalPages: number): number[] {
  const maxVisible = 5;
  if (totalPages <= maxVisible) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  let start = Math.max(1, currentPage - 2);
  const end = Math.min(totalPages, start + maxVisible - 1);
  if (end - start + 1 < maxVisible) {
    start = Math.max(1, end - maxVisible + 1);
  }

  return Array.from({ length: end - start + 1 }, (_, index) => start + index);
}

export function RatingsManager({ result, filters }: RatingsManagerProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [searchInput, setSearchInput] = useState(filters.query);
  const [syncedQuery, setSyncedQuery] = useState(filters.query);
  const [selectedRating, setSelectedRating] = useState<RatingRecord | null>(
    null
  );

  if (filters.query !== syncedQuery) {
    setSyncedQuery(filters.query);
    setSearchInput(filters.query);
  }

  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === filters.query) {
      return;
    }

    const timer = window.setTimeout(() => {
      startTransition(() => {
        router.push(
          buildRatingsUrl({
            ...filters,
            query: trimmed,
            page: 1,
          })
        );
      });
    }, 350);

    return () => window.clearTimeout(timer);
  }, [searchInput, filters, router]);

  function navigateWithFilters(patch: Partial<RatingsQueryFilters>) {
    startTransition(() => {
      router.push(
        buildRatingsUrl({
          ...filters,
          query: searchInput.trim(),
          ...patch,
        })
      );
    });
  }

  function handleResetFilters() {
    setSearchInput("");
    startTransition(() => {
      router.push("/dashboard/ratings");
    });
  }

  function handleSearchSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    navigateWithFilters({ query: searchInput.trim(), page: 1 });
  }

  const hasActiveFilters = Boolean(
    filters.query ||
      filters.rating ||
      filters.category !== "all" ||
      filters.dateFrom ||
      filters.dateTo
  );

  if (!result.ok) {
    return (
      <ErrorState
        title="Gagal memuat data rating"
        description={result.errorMessage}
      />
    );
  }

  const { items, totalCount, totalPages, currentPage, pageSize, ratingOptions } =
    result.data;

  const startItem = totalCount === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const endItem = Math.min(currentPage * pageSize, totalCount);
  const visiblePages = getVisiblePageNumbers(currentPage, totalPages);

  return (
    <>
      <Card>
        <CardHeader className="gap-4 border-b border-border pb-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <CardTitle className="text-base font-medium">
                Daftar Rating Masuk
              </CardTitle>
              <CardDescription className="text-xs">
                Menampilkan nilai Tampilan Web &amp; Performa Web terpisah
                dengan pagination database dan waktu Asia/Jakarta.
              </CardDescription>
            </div>

            <div className="flex items-center gap-2">
              {isPending ? (
                <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Loader2 className="size-3.5 animate-spin" />
                  <span>Memuat...</span>
                </span>
              ) : null}
              <Badge variant="outline" className="tabular-nums font-normal">
                {totalCount} Data
              </Badge>
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-12 md:items-end">
            <form
              onSubmit={handleSearchSubmit}
              className="space-y-1.5 md:col-span-4"
            >
              <Label htmlFor="ratings-search" className="text-xs">
                Cari Nama atau Kelas
              </Label>
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="ratings-search"
                  type="search"
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  placeholder="Contoh: Ahmad atau XII RPL 1..."
                  className="pr-8 pl-8"
                />
                {searchInput ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    onClick={() => {
                      setSearchInput("");
                      navigateWithFilters({ query: "", page: 1 });
                    }}
                    aria-label="Hapus pencarian"
                    className="absolute top-1/2 right-1.5 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    <X className="size-3" />
                  </Button>
                ) : null}
              </div>
            </form>

            <div className="space-y-1.5 md:col-span-2">
              <Label htmlFor="category-filter" className="text-xs">
                Aspek Nilai
              </Label>
              <Select
                value={filters.category}
                onValueChange={(value) =>
                  navigateWithFilters({
                    category: value as RatingCategoryFilter,
                    page: 1,
                  })
                }
              >
                <SelectTrigger id="category-filter" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Semua Aspek</SelectItem>
                  <SelectItem value="appearance">Tampilan Web</SelectItem>
                  <SelectItem value="performance">Performa Web</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5 md:col-span-2">
              <Label htmlFor="rating-filter" className="text-xs">
                Nilai Bintang
              </Label>
              <Select
                value={filters.rating || "all"}
                onValueChange={(value) =>
                  navigateWithFilters({
                    rating: value === "all" ? "" : value,
                    page: 1,
                  })
                }
              >
                <SelectTrigger id="rating-filter" className="w-full">
                  <SelectValue placeholder="Semua nilai" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Semua Nilai</SelectItem>
                  {ratingOptions.map((option) => (
                    <SelectItem key={option} value={String(option)}>
                      {formatRatingScore(option)} Bintang
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-2 md:col-span-3">
              <div className="space-y-1.5">
                <Label htmlFor="date-from" className="text-xs">
                  Dari Tanggal
                </Label>
                <Input
                  id="date-from"
                  type="date"
                  value={filters.dateFrom}
                  max={filters.dateTo || undefined}
                  onChange={(event) =>
                    navigateWithFilters({
                      dateFrom: event.target.value,
                      page: 1,
                    })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="date-to" className="text-xs">
                  Sampai Tanggal
                </Label>
                <Input
                  id="date-to"
                  type="date"
                  value={filters.dateTo}
                  min={filters.dateFrom || undefined}
                  onChange={(event) =>
                    navigateWithFilters({
                      dateTo: event.target.value,
                      page: 1,
                    })
                  }
                />
              </div>
            </div>

            <div className="flex md:col-span-1 md:justify-end">
              {hasActiveFilters ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleResetFilters}
                  disabled={isPending}
                  className="w-full md:w-auto"
                >
                  <RotateCcw className="size-3.5" />
                  <span className="md:sr-only">Reset</span>
                </Button>
              ) : null}
            </div>
          </div>
        </CardHeader>

        <CardContent className="pt-4">
          {isPending ? (
            <TableRowsSkeleton rows={5} />
          ) : items.length === 0 ? (
            <EmptyState
              icon={Star}
              title={
                hasActiveFilters
                  ? "Tidak ada rating yang sesuai filter"
                  : "Belum ada data rating masuk"
              }
              description={
                hasActiveFilters
                  ? "Coba ubah kata kunci pencarian, aspek penilaian, nilai bintang, atau rentang tanggal."
                  : "Data rating yang dikirim dari sumber integrasi akan tampil di tabel ini secara otomatis."
              }
              action={
                hasActiveFilters ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleResetFilters}
                  >
                    <RotateCcw className="size-3.5" />
                    <span>Reset Filter</span>
                  </Button>
                ) : null
              }
            />
          ) : (
            <>
              <div className="hidden md:block">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Nama Pengguna</TableHead>
                      <TableHead>Kelas</TableHead>
                      <TableHead>Tampilan Web</TableHead>
                      <TableHead>Performa Web</TableHead>
                      <TableHead>Komentar</TableHead>
                      <TableHead>Sumber</TableHead>
                      <TableHead>Tanggal &amp; Waktu</TableHead>
                      <TableHead className="text-right">Aksi</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {items.map((item) => (
                      <TableRow key={item.id}>
                        <TableCell className="max-w-40 truncate font-medium text-foreground">
                          {item.name?.trim() || "Anonim"}
                        </TableCell>
                        <TableCell className="max-w-28 truncate text-muted-foreground">
                          {item.class?.trim() || "—"}
                        </TableCell>
                        <TableCell>
                          <RatingBadge value={item.website_appearance_rating} />
                        </TableCell>
                        <TableCell>
                          <RatingBadge value={item.website_performance_rating} />
                        </TableCell>
                        <TableCell className="max-w-52 truncate text-muted-foreground">
                          {item.comment?.trim() ? item.comment : "—"}
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant="outline"
                            className="font-mono text-[11px] font-normal"
                          >
                            {item.source}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-xs tabular-nums text-muted-foreground">
                          {formatJakartaDateTime(item.created_at)}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => setSelectedRating(item)}
                          >
                            <Eye className="size-3.5" />
                            <span>Detail</span>
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              <div className="space-y-3 md:hidden">
                {items.map((item) => (
                  <div
                    key={item.id}
                    className="space-y-2.5 rounded-lg border border-border bg-background p-3.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-foreground">
                          {item.name?.trim() || "Anonim"}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {item.class?.trim() || "—"}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <RatingBadge
                          label="Tampilan"
                          value={item.website_appearance_rating}
                        />
                        <RatingBadge
                          label="Performa"
                          value={item.website_performance_rating}
                        />
                      </div>
                    </div>

                    <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                      {item.comment?.trim()
                        ? item.comment
                        : "Tidak ada komentar."}
                    </p>

                    <div className="flex items-center justify-between gap-2 border-t border-border pt-2.5">
                      <div className="flex min-w-0 items-center gap-2">
                        <Badge
                          variant="outline"
                          className="shrink-0 font-mono text-[10px]"
                        >
                          {item.source}
                        </Badge>
                        <span className="truncate text-[11px] text-muted-foreground">
                          {formatJakartaDateTime(item.created_at)}
                        </span>
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="xs"
                        onClick={() => setSelectedRating(item)}
                      >
                        <Eye className="size-3" />
                        <span>Detail</span>
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </CardContent>

        {totalCount > 0 ? (
          <CardFooter className="flex flex-col items-center justify-between gap-3 py-3 sm:flex-row">
            <p className="text-xs text-muted-foreground tabular-nums">
              Menampilkan {startItem}–{endItem} dari {totalCount} rating
              (Halaman {currentPage} dari {totalPages})
            </p>

            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isPending || currentPage <= 1}
                onClick={() =>
                  navigateWithFilters({ page: currentPage - 1 })
                }
              >
                <ChevronLeft className="size-3.5" />
                <span>Sebelumnya</span>
              </Button>

              <div className="hidden items-center gap-1 sm:flex">
                {visiblePages.map((pageNumber) => (
                  <Button
                    key={pageNumber}
                    type="button"
                    variant={
                      pageNumber === currentPage ? "default" : "outline"
                    }
                    size="icon-sm"
                    disabled={isPending}
                    onClick={() => navigateWithFilters({ page: pageNumber })}
                    aria-label={`Halaman ${pageNumber}`}
                    aria-current={
                      pageNumber === currentPage ? "page" : undefined
                    }
                    className="tabular-nums"
                  >
                    {pageNumber}
                  </Button>
                ))}
              </div>

              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isPending || currentPage >= totalPages}
                onClick={() =>
                  navigateWithFilters({ page: currentPage + 1 })
                }
              >
                <span>Berikutnya</span>
                <ChevronRight className="size-3.5" />
              </Button>
            </div>
          </CardFooter>
        ) : null}
      </Card>

      <RatingDetailDialog
        rating={selectedRating}
        open={Boolean(selectedRating)}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedRating(null);
          }
        }}
      />
    </>
  );
}
