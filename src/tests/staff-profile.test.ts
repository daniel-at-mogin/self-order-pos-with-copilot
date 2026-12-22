import { beforeEach, describe, expect, it, vi } from "vitest";

const auth = { getUser: vi.fn() };
const maybeSingle = vi.fn();
const eq = vi.fn(() => ({ maybeSingle }));
const select = vi.fn(() => ({ eq }));
const from = vi.fn(() => ({ select }));

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ io: async () => {} }));
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: async () => ({ auth, from }),
}));
vi.mock("next/navigation", () => ({
  redirect: (path: string) => {
    throw new Error(`REDIRECT:${path}`);
  },
}));

const { getStaffAccess, requireStaffAccess } =
  await import("@/lib/auth/profile");

const USER_ID = "00000000-0000-0000-0000-0000000000b1";
const profileRow = {
  id: "11111111-1111-1111-1111-111111111111",
  auth_user_id: USER_ID,
  name: "Staff Satu",
  email: "staff@example.com",
  role: "STAFF",
  is_active: true,
};

function signedIn() {
  auth.getUser.mockResolvedValue({
    data: { user: { id: USER_ID, email: "staff@example.com" } },
    error: null,
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("getStaffAccess", () => {
  it("returns the active profile looked up by the verified auth user id", async () => {
    signedIn();
    maybeSingle.mockResolvedValue({ data: profileRow, error: null });

    await expect(getStaffAccess()).resolves.toEqual({
      status: "active",
      profile: {
        id: profileRow.id,
        authUserId: USER_ID,
        name: "Staff Satu",
        email: "staff@example.com",
        role: "STAFF",
        isActive: true,
      },
    });
    expect(from).toHaveBeenCalledWith("staff_profiles");
    expect(eq).toHaveBeenCalledWith("auth_user_id", USER_ID);
  });

  it("denies a signed-in user without a staff profile", async () => {
    signedIn();
    maybeSingle.mockResolvedValue({ data: null, error: null });

    await expect(getStaffAccess()).resolves.toEqual({ status: "denied" });
  });

  it("denies an inactive profile even with a valid session", async () => {
    signedIn();
    maybeSingle.mockResolvedValue({
      data: { ...profileRow, role: "ADMIN", is_active: false },
      error: null,
    });

    await expect(getStaffAccess()).resolves.toEqual({ status: "denied" });
  });

  it("fails closed when the profile lookup errors, without logging the email", async () => {
    signedIn();
    maybeSingle.mockResolvedValue({
      data: null,
      error: { message: "boom" },
    });

    await expect(getStaffAccess()).rejects.toThrow(
      "Staff profile lookup failed",
    );
    expect(JSON.stringify(vi.mocked(console.error).mock.calls)).not.toContain(
      "staff@example.com",
    );
  });

  it("does not query profiles without a verified session", async () => {
    auth.getUser.mockResolvedValue({
      data: { user: null },
      error: { status: 401 },
    });

    await expect(getStaffAccess()).resolves.toEqual({
      status: "unauthenticated",
    });
    expect(from).not.toHaveBeenCalled();
  });
});

describe("requireStaffAccess", () => {
  it("redirects unauthenticated requests to login with the return path", async () => {
    auth.getUser.mockResolvedValue({ data: { user: null }, error: null });

    await expect(requireStaffAccess("/account")).rejects.toThrow(
      "REDIRECT:/login?next=%2Faccount",
    );
  });

  it("returns a denied result instead of redirecting for inactive staff", async () => {
    signedIn();
    maybeSingle.mockResolvedValue({
      data: { ...profileRow, is_active: false },
      error: null,
    });

    await expect(requireStaffAccess("/account")).resolves.toEqual({
      status: "denied",
    });
  });
});
