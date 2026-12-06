import type {
  AppearanceRadius,
  AppearanceTheme,
  PopupDelay,
  PopupFrequency,
  PopupPosition,
  RatingConfigAppearance,
  RatingConfigFormValues,
  RatingConfigRecord,
  RatingConfigSnapshot,
  RatingScale,
  RatingType,
} from "@/lib/supabase/types";

export const RATING_TYPE_OPTIONS: Array<{
  value: RatingType;
  label: string;
  description: string;
}> = [
  {
    value: "stars",
    label: "Bintang (1–5)",
    description: "Penilaian visual dengan ikon bintang skala 1 sampai 5.",
  },
  {
    value: "numeric",
    label: "Skala Angka",
    description: "Pemilihan nilai angka langsung dengan skala 1–5 atau 1–10.",
  },
];

export const RATING_SCALE_OPTIONS: Array<{
  value: RatingScale;
  label: string;
}> = [
  { value: 5, label: "Skala 1–5" },
  { value: 10, label: "Skala 1–10" },
];

export const POPUP_POSITION_OPTIONS: Array<{
  value: PopupPosition;
  label: string;
}> = [
  { value: "center", label: "Tengah Layar" },
  { value: "bottom-right", label: "Kanan Bawah" },
  { value: "bottom-left", label: "Kiri Bawah" },
];

export const POPUP_DELAY_OPTIONS: Array<{
  value: PopupDelay;
  label: string;
}> = [
  { value: 0, label: "0 detik (Langsung muncul)" },
  { value: 3, label: "3 detik" },
  { value: 5, label: "5 detik" },
  { value: 10, label: "10 detik" },
];

export const POPUP_FREQUENCY_OPTIONS: Array<{
  value: PopupFrequency;
  label: string;
  hint: string;
}> = [
  {
    value: "every_visit",
    label: "Setiap kunjungan",
    hint: "Tampil setiap kali halaman target dibuka.",
  },
  {
    value: "once_per_session",
    label: "Sekali per sesi",
    hint: "Tampil sekali selama sesi kunjungan berlangsung.",
  },
  {
    value: "once_per_user",
    label: "Sekali per pengguna",
    hint: "Menggunakan identitas pengguna dari aplikasi sumber.",
  },
];

export const APPEARANCE_THEME_OPTIONS: Array<{
  value: AppearanceTheme;
  label: string;
}> = [
  { value: "system", label: "Mengikuti Sistem" },
  { value: "light", label: "Terang" },
  { value: "dark", label: "Gelap" },
];

export const APPEARANCE_RADIUS_OPTIONS: Array<{
  value: AppearanceRadius;
  label: string;
}> = [
  { value: "normal", label: "Normal" },
  { value: "rounded", label: "Membulat" },
];

export const ACCENT_COLOR_PRESETS: Array<{
  value: string;
  label: string;
}> = [
  { value: "#18181b", label: "Netral" },
  { value: "#1e293b", label: "Slate" },
  { value: "#1d4ed8", label: "Biru" },
  { value: "#0f766e", label: "Teal" },
  { value: "#b45309", label: "Amber" },
];

export const DEFAULT_RATING_CONFIG_VALUES: RatingConfigFormValues = {
  name: "WebPKL SMKN 1 Kawali",
  is_active: true,
  rating_type: "stars",
  rating_scale: 5,
  question_title: "Bagaimana pengalaman kamu menggunakan WebPKL?",
  question_description:
    "Masukan kamu membantu kami meningkatkan layanan WebPKL SMKN 1 Kawali.",
  collect_name: true,
  collect_class: true,
  enable_comment: true,
  require_comment: false,
  require_rating: true,
  popup_enabled: true,
  popup_title: "Bagikan Penilaian Anda",
  popup_description:
    "Luangkan beberapa detik untuk menilai pengalaman menggunakan WebPKL.",
  popup_position: "bottom-right",
  popup_delay: 3,
  popup_frequency: "once_per_user",
  submit_label: "Kirim Rating",
  success_message: "Terima kasih! Penilaian Anda berhasil dikirim.",
  appearance: {
    theme: "system",
    accentColor: "#18181b",
    borderRadius: "rounded",
  },
};

export type RatingConfigFieldErrors = Partial<
  Record<
    | "name"
    | "rating_type"
    | "rating_scale"
    | "question_title"
    | "question_description"
    | "popup_title"
    | "popup_description"
    | "popup_position"
    | "popup_delay"
    | "popup_frequency"
    | "submit_label"
    | "success_message"
    | "appearance.accentColor",
    string
  >
>;

const HEX_COLOR_PATTERN = /^#[0-9a-fA-F]{6}$/;

function normalizeOptionalText(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function normalizeAppearance(raw: unknown): RatingConfigAppearance {
  const fallback = DEFAULT_RATING_CONFIG_VALUES.appearance;
  if (!raw || typeof raw !== "object") {
    return { ...fallback };
  }

  const candidate = raw as Record<string, unknown>;
  const theme: AppearanceTheme =
    candidate.theme === "light" ||
    candidate.theme === "dark" ||
    candidate.theme === "system"
      ? candidate.theme
      : fallback.theme;

  const accentColor =
    typeof candidate.accentColor === "string" &&
    HEX_COLOR_PATTERN.test(candidate.accentColor.trim())
      ? candidate.accentColor.trim().toLowerCase()
      : fallback.accentColor;

  const borderRadius: AppearanceRadius =
    candidate.borderRadius === "normal" || candidate.borderRadius === "rounded"
      ? candidate.borderRadius
      : fallback.borderRadius;

  return {
    theme,
    accentColor,
    borderRadius,
  };
}

export function validateRatingConfigInput(
  raw: RatingConfigFormValues
):
  | { ok: true; data: RatingConfigFormValues }
  | { ok: false; message: string; fieldErrors: RatingConfigFieldErrors } {
  const fieldErrors: RatingConfigFieldErrors = {};

  const name = raw.name?.trim() ?? "";
  if (name.length < 2 || name.length > 100) {
    fieldErrors.name = "Nama internal konfigurasi wajib diisi (2–100 karakter).";
  }

  const ratingType: RatingType =
    raw.rating_type === "numeric" ? "numeric" : "stars";
  if (raw.rating_type !== "stars" && raw.rating_type !== "numeric") {
    fieldErrors.rating_type = "Jenis penilaian tidak valid.";
  }

  let ratingScale: RatingScale =
    raw.rating_scale === 10 ? 10 : 5;
  if (ratingType === "stars") {
    ratingScale = 5;
  } else if (raw.rating_scale !== 5 && raw.rating_scale !== 10) {
    fieldErrors.rating_scale = "Skala angka hanya mendukung 1–5 atau 1–10.";
  }

  const questionTitle = raw.question_title?.trim() ?? "";
  if (questionTitle.length < 3 || questionTitle.length > 200) {
    fieldErrors.question_title =
      "Judul pertanyaan wajib diisi (3–200 karakter).";
  }

  const questionDescription = normalizeOptionalText(raw.question_description);
  if (questionDescription && questionDescription.length > 400) {
    fieldErrors.question_description =
      "Deskripsi pertanyaan maksimal 400 karakter.";
  }

  const popupTitle = raw.popup_title?.trim() ?? "";
  if (popupTitle.length < 2 || popupTitle.length > 120) {
    fieldErrors.popup_title = "Judul popup wajib diisi (2–120 karakter).";
  }

  const popupDescription = normalizeOptionalText(raw.popup_description);
  if (popupDescription && popupDescription.length > 300) {
    fieldErrors.popup_description = "Deskripsi popup maksimal 300 karakter.";
  }

  if (
    raw.popup_position !== "center" &&
    raw.popup_position !== "bottom-right" &&
    raw.popup_position !== "bottom-left"
  ) {
    fieldErrors.popup_position = "Posisi popup tidak valid.";
  }

  const validDelays: readonly PopupDelay[] = [0, 3, 5, 10];
  if (!validDelays.includes(raw.popup_delay)) {
    fieldErrors.popup_delay = "Waktu tunda popup harus 0, 3, 5, atau 10 detik.";
  }

  if (
    raw.popup_frequency !== "every_visit" &&
    raw.popup_frequency !== "once_per_session" &&
    raw.popup_frequency !== "once_per_user"
  ) {
    fieldErrors.popup_frequency = "Frekuensi tampilan popup tidak valid.";
  }

  const submitLabel = raw.submit_label?.trim() ?? "";
  if (submitLabel.length < 2 || submitLabel.length > 50) {
    fieldErrors.submit_label = "Teks tombol kirim wajib diisi (2–50 karakter).";
  }

  const successMessage = raw.success_message?.trim() ?? "";
  if (successMessage.length < 3 || successMessage.length > 240) {
    fieldErrors.success_message =
      "Pesan sukses wajib diisi (3–240 karakter).";
  }

  const rawAccent = raw.appearance?.accentColor?.trim() ?? "";
  if (!HEX_COLOR_PATTERN.test(rawAccent)) {
    fieldErrors["appearance.accentColor"] =
      "Warna aksen harus menggunakan format hex yang valid (mis. #18181b).";
  }

  if (Object.keys(fieldErrors).length > 0) {
    return {
      ok: false,
      message: "Beberapa field konfigurasi belum valid. Periksa kembali isian Anda.",
      fieldErrors,
    };
  }

  const enableComment = Boolean(raw.enable_comment);
  const requireComment = enableComment ? Boolean(raw.require_comment) : false;

  return {
    ok: true,
    data: {
      name,
      is_active: Boolean(raw.is_active),
      rating_type: ratingType,
      rating_scale: ratingScale,
      question_title: questionTitle,
      question_description: questionDescription,
      collect_name: Boolean(raw.collect_name),
      collect_class: Boolean(raw.collect_class),
      enable_comment: enableComment,
      require_comment: requireComment,
      require_rating: true,
      popup_enabled: Boolean(raw.popup_enabled),
      popup_title: popupTitle,
      popup_description: popupDescription,
      popup_position: raw.popup_position,
      popup_delay: raw.popup_delay,
      popup_frequency: raw.popup_frequency,
      submit_label: submitLabel,
      success_message: successMessage,
      appearance: normalizeAppearance(raw.appearance),
    },
  };
}

export function extractFormValues(
  record: RatingConfigRecord | null
): RatingConfigFormValues {
  if (!record) {
    return {
      ...DEFAULT_RATING_CONFIG_VALUES,
      appearance: { ...DEFAULT_RATING_CONFIG_VALUES.appearance },
    };
  }

  return {
    name: record.name,
    is_active: record.is_active,
    rating_type: record.rating_type,
    rating_scale: record.rating_scale,
    question_title: record.question_title,
    question_description: record.question_description,
    collect_name: record.collect_name,
    collect_class: record.collect_class,
    enable_comment: record.enable_comment,
    require_comment: record.require_comment,
    require_rating: record.require_rating,
    popup_enabled: record.popup_enabled,
    popup_title: record.popup_title,
    popup_description: record.popup_description,
    popup_position: record.popup_position,
    popup_delay: record.popup_delay,
    popup_frequency: record.popup_frequency,
    submit_label: record.submit_label,
    success_message: record.success_message,
    appearance: normalizeAppearance(record.appearance),
  };
}

export function areRatingConfigsEqual(
  a: RatingConfigFormValues,
  b: RatingConfigFormValues
): boolean {
  return (
    a.name.trim() === b.name.trim() &&
    a.is_active === b.is_active &&
    a.rating_type === b.rating_type &&
    a.rating_scale === b.rating_scale &&
    a.question_title.trim() === b.question_title.trim() &&
    (a.question_description?.trim() ?? "") ===
      (b.question_description?.trim() ?? "") &&
    a.collect_name === b.collect_name &&
    a.collect_class === b.collect_class &&
    a.enable_comment === b.enable_comment &&
    a.require_comment === b.require_comment &&
    a.require_rating === b.require_rating &&
    a.popup_enabled === b.popup_enabled &&
    a.popup_title.trim() === b.popup_title.trim() &&
    (a.popup_description?.trim() ?? "") ===
      (b.popup_description?.trim() ?? "") &&
    a.popup_position === b.popup_position &&
    a.popup_delay === b.popup_delay &&
    a.popup_frequency === b.popup_frequency &&
    a.submit_label.trim() === b.submit_label.trim() &&
    a.success_message.trim() === b.success_message.trim() &&
    a.appearance.theme === b.appearance.theme &&
    a.appearance.accentColor.toLowerCase() ===
      b.appearance.accentColor.toLowerCase() &&
    a.appearance.borderRadius === b.appearance.borderRadius
  );
}

/**
 * Menghasilkan struktur snapshot konfigurasi untuk disimpan pada kolom
 * public.ratings.config_snapshot saat pengiriman rating diimplementasikan pada Tahap 5.
 */
export function buildRatingConfigSnapshot(
  config: RatingConfigRecord,
  appliedAt: string = new Date().toISOString()
): RatingConfigSnapshot {
  return {
    snapshot_version: 1,
    config_id: config.id,
    name: config.name,
    rating_type: config.rating_type,
    rating_scale: config.rating_scale,
    question_title: config.question_title,
    question_description: config.question_description,
    collect_name: config.collect_name,
    collect_class: config.collect_class,
    enable_comment: config.enable_comment,
    require_comment: config.require_comment,
    require_rating: config.require_rating,
    config_updated_at: config.updated_at,
    applied_at: appliedAt,
  };
}
