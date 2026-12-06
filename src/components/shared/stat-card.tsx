import type { LucideIcon } from "lucide-react";
import { cn } from "cn";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

interface StatCardProps {
  label: string;
  value: string;
  helperText?: string;
  icon: LucideIcon;
  badgeText?: string;
  className?: string;
}

export function StatCard({
  label,
  value,
  helperText,
  icon: Icon,
  badgeText,
  className,
}: StatCardProps) {
  return (
    <Card className={cn("gap-3 py-4", className)}>
      <CardHeader className="flex flex-row items-center justify-between gap-2 pb-0">
        <span className="text-xs font-medium text-muted-foreground">
          {label}
        </span>
        <div className="flex size-7 shrink-0 items-center justify-center rounded-md border border-border bg-muted/50 text-muted-foreground">
          <Icon className="size-3.5" />
        </div>
      </CardHeader>
      <CardContent className="space-y-1.5">
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-2xl font-semibold tracking-tight tabular-nums text-foreground">
            {value}
          </span>
          {badgeText ? (
            <Badge variant="outline" className="text-[11px] font-normal text-muted-foreground">
              {badgeText}
            </Badge>
          ) : null}
        </div>
        {helperText ? (
          <p className="text-xs text-muted-foreground">{helperText}</p>
        ) : null}
      </CardContent>
    </Card>
  );
}
