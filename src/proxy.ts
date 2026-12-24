import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { APP_ROUTES } from "@/config/app";
import { getPublicEnv } from "@/lib/env.public";
import type { Database } from "@/lib/supabase/database.types";

function redirectWithCookies(
  targetUrl: URL,
  sourceResponse: NextResponse,
): NextResponse {
  const redirectResponse = NextResponse.redirect(targetUrl);
  sourceResponse.cookies.getAll().forEach((cookie) => {
    redirectResponse.cookies.set(cookie);
  });
  return redirectResponse;
}

export async function proxy(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const { supabaseUrl, supabaseAnonKey } = getPublicEnv();

  const supabase = createServerClient<Database>(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });
        supabaseResponse = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => {
          supabaseResponse.cookies.set(name, value, options);
        });
      },
    },
  });

  // Refreshes expired access tokens via refresh cookie and validates the JWT server-side.
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  const isAuthenticated = Boolean(user) && !error;
  const { pathname } = request.nextUrl;
  const isLoginRoute = pathname === APP_ROUTES.login;

  if (isLoginRoute) {
    if (isAuthenticated) {
      const dashboardUrl = new URL(APP_ROUTES.dashboard, request.url);
      return redirectWithCookies(dashboardUrl, supabaseResponse);
    }
    return supabaseResponse;
  }

  if (!isAuthenticated) {
    const loginUrl = new URL(APP_ROUTES.login, request.url);
    return redirectWithCookies(loginUrl, supabaseResponse);
  }

  if (pathname === APP_ROUTES.home) {
    const dashboardUrl = new URL(APP_ROUTES.dashboard, request.url);
    return redirectWithCookies(dashboardUrl, supabaseResponse);
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - api/auth/callback (OAuth code exchange handler)
     * - favicon.ico and common static asset extensions
     */
    "/((?!_next/static|_next/image|api/auth/callback|favicon\\.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js|woff|woff2)$).*)",
  ],
};
