"use client";

import { usePathname } from "next/navigation";
import { ChevronRight, Menu } from "lucide-react";
import { getAdminInitials } from "@/components/auth/admin-display";
import { getActiveRouteMeta } from "@/components/layout/nav-config";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { AdminProfile } from "@/lib/supabase/types";

interface DashboardHeaderProps {
  admin?: AdminProfile;
  onOpenMobileMenu: () => void;
}

export function DashboardHeader({
  admin,
  onOpenMobileMenu,
}: DashboardHeaderProps) {
  const pathname = usePathname();
  const routeMeta = getActiveRouteMeta(pathname);
  const displayName = admin?.fullName?.trim() || admin?.email || "Admin";
  const initials = getAdminInitials(admin);

  return (
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-4 border-b border-border bg-background/95 px-4 backdrop-blur-sm sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <Button
          type="button"
          variant="outline"
          size="icon-sm"
          onClick={onOpenMobileMenu}
          aria-label="Buka menu navigasi"
          className="lg:hidden"
        >
          <Menu className="size-4" />
        </Button>

        <div className="flex min-w-0 items-center gap-1.5 text-sm">
          <span className="hidden text-xs font-medium tracking-wider text-muted-foreground sm:inline">
            {routeMeta.groupLabel}
          </span>
          <ChevronRight className="hidden size-3.5 text-muted-foreground/60 sm:inline" />
          <span className="truncate font-medium text-foreground">
            {routeMeta.title}
          </span>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <Badge
          variant="outline"
          className="hidden text-muted-foreground sm:inline-flex"
        >
          Admin
        </Badge>

        <ThemeToggle />

        <div className="flex items-center gap-2 rounded-lg border border-border bg-card px-2 py-1">
          <Avatar size="sm">
            <AvatarFallback className="text-[11px] font-medium">
              {initials}
            </AvatarFallback>
          </Avatar>
          <span className="hidden max-w-36 truncate text-xs font-medium text-foreground sm:inline">
            {displayName}
          </span>
        </div>
      </div>
    </header>
  );
}
