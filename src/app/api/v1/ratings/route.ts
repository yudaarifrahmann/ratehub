import {
  isAllowedSource,
  verifyServerToServerRequest,
} from "@/lib/api/hmac-auth";
import { checkRateLimit, extractClientIp } from "@/lib/api/rate-limit";
import { validateRatingSubmissionPayload } from "@/lib/api/rating-validation";
import {
  apiError,
  apiOptionsResponse,
  apiSuccess,
} from "@/lib/api/response";
import { buildRatingConfigSnapshot } from "@/lib/rating-config/schema";
import { getActiveRatingConfigForApi } from "@/lib/supabase/rating-configs";
import {
  createServiceClient,
  isServiceSupabaseConfigured,
} from "@/lib/supabase/service";

const ALLOWED_METHODS = "POST, OPTIONS";
const MAX_BODY_BYTES = 16 * 1024; // 16 KB

export async function OPTIONS(request: Request) {
  return apiOptionsResponse(request, ALLOWED_METHODS);
}

export async function POST(request: Request) {
  const clientIp = extractClientIp(request);
  const rateLimit = checkRateLimit(`ratings:${clientIp}`, {
    limit: 60,
    windowMs: 60_000,
  });

  if (!rateLimit.allowed) {
    return apiError(
      request,
      "Terlalu banyak permintaan pengiriman rating. Silakan coba lagi nanti.",
      "RATE_LIMIT_EXCEEDED",
      429,
      {
        allowedMethods: ALLOWED_METHODS,
        extraHeaders: {
          "Retry-After": String(rateLimit.retryAfterSeconds),
        },
      }
    );
  }

  const contentType = request.headers.get("content-type")?.toLowerCase() ?? "";
  if (!contentType.includes("application/json")) {
    return apiError(
      request,
      "Content-Type harus application/json.",
      "INVALID_CONTENT_TYPE",
      400,
      { allowedMethods: ALLOWED_METHODS }
    );
  }

  const contentLengthHeader = request.headers.get("content-length");
  if (contentLengthHeader) {
    const declaredLength = Number.parseInt(contentLengthHeader, 10);
    if (Number.isFinite(declaredLength) && declaredLength > MAX_BODY_BYTES) {
      return apiError(
        request,
        "Ukuran payload melebihi batas yang diizinkan.",
        "PAYLOAD_TOO_LARGE",
        400,
        { allowedMethods: ALLOWED_METHODS }
      );
    }
  }

  let rawBody = "";
  try {
    rawBody = await request.text();
  } catch {
    return apiError(
      request,
      "Gagal membaca body permintaan.",
      "INVALID_BODY",
      400,
      { allowedMethods: ALLOWED_METHODS }
    );
  }

  if (!rawBody || Buffer.byteLength(rawBody, "utf8") > MAX_BODY_BYTES) {
    return apiError(
      request,
      !rawBody
        ? "Payload JSON tidak boleh kosong."
        : "Ukuran payload melebihi batas yang diizinkan.",
      !rawBody ? "INVALID_JSON" : "PAYLOAD_TOO_LARGE",
      400,
      { allowedMethods: ALLOWED_METHODS }
    );
  }

  let parsedPayload: unknown;
  try {
    parsedPayload = JSON.parse(rawBody);
  } catch {
    return apiError(
      request,
      "Format JSON pada payload tidak valid.",
      "INVALID_JSON",
      400,
      { allowedMethods: ALLOWED_METHODS }
    );
  }

  if (
    !parsedPayload ||
    typeof parsedPayload !== "object" ||
    Array.isArray(parsedPayload)
  ) {
    return apiError(
      request,
      "Payload harus berupa objek JSON.",
      "INVALID_JSON",
      400,
      { allowedMethods: ALLOWED_METHODS }
    );
  }

  const payloadObject = parsedPayload as Record<string, unknown>;
  if (!isAllowedSource(payloadObject.source)) {
    return apiError(
      request,
      "Sumber integrasi tidak diizinkan atau tidak dikenali.",
      "INVALID_SOURCE",
      403,
      { allowedMethods: ALLOWED_METHODS }
    );
  }

  if (!isServiceSupabaseConfigured()) {
    return apiError(
      request,
      "Layanan penyimpanan rating belum siap.",
      "SERVER_MISCONFIGURED",
      500,
      { allowedMethods: ALLOWED_METHODS }
    );
  }

  const authVerification = await verifyServerToServerRequest({
    source: payloadObject.source,
    rawBody,
    headers: request.headers,
  });

  if (!authVerification.ok) {
    return apiError(
      request,
      authVerification.message,
      authVerification.code,
      authVerification.status,
      { allowedMethods: ALLOWED_METHODS }
    );
  }

  const configResult = await getActiveRatingConfigForApi();
  if (!configResult.ok) {
    return apiError(
      request,
      "Gagal membaca konfigurasi rating aktif.",
      "SERVER_ERROR",
      500,
      { allowedMethods: ALLOWED_METHODS }
    );
  }

  const config = configResult.data.config;
  if (!config) {
    return apiError(
      request,
      "Konfigurasi rating belum tersedia.",
      "CONFIG_NOT_FOUND",
      404,
      { allowedMethods: ALLOWED_METHODS }
    );
  }

  if (!config.is_active) {
    return apiError(
      request,
      "Konfigurasi rating tidak aktif",
      "RATING_DISABLED",
      403,
      { allowedMethods: ALLOWED_METHODS }
    );
  }

  if (!config.popup_enabled) {
    return apiError(
      request,
      "Penerimaan rating sedang dinonaktifkan.",
      "POPUP_DISABLED",
      403,
      { allowedMethods: ALLOWED_METHODS }
    );
  }

  const validation = validateRatingSubmissionPayload(payloadObject, config);
  if (!validation.ok) {
    return apiError(
      request,
      validation.message,
      validation.code,
      validation.status,
      {
        fields: validation.fields,
        allowedMethods: ALLOWED_METHODS,
      }
    );
  }

  const appliedAt = new Date().toISOString();
  const configSnapshot = buildRatingConfigSnapshot(config, appliedAt);

  try {
    const supabase = createServiceClient();
    const { data: inserted, error: insertError } = await supabase
      .from("ratings")
      .insert({
        name: validation.data.name,
        class: validation.data.class,
        rating: validation.data.rating,
        website_appearance_rating: validation.data.website_appearance_rating,
        website_performance_rating: validation.data.website_performance_rating,
        comment: validation.data.comment,
        source: validation.data.source,
        config_snapshot: configSnapshot,
      })
      .select("id")
      .single();

    if (insertError || !inserted?.id) {
      throw insertError;
    }

    return apiSuccess(
      request,
      {
        id: inserted.id,
      },
      "Rating berhasil dikirim",
      201,
      ALLOWED_METHODS
    );
  } catch {
    return apiError(
      request,
      "Terjadi kesalahan saat menyimpan rating.",
      "SERVER_ERROR",
      500,
      { allowedMethods: ALLOWED_METHODS }
    );
  }
}
