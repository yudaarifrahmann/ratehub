"use server";

import { revalidatePath } from "next/cache";
import {
  validateRatingConfigInput,
  type RatingConfigFieldErrors,
} from "@/lib/rating-config/schema";
import { getAdminAuthStatus } from "@/lib/supabase/auth";
import { normalizeRatingConfigRow } from "@/lib/supabase/rating-configs";
import { createClient } from "@/lib/supabase/server";
import type {
  RatingConfigFormValues,
  RatingConfigRecord,
} from "@/lib/supabase/types";

export interface SaveRatingConfigResult {
  ok: boolean;
  message: string;
  fieldErrors?: RatingConfigFieldErrors;
  config?: RatingConfigRecord;
}

const CONFIG_SELECT_COLUMNS =
  "id, name, is_active, rating_type, rating_scale, question_title, question_description, collect_name, collect_class, enable_comment, require_comment, require_rating, popup_enabled, popup_title, popup_description, popup_position, popup_delay, popup_frequency, submit_label, success_message, appearance, created_at, updated_at";

export async function saveRatingConfig(
  payload: RatingConfigFormValues
): Promise<SaveRatingConfigResult> {
  const authStatus = await getAdminAuthStatus();
  if (authStatus.status !== "authorized") {
    return {
      ok: false,
      message:
        "Akses ditolak. Pastikan Anda login dengan akun administrator aktif.",
    };
  }

  const validation = validateRatingConfigInput(payload);
  if (!validation.ok) {
    return {
      ok: false,
      message: validation.message,
      fieldErrors: validation.fieldErrors,
    };
  }

  try {
    const supabase = await createClient();
    const { data: existing, error: fetchError } = await supabase
      .from("rating_configs")
      .select("id")
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle();

    if (fetchError) {
      throw fetchError;
    }

    const dbPayload = {
      name: validation.data.name,
      is_active: validation.data.is_active,
      rating_type: validation.data.rating_type,
      rating_scale: validation.data.rating_scale,
      question_title: validation.data.question_title,
      question_description: validation.data.question_description,
      collect_name: validation.data.collect_name,
      collect_class: validation.data.collect_class,
      enable_comment: validation.data.enable_comment,
      require_comment: validation.data.require_comment,
      require_rating: validation.data.require_rating,
      popup_enabled: validation.data.popup_enabled,
      popup_title: validation.data.popup_title,
      popup_description: validation.data.popup_description,
      popup_position: validation.data.popup_position,
      popup_delay: validation.data.popup_delay,
      popup_frequency: validation.data.popup_frequency,
      submit_label: validation.data.submit_label,
      success_message: validation.data.success_message,
      appearance: validation.data.appearance,
    };

    const mutationResult = existing?.id
      ? await supabase
          .from("rating_configs")
          .update({
            ...dbPayload,
            updated_at: new Date().toISOString(),
          })
          .eq("id", existing.id)
          .select(CONFIG_SELECT_COLUMNS)
          .single()
      : await supabase
          .from("rating_configs")
          .insert({
            singleton_key: true,
            ...dbPayload,
          })
          .select(CONFIG_SELECT_COLUMNS)
          .single();

    if (mutationResult.error || !mutationResult.data) {
      throw mutationResult.error;
    }

    revalidatePath("/dashboard/configuration");

    return {
      ok: true,
      message: "Konfigurasi rating berhasil disimpan.",
      config: normalizeRatingConfigRow(mutationResult.data),
    };
  } catch {
    return {
      ok: false,
      message:
        "Gagal menyimpan konfigurasi ke database. Pastikan tabel rating_configs tersedia dan coba lagi.",
    };
  }
}
