"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

export interface LoginFieldErrors {
  email?: string;
  password?: string;
}

export interface LoginActionState {
  status: "idle" | "error" | "success";
  message?: string;
  fieldErrors?: LoginFieldErrors;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateLoginInput(email: string, password: string): LoginFieldErrors {
  const errors: LoginFieldErrors = {};

  if (!email) {
    errors.email = "Email wajib diisi.";
  } else if (!EMAIL_PATTERN.test(email)) {
    errors.email = "Format email tidak valid.";
  }

  if (!password) {
    errors.password = "Kata sandi wajib diisi.";
  }

  return errors;
}

export async function loginAdmin(
  _prevState: LoginActionState,
  formData: FormData
): Promise<LoginActionState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  const fieldErrors = validateLoginInput(email, password);
  if (fieldErrors.email || fieldErrors.password) {
    return {
      status: "error",
      message: "Periksa kembali email dan kata sandi Anda.",
      fieldErrors,
    };
  }

  if (!isSupabaseConfigured()) {
    return {
      status: "error",
      message:
        "Layanan autentikasi belum siap. Hubungi administrator sistem.",
    };
  }

  try {
    const supabase = await createClient();

    const { data, error: signInError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (signInError || !data.user) {
      if (signInError?.status === 429) {
        return {
          status: "error",
          message:
            "Terlalu banyak percobaan masuk. Silakan tunggu beberapa saat sebelum mencoba lagi.",
        };
      }

      return {
        status: "error",
        message: "Email atau kata sandi tidak sesuai.",
      };
    }

    const { data: adminRecord, error: adminError } = await supabase
      .from("admin_users")
      .select("id, is_active")
      .eq("id", data.user.id)
      .maybeSingle();

    if (adminError || !adminRecord || !adminRecord.is_active) {
      await supabase.auth.signOut();
      return {
        status: "error",
        message:
          "Akun ini tidak memiliki akses administrator atau telah dinonaktifkan.",
      };
    }

    revalidatePath("/dashboard", "layout");

    return {
      status: "success",
      message: "Login berhasil. Mengarahkan ke dashboard...",
    };
  } catch {
    return {
      status: "error",
      message:
        "Tidak dapat memproses permintaan masuk saat ini. Silakan coba lagi.",
    };
  }
}

export async function logoutAdmin(): Promise<void> {
  if (isSupabaseConfigured()) {
    try {
      const supabase = await createClient();
      await supabase.auth.signOut();
    } catch {
      // Tetap lanjutkan pembersihan cache dan pengalihan ke halaman login.
    }
  }

  revalidatePath("/", "layout");
  redirect("/login?status=logged_out");
}
