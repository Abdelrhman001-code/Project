import { beforeEach, describe, expect, it, vi } from "vitest";

const mockGetCurrentUser = vi.fn();
const mockDeleteAuthAccount = vi.fn();
const mockServerSignOut = vi.fn();

vi.mock("@/lib/supabase/session", () => ({
  getCurrentUser: () => mockGetCurrentUser(),
}));

vi.mock("@/features/auth/server/delete-account", () => ({
  deleteAuthAccount: (userId: string) => mockDeleteAuthAccount(userId),
}));

vi.mock("@/lib/supabase/server", () => ({
  createServerSupabaseClient: async () => ({
    auth: {
      signOut: mockServerSignOut,
    },
  }),
}));

import { POST } from "../route";

describe("POST /api/account/delete", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns 401 and deletes nothing when unauthenticated", async () => {
    mockGetCurrentUser.mockResolvedValue(null);

    const response = await POST();

    expect(response.status).toBe(401);
    expect(mockDeleteAuthAccount).not.toHaveBeenCalled();
    expect(mockServerSignOut).not.toHaveBeenCalled();
    await expect(response.json()).resolves.toEqual({
      error: "Authentication required.",
    });
  });

  it("deletes only the authenticated user id and clears local server session", async () => {
    mockGetCurrentUser.mockResolvedValue({ id: "user-123" });
    mockDeleteAuthAccount.mockResolvedValue({ ok: true });
    mockServerSignOut.mockResolvedValue({ error: null });

    const response = await POST();

    expect(response.status).toBe(200);
    expect(mockDeleteAuthAccount).toHaveBeenCalledTimes(1);
    expect(mockDeleteAuthAccount).toHaveBeenCalledWith("user-123");
    expect(mockServerSignOut).toHaveBeenCalledWith({ scope: "local" });
    await expect(response.json()).resolves.toEqual({ ok: true });
  });

  it("returns a safe 500 error when deletion fails", async () => {
    mockGetCurrentUser.mockResolvedValue({ id: "user-123" });
    mockDeleteAuthAccount.mockResolvedValue({ ok: false });

    const response = await POST();

    expect(response.status).toBe(500);
    expect(mockServerSignOut).not.toHaveBeenCalled();
    await expect(response.json()).resolves.toEqual({
      error: "We couldn't delete your account. Please try again.",
    });
  });
});
