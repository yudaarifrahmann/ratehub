"use client";

import * as React from "react";
import { useState } from "react";
import {
  AppSidebar,
  AppSidebarContent,
} from "@/components/layout/app-sidebar";
import { DashboardHeader } from "@/components/layout/dashboard-header";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import type { AdminProfile } from "@/lib/supabase/types";

interface DashboardShellProps {
  admin?: AdminProfile;
  children: React.ReactNode;
}

export function DashboardShell({ admin, children }: DashboardShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="flex min-h-screen w-full bg-background">
      <AppSidebar admin={admin} />

      <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
        <SheetContent
          side="left"
          showCloseButton={true}
          className="w-64 p-0 sm:max-w-64"
        >
          <SheetHeader className="sr-only">
            <SheetTitle>Navigasi RateHub</SheetTitle>
            <SheetDescription>
              Menu navigasi utama untuk dashboard admin RateHub
            </SheetDescription>
          </SheetHeader>
          <AppSidebarContent
            admin={admin}
            onNavigate={() => setMobileMenuOpen(false)}
          />
        </SheetContent>
      </Sheet>

      <div className="flex min-w-0 flex-1 flex-col">
        <DashboardHeader
          admin={admin}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto w-full max-w-6xl space-y-6">{children}</div>
        </main>
      </div>
    </div>
  );
}
