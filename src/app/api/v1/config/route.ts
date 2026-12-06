import { isAllowedSource } from "@/lib/api/hmac-auth";
import { checkRateLimit, extractClientIp } from "@/lib/api/rate-limit";
import {
  apiError,
  apiOptionsResponse,
  apiSuccess,
} from "@/lib/api/response";
import { getActiveRatingConfigForApi } from "@/lib/supabase/rating-configs";
import { isServiceSupabaseConfigured } from "@/lib/supabase/service";

const ALLOWED_METHODS = "GET, OPTIONS";

export async function OPTIONS(request: Request) {
  return apiOptionsResponse(request, ALLOWED_METHODS);
}

export async function GET(request: Request) {
  const clientIp = extractClientIp(request);
  const rateLimit = checkRateLimit(`config:${clientIp}`, {
    limit: 60,
    windowMs: 60_000,
  });

  if (!rateLimit.allowed) {
    return apiError(
      request,
      "Terlalu banyak permintaan pembacaan konfigurasi. Coba lagi beberapa saat.",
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

  const url = new URL(request.url);
  const sourceParam = url.searchParams.get("source");
  if (sourceParam !== null && !isAllowedSource(sourceParam)) {
    return apiError(
      request,
      "Sumber integrasi tidak dikenali.",
      "INVALID_SOURCE",
      403,
      { allowedMethods: ALLOWED_METHODS }
    );
  }

  if (!isServiceSupabaseConfigured()) {
    return apiError(
      request,
      "Layanan konfigurasi belum siap.",
      "SERVER_MISCONFIGURED",
      500,
      { allowedMethods: ALLOWED_METHODS }
    );
  }

  const result = await getActiveRatingConfigForApi();
  if (!result.ok) {
    return apiError(
      request,
      "Terjadi kesalahan saat membaca konfigurasi.",
      "SERVER_ERROR",
      500,
      { allowedMethods: ALLOWED_METHODS }
    );
  }

  const config = result.data.config;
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

  return apiSuccess(
    request,
    {
      apiVersion: "v1",
      configId: config.id,
      updatedAt: config.updated_at,
      isActive: config.is_active,
      question: {
        title: config.question_title,
        description: config.question_description,
      },
      rating: {
        type: "stars",
        scale: 5,
        required: config.require_rating,
        categories: [
          {
            key: "website_appearance_rating",
            label: "Tampilan Web",
            scale: 5,
            required: true,
          },
          {
            key: "website_performance_rating",
            label: "Performa Web",
            scale: 5,
            required: true,
          },
        ],
      },
      identity: {
        collectName: config.collect_name,
        collectClass: config.collect_class,
      },
      comment: {
        enabled: config.enable_comment,
        required: config.require_comment,
      },
      popup: {
        enabled: config.popup_enabled,
        title: config.popup_title,
        description: config.popup_description,
        position: config.popup_position,
        delay: config.popup_delay,
        frequency: config.popup_frequency,
        submitLabel: config.submit_label,
        successMessage: config.success_message,
      },
      appearance: config.appearance,
    },
    "Konfigurasi rating berhasil dimuat",
    200,
    ALLOWED_METHODS
  );
}
