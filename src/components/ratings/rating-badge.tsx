import { cn } from "cn";
import { Star3D } from "@/components/shared/star-3d";
import { Badge } from "@/components/ui/badge";
import { formatRatingScore } from "@/lib/format/date";

interface RatingBadgeProps {
  value: number;
  label?: string;
  className?: string;
}

export function RatingBadge({ value, label, className }: RatingBadgeProps) {
  return (
    <Badge
      variant="outline"
      className={cn(
        "gap-1.5 border-amber-500/30 bg-amber-500/10 font-medium tabular-nums text-foreground",
        className
      )}
    >
      <Star3D active size={14} />
      {label ? (
        <span className="text-[11px] font-normal text-muted-foreground">
          {label}
        </span>
      ) : null}
      <span>{formatRatingScore(value)}</span>
    </Badge>
  );
}
