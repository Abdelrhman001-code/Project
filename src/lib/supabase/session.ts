import "server-only";
import type { User } from "@supabase/supabase-js";
import { createServerSupabaseClient } from "./server";

/**
 * Returns the server-validated authenticated user by calling Supabase Auth,
 * or null when there is no valid session. Never relies on unverified cookies.
 */
export async function getCurrentUser(): Promise<User | null> {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return null;
  }

  return user;
}
