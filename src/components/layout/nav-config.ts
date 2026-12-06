import type { LucideIcon } from "lucide-react";
import {
  Code2,
  LayoutDashboard,
  Settings,
  SlidersHorizontal,
  Star,
} from "lucide-react";

export interface NavItem {
  title: string;
  href: string;
  icon: LucideIcon;
  description: string;
  exact?: boolean;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

export const SIDEBAR_NAV_GROUPS: NavGroup[] = [
  {
    label: "OVERVIEW",
    items: [
      {
        title: "Dashboard",
        href: "/dashboard",
        icon: LayoutDashboard,
        description: "Ringkasan metrik dan status platform RateHub",
        exact: true,
      },
    ],
  },
  {
    label: "RATING",
    items: [
      {
        title: "Data Rating",
        href: "/dashboard/ratings",
        icon: Star,
        description: "Daftar dan riwayat rating dari website terintegrasi",
      },
      {
        title: "Konfigurasi Rating",
        href: "/dashboard/configuration",
        icon: SlidersHorizontal,
        description: "Pengaturan struktur dan form penilaian rating",
      },
    ],
  },
  {
    label: "SYSTEM",
    items: [
      {
        title: "Integrasi & Widget",
        href: "/dashboard/integration",
        icon: Code2,
        description: "Panduan pemasangan widget dan dokumentasi API klien",
      },
      {
        title: "Pengaturan",
        href: "/dashboard/settings",
        icon: Settings,
        description: "Preferensi tampilan, koneksi Supabase, dan sistem",
      },
    ],
  },
];

export function isNavItemActive(pathname: string, item: NavItem): boolean {
  if (item.exact) {
    return pathname === item.href;
  }

  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

export function getActiveRouteMeta(pathname: string): {
  groupLabel: string;
  title: string;
  description: string;
} {
  for (const group of SIDEBAR_NAV_GROUPS) {
    for (const item of group.items) {
      if (isNavItemActive(pathname, item)) {
        return {
          groupLabel: group.label,
          title: item.title,
          description: item.description,
        };
      }
    }
  }

  return {
    groupLabel: "OVERVIEW",
    title: "Dashboard",
    description: "Ringkasan platform RateHub",
  };
}
