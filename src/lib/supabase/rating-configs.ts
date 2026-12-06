import { io } from "next/cache";
import {
  DEFAULT_RATING_CONFIG_VALUES,
  normalizeAppearance,
} from "@/lib/rating-config/schema";
import type { DataResult } from "./ratings";
import { createClient } from "./server";
import { createServiceClient } from "./service";
import type {
  PopupDelay,
  PopupFrequency,
  PopupPosition,
  RatingConfigRecord,
  RatingScale,
  RatingType,
} from "./types";

interface RawRatingConfigRow {
  id: string;
  name: string;
  is_active: boolean;
  rating_type: string;
  rating_scale: number;
  question_title: string;
  question_description: string | null;
  collect_name: boolean;
  collect_class: boolean;
  enable_comment: boolean;
  require_comment: boolean;
  require_rating: boolean;
  popup_enabled: boolean;
  popup_title: string;
  popup_description: string | null;
  popup_position: string;
  popup_delay: number;
  popup_frequency: string;
  submit_label: string;
  success_message: string;
  appearance: unknown;
  created_at: string;
  updated_at: string;
}

export function normalizeRatingConfigRow(
  row: RawRatingConfigRow
): RatingConfigRecord {
  const ratingType: RatingType =
    row.rating_type === "numeric" ? "numeric" : "stars";
  const ratingScale: RatingScale =
    ratingType === "stars" ? 5 : row.rating_scale === 10 ? 10 : 5;
  const popupPosition: PopupPosition =
    row.popup_position === "center" ||
    row.popup_position === "bottom-left" ||
    row.popup_position === "bottom-right"
      ? row.popup_position
      : "bottom-right";
  const popupDelay: PopupDelay =
    row.popup_delay === 0 ||
    row.popup_delay === 3 ||
    row.popup_delay === 5 ||
    row.popup_delay === 10
      ? row.popup_delay
      : 3;
  const popupFrequency: PopupFrequency =
    row.popup_frequency === "every_visit" ||
    row.popup_frequency === "once_per_session" ||
    row.popup_frequency === "once_per_user"
      ? row.popup_frequency
      : "once_per_user";

  return {
    id: row.id,
    name: row.name,
    is_active: Boolean(row.is_active),
    rating_type: ratingType,
    rating_scale: ratingScale,
    question_title: row.question_title,
    question_description: row.question_description,
    collect_name: Boolean(row.collect_name),
    collect_class: Boolean(row.collect_class),
    enable_comment: Boolean(row.enable_comment),
    require_comment: Boolean(row.enable_comment) && Boolean(row.require_comment),
    require_rating: Boolean(row.require_rating),
    popup_enabled: Boolean(row.popup_enabled),
    popup_title: row.popup_title,
    popup_description: row.popup_description,
    popup_position: popupPosition,
    popup_delay: popupDelay,
    popup_frequency: popupFrequency,
    submit_label: row.submit_label,
    success_message: row.success_message,
    appearance: normalizeAppearance(row.appearance),
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

const CONFIG_SELECT_COLUMNS =
  "id, name, is_active, rating_type, rating_scale, question_title, question_description, collect_name, collect_class, enable_comment, require_comment, require_rating, popup_enabled, popup_title, popup_description, popup_position, popup_delay, popup_frequency, submit_label, success_message, appearance, created_at, updated_at";

const DEFAULT_API_CONFIG_ID = "default-webpkl-config";
const DEFAULT_API_CONFIG_TIMESTAMP = "2026-12-06T00:00:00.000Z";

function buildDefaultRatingConfigRecord(): RatingConfigRecord {
  return {
    id: DEFAULT_API_CONFIG_ID,
    ...DEFAULT_RATING_CONFIG_VALUES,
    appearance: { ...DEFAULT_RATING_CONFIG_VALUES.appearance },
    created_at: DEFAULT_API_CONFIG_TIMESTAMP,
    updated_at: DEFAULT_API_CONFIG_TIMESTAMP,
  };
}

/**
 * Mengambil konfigurasi utama rating dari Supabase PostgreSQL.
 * Mengembalikan null apabila belum ada konfigurasi yang pernah disimpan,
 * tanpa menimpa atau menyisipkan nilai default secara otomatis.
 */
export async function getRatingConfig(): Promise<
  DataResult<{ config: RatingConfigRecord | null }>
> {
  await io();

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("rating_configs")
      .select(CONFIG_SELECT_COLUMNS)
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle();

    if (error) {
      throw error;
    }

    if (!data) {
      return { ok: true, data: { config: null } };
    }

    return {
      ok: true,
      data: {
        config: normalizeRatingConfigRow(data as RawRatingConfigRow),
      },
    };
  } catch {
    return {
      ok: false,
      errorMessage:
        "Gagal memuat konfigurasi rating dari database. Pastikan tabel rating_configs sudah tersedia dan dapat diakses.",
    };
  }
}

/**
 * Mengambil konfigurasi rating untuk kebutuhan backend API (menggunakan service_role).
 * Menggunakan konfigurasi default apabila belum ada row tersimpan di rating_configs
 * agar endpoint publik /api/v1/config tidak mengembalikan 404 sebelum admin menyimpan perubahan.
 * Hanya boleh dipanggil di Route Handler server.
 */
export async function getActiveRatingConfigForApi(): Promise<
  DataResult<{ config: RatingConfigRecord | null }>
> {
  try {
    const supabase = createServiceClient();
    const { data, error } = await supabase
      .from("rating_configs")
      .select(CONFIG_SELECT_COLUMNS)
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle();

    if (error) {
      throw error;
    }

    if (!data) {
      return {
        ok: true,
        data: { config: buildDefaultRatingConfigRecord() },
      };
    }

    return {
      ok: true,
      data: {
        config: normalizeRatingConfigRow(data as RawRatingConfigRow),
      },
    };
  } catch {
    return {
      ok: false,
      errorMessage: "Gagal membaca konfigurasi rating.",
    };
  }
}
