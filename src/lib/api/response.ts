import { NextResponse } from "next/server";

function getAllowedOrigins(): string[] {
  const raw = process.env.RATEHUB_ALLOWED_ORIGINS?.trim();
  if (!raw) {
    return [];
  }

  return raw
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
}

export function buildApiHeaders(
  request: Request,
  allowedMethods: string,
  extraHeaders?: Record<string, string>
): HeadersInit {
  const headers: Record<string, string> = {
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    ...extraHeaders,
  };

  const requestOrigin = request.headers.get("origin")?.trim();
  const allowedOrigins = getAllowedOrigins();

  if (requestOrigin && allowedOrigins.includes(requestOrigin)) {
    headers["Access-Control-Allow-Origin"] = requestOrigin;
    headers["Access-Control-Allow-Methods"] = allowedMethods;
    headers["Access-Control-Allow-Headers"] =
      "Content-Type, X-RateHub-Source, X-RateHub-Timestamp, X-RateHub-Nonce, X-RateHub-Signature";
    headers["Vary"] = "Origin";
  }

  return headers;
}

export function apiOptionsResponse(request: Request, allowedMethods: string) {
  return new NextResponse(null, {
    status: 204,
    headers: buildApiHeaders(request, allowedMethods),
  });
}

export function apiSuccess<T>(
  request: Request,
  data: T,
  message: string,
  status = 200,
  allowedMethods = "GET, OPTIONS",
  extraHeaders?: Record<string, string>
) {
  return NextResponse.json(
    {
      success: true,
      message,
      data,
    },
    {
      status,
      headers: buildApiHeaders(request, allowedMethods, extraHeaders),
    }
  );
}

export function apiError(
  request: Request,
  message: string,
  code: string,
  status: number,
  options?: {
    fields?: Record<string, string>;
    allowedMethods?: string;
    extraHeaders?: Record<string, string>;
  }
) {
  return NextResponse.json(
    {
      success: false,
      message,
      error: {
        code,
        ...(options?.fields ? { fields: options.fields } : {}),
      },
    },
    {
      status,
      headers: buildApiHeaders(
        request,
        options?.allowedMethods ?? "GET, POST, OPTIONS",
        options?.extraHeaders
      ),
    }
  );
}
