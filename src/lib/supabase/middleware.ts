import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseEnv, isSupabaseConfigured } from "./config";

function copyCookies(source: NextResponse, target: NextResponse) {
  source.cookies.getAll().forEach((cookie) => {
    target.cookies.set(cookie);
  });
}

/**
 * Menyegarkan cookie session Supabase Auth pada setiap request melalui Next.js Proxy,
 * serta melakukan pengecekan awal terhadap route /dashboard yang terproteksi.
 */
export async function updateSession(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;
  if (pathname.startsWith("/api/") || pathname === "/widget.js") {
    return NextResponse.next({ request });
  }

  const isDashboardRoute =
    pathname === "/dashboard" || pathname.startsWith("/dashboard/");
  const isLoginRoute = pathname === "/login";

  if (!isSupabaseConfigured()) {
    if (isDashboardRoute) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("error", "unconfigured");
      return NextResponse.redirect(loginUrl);
    }

    return NextResponse.next({ request });
  }

  const { url, anonKey } = getSupabaseEnv();
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        const previousCookies = supabaseResponse.cookies.getAll();
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        );
        supabaseResponse = NextResponse.next({ request });
        previousCookies.forEach((cookie) => {
          supabaseResponse.cookies.set(cookie);
        });
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options)
        );
      },
    },
  });

  const hadAuthCookie = request.cookies
    .getAll()
    .some((cookie) => cookie.name.startsWith("sb-"));

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (isDashboardRoute) {
    supabaseResponse.headers.set(
      "Cache-Control",
      "private, no-cache, no-store, max-age=0, must-revalidate"
    );

    if (!user) {
      const loginUrl = new URL("/login", request.url);
      if (hadAuthCookie) {
        loginUrl.searchParams.set("error", "session_expired");
      }
      const redirectResponse = NextResponse.redirect(loginUrl);
      copyCookies(supabaseResponse, redirectResponse);
      return redirectResponse;
    }
  }

  if (
    isLoginRoute &&
    user &&
    searchParams.get("error") === "unauthorized"
  ) {
    await supabase.auth.signOut();
  }

  return supabaseResponse;
}
