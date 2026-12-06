import Link from "next/link";
import { Star } from "lucide-react";
import { cn } from "cn";

interface BrandLogoProps {
  href?: string;
  subtitle?: string;
  compact?: boolean;
  className?: string;
}

export function BrandLogo({
  href = "/dashboard",
  subtitle = "Rating Platform",
  compact = false,
  className,
}: BrandLogoProps) {
  const content = (
    <div className={cn("flex items-center gap-2.5", className)}>
      <div className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-border bg-primary text-primary-foreground">
        <Star className="size-4 fill-current" />
      </div>
      {!compact && (
        <div className="flex flex-col leading-none">
          <span className="text-sm font-semibold tracking-tight text-foreground">
            RateHub
          </span>
          {subtitle ? (
            <span className="mt-0.5 text-[11px] font-normal text-muted-foreground">
              {subtitle}
            </span>
          ) : null}
        </div>
      )}
    </div>
  );

  if (!href) {
    return content;
  }

  return (
    <Link
      href={href}
      className="inline-flex items-center rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      {content}
    </Link>
  );
}
