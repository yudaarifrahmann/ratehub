"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Globe } from "lucide-react";
import { cn } from "cn";
import { getAdminInitials } from "@/components/auth/admin-display";
import { LogoutButton } from "@/components/auth/logout-button";
import { BrandLogo } from "@/components/layout/brand-logo";
import {
  SIDEBAR_NAV_GROUPS,
  isNavItemActive,
} from "@/components/layout/nav-config";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import type { AdminProfile } from "@/lib/supabase/types";

interface AppSidebarContentProps {
  admin?: AdminProfile;
  onNavigate?: () => void;
  className?: string;
}

export function AppSidebarContent({
  admin,
  onNavigate,
  className,
}: AppSidebarContentProps) {
  const pathname = usePathname();
  const displayName = admin?.fullName?.trim() || "Administrator";
  const displayEmail = admin?.email || "";
  const initials = getAdminInitials(admin);

  return (
    <div
      className={cn(
        "flex h-full flex-col bg-sidebar text-sidebar-foreground",
        className
      )}
    >
      <div className="flex h-14 shrink-0 items-center border-b border-sidebar-border px-4">
        <BrandLogo href="/dashboard" subtitle="Admin Console" />
      </div>

      <nav
        aria-label="Navigasi utama"
        className="flex-1 space-y-5 overflow-y-auto px-3 py-4"
      >
        {SIDEBAR_NAV_GROUPS.map((group) => (
          <div key={group.label} className="space-y-1">
            <p className="px-2.5 pb-1 text-[11px] font-medium tracking-wider text-muted-foreground/80">
              {group.label}
            </p>
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = isNavItemActive(pathname, item);

                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={onNavigate}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "group flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm transition-colors outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring",
                        active
                          ? "bg-background font-medium text-foreground ring-1 ring-border dark:bg-sidebar-accent dark:ring-white/10"
                          : "font-normal text-muted-foreground hover:bg-sidebar-accent/70 hover:text-foreground"
                      )}
                    >
                      <Icon
                        className={cn(
                          "size-4 shrink-0 transition-colors",
                          active
                            ? "text-foreground"
                            : "text-muted-foreground group-hover:text-foreground"
                        )}
                      />
                      <span className="truncate">{item.title}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="mt-auto shrink-0 space-y-3 p-3">
        <div className="rounded-lg border border-sidebar-border bg-background/80 px-3 py-2.5 dark:bg-card/50">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium tracking-wide text-muted-foreground">
              TARGET INTEGRASI
            </span>
            <span className="size-1.5 rounded-full bg-muted-foreground/50" />
          </div>
          <div className="mt-1 flex items-center gap-1.5 text-xs font-medium text-foreground">
            <Globe className="size-3.5 shrink-0 text-muted-foreground" />
            <span className="truncate">WebPKL SMKN 1 Kawali</span>
          </div>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            Siap untuk integrasi tahap berikutnya
          </p>
        </div>

        <Separator className="bg-sidebar-border" />

        {admin ? (
          <div className="flex items-center gap-2.5 rounded-lg px-2 py-1">
            <Avatar size="sm">
              <AvatarFallback className="text-[11px] font-medium">
                {initials}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1 leading-tight">
              <p className="truncate text-xs font-medium text-foreground">
                {displayName}
              </p>
              {displayEmail ? (
                <p className="truncate text-[11px] text-muted-foreground">
                  {displayEmail}
                </p>
              ) : null}
            </div>
          </div>
        ) : null}

        <LogoutButton onBeforeLogout={onNavigate} />
      </div>
    </div>
  );
}

export function AppSidebar({ admin }: { admin?: AdminProfile }) {
  return (
    <aside className="hidden w-64 shrink-0 border-r border-sidebar-border bg-sidebar lg:block">
      <div className="sticky top-0 h-screen">
        <AppSidebarContent admin={admin} />
      </div>
    </aside>
  );
}
