import { NextResponse } from "next/server";
import { deleteAuthAccount } from "@/features/auth/server/delete-account";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/supabase/session";

export async function POST() {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        { error: "Authentication required." },
        { status: 401 },
      );
    }

    const result = await deleteAuthAccount(user.id);

    if (!result.ok) {
      return NextResponse.json(
        { error: "We couldn't delete your account. Please try again." },
        { status: 500 },
      );
    }

    try {
      const supabase = await createServerSupabaseClient();
      await supabase.auth.signOut({ scope: "local" });
    } catch {
      // User is already deleted; browser client also clears local session state.
    }

    return NextResponse.json({ ok: true }, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: "We couldn't delete your account. Please try again." },
      { status: 500 },
    );
  }
}
