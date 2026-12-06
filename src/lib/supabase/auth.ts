import { cache } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { isSupabaseConfigured } from "./config";
import { createClient } from "./server";
import type { AdminProfile, AdminRole } from "./types";

export type AdminAuthResult =
  | { status: "unconfigured" }
  | { status: "unauthenticated" }
  | { status: "unauthorized" }
  | { status: "authorized"; admin: AdminProfile };

function normalizeRole(role: string | null | undefined): AdminRole {
  return role === "super_admin" ? "super_admin" : "admin";
}

/**
 * Memverifikasi session pengguna dengan Supabase Auth di server,
 * lalu memastikan user terdaftar dan aktif di tabel public.admin_users.
 * Di-memoize per-request menggunakan React cache() agar pemanggilan ganda
 * antara layout dan page dalam satu request hanya mengeksekusi query satu kali.
 */
export const getAdminAuthStatus = cache(async (): Promise<AdminAuthResult> => {
  if (!isSupabaseConfigured()) {
    await connection();
    return { status: "unconfigured" };
  }

  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      return { status: "unauthenticated" };
    }

    const { data: adminRecord, error: adminError } = await supabase
      .from("admin_users")
      .select("id, email, full_name, role, is_active")
      .eq("id", user.id)
      .maybeSingle();

    if (adminError || !adminRecord || !adminRecord.is_active) {
      return { status: "unauthorized" };
    }

    return {
      status: "authorized",
      admin: {
        id: adminRecord.id,
        email: adminRecord.email || user.email || "",
        fullName: adminRecord.full_name,
        role: normalizeRole(adminRecord.role),
      },
    };
  } catch {
    return { status: "unauthenticated" };
  }
});

/**
 * Mengembalikan profil admin jika session dan hak akses valid, atau null.
 */
export async function getActiveAdmin(): Promise<AdminProfile | null> {
  const result = await getAdminAuthStatus();
  return result.status === "authorized" ? result.admin : null;
}

/**
 * Penjaga server untuk route dashboard yang terproteksi.
 * Mengarahkan ke /login apabila session tidak ada, kedaluwarsa,
 * atau akun tidak memiliki akses admin aktif.
 */
export async function requireAdmin(): Promise<AdminProfile> {
  const result = await getAdminAuthStatus();

  if (result.status === "unconfigured") {
    redirect("/login?error=unconfigured");
  }

  if (result.status === "unauthenticated") {
    redirect("/login");
  }

  if (result.status === "unauthorized") {
    redirect("/login?error=unauthorized");
  }

  return result.admin;
}
