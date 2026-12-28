import "server-only";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

export interface DeleteAccountResult {
  readonly ok: boolean;
}

/**
 * Permanently deletes the specified Supabase Auth user using the
 * server-only service-role admin client. Callers must verify the user ID
 * from the authenticated session before calling this function.
 */
export async function deleteAuthAccount(
  userId: string,
): Promise<DeleteAccountResult> {
  const adminClient = createAdminSupabaseClient();
  const { error } = await adminClient.auth.admin.deleteUser(userId);

  if (error) {
    return { ok: false };
  }

  return { ok: true };
}
