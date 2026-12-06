import { Star } from "lucide-react";
import { cn } from "cn";
import { Badge } from "@/components/ui/badge";
import { formatRatingScore } from "@/lib/format/date";

interface RatingBadgeProps {
  value: number;
  className?: string;
}

export function RatingBadge({ value, className }: RatingBadgeProps) {
  return (
    <Badge
      variant="secondary"
      className={cn("gap-1 font-medium tabular-nums", className)}
    >
      <Star className="size-3 fill-current" />
      <span>{formatRatingScore(value)}</span>
    </Badge>
  );
}
