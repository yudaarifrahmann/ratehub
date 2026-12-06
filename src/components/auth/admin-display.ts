import type { AdminProfile } from "@/lib/supabase/types";

export function getAdminInitials(admin?: Pick<AdminProfile, "fullName" | "email">): string {
  const source = admin?.fullName?.trim() || admin?.email?.trim() || "AD";
  const words = source.split(/[\s@._-]+/).filter(Boolean);

  if (words.length >= 2) {
    return `${words[0][0]}${words[1][0]}`.toUpperCase();
  }

  return source.slice(0, 2).toUpperCase();
}
