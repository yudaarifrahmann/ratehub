import { isAllowedSource, type IntegrationSource } from "@/lib/api/hmac-auth";
import type { RatingConfigRecord } from "@/lib/supabase/types";

export interface ValidatedRatingSubmission {
  source: IntegrationSource;
  name: string | null;
  class: string | null;
  rating: number;
  comment: string | null;
}

function stripControlCharacters(value: string, allowNewline: boolean): string {
  let result = "";
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    if (allowNewline && code === 10) {
      result += "\n";
      continue;
    }
    if (code >= 32 && code !== 127) {
      result += value[i];
    }
  }
  return result;
}

function sanitizeSingleLineText(value: string): string {
  return stripControlCharacters(value, false).replace(/\s+/g, " ").trim();
}

function sanitizeMultilineText(value: string): string {
  return stripControlCharacters(value.replace(/\r\n/g, "\n"), true).trim();
}

export function validateRatingSubmissionPayload(
  rawPayload: Record<string, unknown>,
  config: RatingConfigRecord
):
  | { ok: true; data: ValidatedRatingSubmission }
  | {
      ok: false;
      status: number;
      code: string;
      message: string;
      fields?: Record<string, string>;
    } {
  const fields: Record<string, string> = {};

  if (!isAllowedSource(rawPayload.source)) {
    return {
      ok: false,
      status: 403,
      code: "INVALID_SOURCE",
      message: "Sumber integrasi tidak diizinkan atau tidak dikenali.",
      fields: {
        source: "Sumber integrasi harus bernilai 'webpkl'.",
      },
    };
  }

  const source = rawPayload.source;

  // Validasi nilai rating berdasarkan tipe & skala konfigurasi di database
  const maxScale = config.rating_type === "stars" ? 5 : config.rating_scale;
  const rawRating = rawPayload.rating;

  if (rawRating === undefined || rawRating === null) {
    if (config.require_rating) {
      fields.rating = "Nilai rating wajib diisi.";
    }
  } else if (
    typeof rawRating !== "number" ||
    !Number.isFinite(rawRating) ||
    !Number.isInteger(rawRating)
  ) {
    fields.rating = "Nilai rating harus berupa bilangan bulat yang valid.";
  } else if (rawRating < 1 || rawRating > maxScale) {
    fields.rating = `Nilai rating harus berada dalam rentang 1 sampai ${maxScale}.`;
  }

  // Validasi identitas nama pengguna
  let cleanName: string | null = null;
  if (rawPayload.name !== undefined && rawPayload.name !== null) {
    if (typeof rawPayload.name !== "string") {
      fields.name = "Nama pengguna harus berupa teks.";
    } else {
      const sanitized = sanitizeSingleLineText(rawPayload.name);
      if (sanitized.length > 100) {
        fields.name = "Nama pengguna maksimal 100 karakter.";
      } else if (sanitized.length > 0 && sanitized.length < 2) {
        fields.name = "Nama pengguna minimal 2 karakter.";
      } else if (sanitized.length > 0) {
        cleanName = sanitized;
      }
    }
  }

  if (config.collect_name && !cleanName && !fields.name) {
    fields.name = "Nama pengguna wajib tersedia sesuai konfigurasi aktif.";
  }

  // Validasi identitas kelas pengguna
  let cleanClass: string | null = null;
  if (rawPayload.class !== undefined && rawPayload.class !== null) {
    if (typeof rawPayload.class !== "string") {
      fields.class = "Kelas harus berupa teks.";
    } else {
      const sanitized = sanitizeSingleLineText(rawPayload.class);
      if (sanitized.length > 60) {
        fields.class = "Kelas maksimal 60 karakter.";
      } else if (sanitized.length > 0) {
        cleanClass = sanitized;
      }
    }
  }

  if (config.collect_class && !cleanClass && !fields.class) {
    fields.class = "Kelas pengguna wajib tersedia sesuai konfigurasi aktif.";
  }

  // Validasi komentar sesuai status enable_comment dan require_comment
  let cleanComment: string | null = null;
  if (!config.enable_comment) {
    if (rawPayload.comment !== undefined && rawPayload.comment !== null) {
      if (typeof rawPayload.comment !== "string") {
        fields.comment = "Kolom komentar sedang dinonaktifkan.";
      } else if (sanitizeMultilineText(rawPayload.comment).length > 0) {
        fields.comment = "Kolom komentar sedang dinonaktifkan.";
      }
    }
  } else {
    if (rawPayload.comment !== undefined && rawPayload.comment !== null) {
      if (typeof rawPayload.comment !== "string") {
        fields.comment = "Komentar harus berupa teks.";
      } else {
        const sanitized = sanitizeMultilineText(rawPayload.comment);
        if (sanitized.length > 1000) {
          fields.comment = "Komentar maksimal 1000 karakter.";
        } else if (sanitized.length > 0) {
          cleanComment = sanitized;
        }
      }
    }

    if (config.require_comment && !cleanComment && !fields.comment) {
      fields.comment = "Komentar wajib diisi sesuai konfigurasi aktif.";
    }
  }

  if (Object.keys(fields).length > 0) {
    return {
      ok: false,
      status: 422,
      code: "VALIDATION_ERROR",
      message: "Data rating tidak memenuhi ketentuan validasi.",
      fields,
    };
  }

  return {
    ok: true,
    data: {
      source,
      name: cleanName,
      class: cleanClass,
      rating: rawRating as number,
      comment: cleanComment,
    },
  };
}
