"use client";

import { CalendarClock, Globe, GraduationCap, MessageSquare, User } from "lucide-react";
import { RatingBadge } from "@/components/ratings/rating-badge";
import { Star3D } from "@/components/shared/star-3d";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { formatJakartaDateTime } from "@/lib/format/date";
import type { RatingRecord } from "@/lib/supabase/types";

interface RatingDetailDialogProps {
  rating: RatingRecord | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function StarScoreRow({ label, score }: { label: string; score: number }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-muted/30 px-3 py-2.5">
      <div className="space-y-0.5">
        <p className="text-xs font-medium text-foreground">{label}</p>
        <p className="text-[11px] text-muted-foreground tabular-nums">
          Skor {score} dari 5
        </p>
      </div>
      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((starVal) => (
          <Star3D key={starVal} active={starVal <= score} size={20} />
        ))}
      </div>
    </div>
  );
}

export function RatingDetailDialog({
  rating,
  open,
  onOpenChange,
}: RatingDetailDialogProps) {
  if (!rating) {
    return null;
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <div className="flex flex-wrap items-center justify-between gap-2 pr-6">
            <DialogTitle>Detail Rating</DialogTitle>
            <RatingBadge value={rating.rating} label="Rata-rata" />
          </div>
          <DialogDescription className="text-xs">
            Informasi lengkap rating Tampilan Web dan Performa Web di RateHub.
          </DialogDescription>
        </DialogHeader>

        <Separator />

        <div className="space-y-4">
          <div className="space-y-2">
            <StarScoreRow
              label="Tampilan Web"
              score={rating.website_appearance_rating}
            />
            <StarScoreRow
              label="Performa Web"
              score={rating.website_performance_rating}
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-border bg-muted/30 p-3">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
                <User className="size-3.5" />
                <span>Nama Pengguna</span>
              </div>
              <p className="mt-1 text-sm font-medium text-foreground">
                {rating.name?.trim() || "Tidak disertakan"}
              </p>
            </div>

            <div className="rounded-lg border border-border bg-muted/30 p-3">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
                <GraduationCap className="size-3.5" />
                <span>Kelas</span>
              </div>
              <p className="mt-1 text-sm font-medium text-foreground">
                {rating.class?.trim() || "Tidak disertakan"}
              </p>
            </div>

            <div className="rounded-lg border border-border bg-muted/30 p-3">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
                <Globe className="size-3.5" />
                <span>Sumber Integrasi</span>
              </div>
              <div className="mt-1.5">
                <Badge variant="outline" className="font-mono text-xs">
                  {rating.source}
                </Badge>
              </div>
            </div>

            <div className="rounded-lg border border-border bg-muted/30 p-3">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
                <CalendarClock className="size-3.5" />
                <span>Waktu Pengiriman</span>
              </div>
              <p className="mt-1 text-xs font-medium text-foreground">
                {formatJakartaDateTime(rating.created_at)}
              </p>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <MessageSquare className="size-3.5" />
              <span>Komentar</span>
            </div>
            <div className="rounded-lg border border-border bg-background p-3 text-sm leading-relaxed text-foreground">
              {rating.comment?.trim() ? (
                <p className="whitespace-pre-wrap">{rating.comment}</p>
              ) : (
                <p className="text-xs text-muted-foreground">
                  Tidak ada komentar yang disertakan.
                </p>
              )}
            </div>
          </div>

          {rating.config_snapshot ? (
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-muted-foreground">
                Snapshot Konfigurasi
              </p>
              <pre className="max-h-40 overflow-auto rounded-lg border border-border bg-muted/40 p-3 font-mono text-[11px] text-foreground">
                {JSON.stringify(rating.config_snapshot, null, 2)}
              </pre>
            </div>
          ) : null}
        </div>

        <DialogFooter showCloseButton />
      </DialogContent>
    </Dialog>
  );
}
