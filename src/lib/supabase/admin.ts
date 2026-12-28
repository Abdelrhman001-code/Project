import "server-only";
import { createClient } from "@supabase/supabase-js";
import { getServerEnv } from "@/lib/env.server";
import type { Database } from "./database.types";

/**
 * Creates a server-only Supabase client using the service-role key.
 * Bypasses RLS — use strictly for trusted server operations such as
 * deleting an authenticated caller's own Auth account.
 */
export function createAdminSupabaseClient() {
  const { supabaseUrl, supabaseServiceRoleKey } = getServerEnv();

  return createClient<Database>(supabaseUrl, supabaseServiceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
