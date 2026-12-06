"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Star } from "lucide-react";
import { RatingBadge } from "@/components/ratings/rating-badge";
import { RatingDetailDialog } from "@/components/ratings/rating-detail-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatJakartaDateTime } from "@/lib/format/date";
import type { RatingRecord } from "@/lib/supabase/types";

interface RecentRatingsListProps {
  ratings: RatingRecord[];
}

export function RecentRatingsList({ ratings }: RecentRatingsListProps) {
  const [selectedRating, setSelectedRating] = useState<RatingRecord | null>(
    null
  );

  return (
    <>
      <Card className="h-full">
        <CardHeader className="flex flex-row items-start justify-between gap-2 pb-2">
          <div className="space-y-1">
            <CardTitle className="text-base font-medium">
              Rating Terbaru
            </CardTitle>
            <CardDescription className="text-xs">
              Lima rating terakhir yang tercatat di database.
            </CardDescription>
          </div>
          <Button variant="ghost" size="sm" asChild className="shrink-0">
            <Link href="/dashboard/ratings">
              <span>Semua</span>
              <ArrowRight className="size-3.5" />
            </Link>
          </Button>
        </CardHeader>

        <CardContent>
          {ratings.length === 0 ? (
            <EmptyState
              icon={Star}
              title="Belum ada rating masuk"
              description="Data rating terbaru akan tampil di sini setelah rating tersimpan di tabel ratings."
              className="py-8"
            />
          ) : (
            <div className="space-y-2.5">
              {ratings.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedRating(item)}
                  className="flex w-full flex-col gap-1.5 rounded-lg border border-border bg-background p-3 text-left transition-colors hover:bg-muted/40 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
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

                  {item.comment?.trim() ? (
                    <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                      {item.comment}
                    </p>
                  ) : null}

                  <div className="flex items-center justify-between gap-2 pt-0.5 text-[11px] text-muted-foreground">
                    <Badge variant="outline" className="font-mono text-[10px]">
                      {item.source}
                    </Badge>
                    <span>{formatJakartaDateTime(item.created_at)}</span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </CardContent>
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
