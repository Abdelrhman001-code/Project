export interface PublicEnv {
  readonly supabaseUrl: string;
  readonly supabaseAnonKey: string;
}

function normalizeUrl(raw: string): string {
  return raw.trim().replace(/\/+$/, "");
}

/**
 * Returns validated public environment variables using explicit static
 * references so Next.js can inline them into the browser bundle.
 */
export function getPublicEnv(): PublicEnv {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseUrl.trim()) {
    throw new Error(
      "Missing required environment variable: NEXT_PUBLIC_SUPABASE_URL",
    );
  }

  if (!supabaseAnonKey || !supabaseAnonKey.trim()) {
    throw new Error(
      "Missing required environment variable: NEXT_PUBLIC_SUPABASE_ANON_KEY",
    );
  }

  return {
    supabaseUrl: normalizeUrl(supabaseUrl),
    supabaseAnonKey: supabaseAnonKey.trim(),
  };
}
