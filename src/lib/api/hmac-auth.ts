import crypto from "node:crypto";
import { createServiceClient } from "@/lib/supabase/service";

export const ALLOWED_INTEGRATION_SOURCES = ["webpkl"] as const;
export type IntegrationSource = (typeof ALLOWED_INTEGRATION_SOURCES)[number];

const TIMESTAMP_TOLERANCE_SECONDS = 300; // ±5 menit
const NONCE_PATTERN = /^[A-Za-z0-9_-]{16,128}$/;
const SIGNATURE_HEX_PATTERN = /^[0-9a-fA-F]{64}$/;

const memoryNonceCache = new Map<string, number>();

export function isAllowedSource(value: unknown): value is IntegrationSource {
  return (
    typeof value === "string" &&
    (ALLOWED_INTEGRATION_SOURCES as readonly string[]).includes(value)
  );
}

function getSourceSecrets(source: IntegrationSource): string[] {
  if (source !== "webpkl") {
    return [];
  }

  const secrets: string[] = [];
  const primary = process.env.RATEHUB_WEBPKL_API_SECRET?.trim();
  const previous = process.env.RATEHUB_WEBPKL_API_SECRET_PREVIOUS?.trim();

  if (primary) {
    secrets.push(primary);
  }
  if (previous) {
    secrets.push(previous);
  }

  return secrets;
}

export function isIntegrationSecretConfigured(
  source: IntegrationSource
): boolean {
  return getSourceSecrets(source).length > 0;
}

function verifyHmacSignature(
  secret: string,
  canonicalPayload: string,
  providedHexSignature: string
): boolean {
  const expectedDigest = crypto
    .createHmac("sha256", secret)
    .update(canonicalPayload, "utf8")
    .digest();

  const providedDigest = Buffer.from(providedHexSignature, "hex");

  if (expectedDigest.length !== providedDigest.length) {
    return false;
  }

  return crypto.timingSafeEqual(expectedDigest, providedDigest);
}

function purgeExpiredMemoryNonces(nowMs: number) {
  if (memoryNonceCache.size < 2000) {
    return;
  }

  for (const [key, expiresAt] of memoryNonceCache.entries()) {
    if (expiresAt <= nowMs) {
      memoryNonceCache.delete(key);
    }
  }
}

async function consumeReplayNonce(
  source: IntegrationSource,
  nonce: string
): Promise<{ ok: true } | { ok: false; status: number; code: string; message: string }> {
  const nowMs = Date.now();
  purgeExpiredMemoryNonces(nowMs);

  const nonceHash = crypto
    .createHash("sha256")
    .update(`${source}:${nonce}`, "utf8")
    .digest("hex");

  const cachedExpiry = memoryNonceCache.get(nonceHash);
  if (cachedExpiry && cachedExpiry > nowMs) {
    return {
      ok: false,
      status: 401,
      code: "REPLAY_DETECTED",
      message: "Permintaan duplikat atau replay terdeteksi.",
    };
  }

  const expiresAtMs = nowMs + TIMESTAMP_TOLERANCE_SECONDS * 1000;
  const expiresAtIso = new Date(expiresAtMs).toISOString();

  try {
    const supabase = createServiceClient();
    const { error } = await supabase.from("api_request_nonces").insert({
      nonce_hash: nonceHash,
      source,
      expires_at: expiresAtIso,
    });

    if (error) {
      if (error.code === "23505") {
        memoryNonceCache.set(nonceHash, expiresAtMs);
        return {
          ok: false,
          status: 401,
          code: "REPLAY_DETECTED",
          message: "Permintaan duplikat atau replay terdeteksi.",
        };
      }

      return {
        ok: false,
        status: 500,
        code: "SERVER_ERROR",
        message: "Gagal memverifikasi keunikan permintaan.",
      };
    }

    memoryNonceCache.set(nonceHash, expiresAtMs);

    // Bersihkan nonce kedaluwarsa secara berkala tanpa menggagalkan request utama
    void supabase
      .from("api_request_nonces")
      .delete()
      .lt("expires_at", new Date(nowMs).toISOString());

    return { ok: true };
  } catch {
    return {
      ok: false,
      status: 500,
      code: "SERVER_ERROR",
      message: "Gagal memverifikasi keunikan permintaan.",
    };
  }
}

export async function verifyServerToServerRequest(params: {
  source: IntegrationSource;
  rawBody: string;
  headers: Headers;
}): Promise<
  | { ok: true }
  | { ok: false; status: number; code: string; message: string }
> {
  const secrets = getSourceSecrets(params.source);
  if (secrets.length === 0) {
    return {
      ok: false,
      status: 500,
      code: "SERVER_MISCONFIGURED",
      message: "Konfigurasi autentikasi server belum lengkap.",
    };
  }

  const headerSource = params.headers.get("x-ratehub-source")?.trim();
  if (headerSource && headerSource !== params.source) {
    return {
      ok: false,
      status: 403,
      code: "SOURCE_MISMATCH",
      message: "Header sumber integrasi tidak sesuai dengan payload.",
    };
  }

  const timestampHeader = params.headers.get("x-ratehub-timestamp")?.trim() ?? "";
  const nonceHeader = params.headers.get("x-ratehub-nonce")?.trim() ?? "";
  const signatureHeader = params.headers.get("x-ratehub-signature")?.trim() ?? "";

  if (!timestampHeader || !nonceHeader || !signatureHeader) {
    return {
      ok: false,
      status: 401,
      code: "UNAUTHORIZED",
      message: "Header autentikasi server-to-server tidak lengkap.",
    };
  }

  if (!/^\d+$/.test(timestampHeader)) {
    return {
      ok: false,
      status: 401,
      code: "INVALID_TIMESTAMP",
      message: "Format timestamp autentikasi tidak valid.",
    };
  }

  const timestampSeconds = Number.parseInt(timestampHeader, 10);
  const nowSeconds = Math.floor(Date.now() / 1000);
  if (Math.abs(nowSeconds - timestampSeconds) > TIMESTAMP_TOLERANCE_SECONDS) {
    return {
      ok: false,
      status: 401,
      code: "EXPIRED_TIMESTAMP",
      message: "Timestamp permintaan telah kedaluwarsa atau tidak sinkron.",
    };
  }

  if (!NONCE_PATTERN.test(nonceHeader)) {
    return {
      ok: false,
      status: 401,
      code: "INVALID_NONCE",
      message: "Format nonce autentikasi tidak valid.",
    };
  }

  if (!SIGNATURE_HEX_PATTERN.test(signatureHeader)) {
    return {
      ok: false,
      status: 401,
      code: "INVALID_SIGNATURE",
      message: "Signature autentikasi tidak valid.",
    };
  }

  const canonicalPayload = `${timestampHeader}.${nonceHeader}.${params.rawBody}`;
  const isSignatureValid = secrets.some((secret) =>
    verifyHmacSignature(secret, canonicalPayload, signatureHeader)
  );

  if (!isSignatureValid) {
    return {
      ok: false,
      status: 401,
      code: "INVALID_SIGNATURE",
      message: "Signature autentikasi tidak valid.",
    };
  }

  return consumeReplayNonce(params.source, nonceHeader);
}
