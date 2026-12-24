import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { APP_ROUTES } from "@/config/app";
import { getPublicEnv } from "@/lib/env.public";
import type { Database } from "@/lib/supabase/database.types";

type CookieToSet = {
  name: string;
  value: string;
  options?: Parameters<NextResponse["cookies"]["set"]>[2];
};

function buildLoginErrorUrl(
  origin: string,
  code: "oauth_cancelled" | "oauth_callback_failed",
): URL {
  const url = new URL(APP_ROUTES.login, origin);
  url.searchParams.set("error", code);
  return url;
}

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const oauthError = searchParams.get("error");
  const code = searchParams.get("code");

  if (oauthError) {
    return NextResponse.redirect(
      buildLoginErrorUrl(origin, "oauth_cancelled"),
    );
  }

  if (!code || !code.trim()) {
    return NextResponse.redirect(
      buildLoginErrorUrl(origin, "oauth_callback_failed"),
    );
  }

  const pendingCookies: CookieToSet[] = [];
  const { supabaseUrl, supabaseAnonKey } = getPublicEnv();

  const supabase = createServerClient<Database>(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach((cookie) => {
          pendingCookies.push(cookie);
        });
      },
    },
  });

  const { error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    return NextResponse.redirect(
      buildLoginErrorUrl(origin, "oauth_callback_failed"),
    );
  }

  const dashboardUrl = new URL(APP_ROUTES.dashboard, origin);
  const response = NextResponse.redirect(dashboardUrl);
  pendingCookies.forEach(({ name, value, options }) => {
    response.cookies.set(name, value, options);
  });

  return response;
}
