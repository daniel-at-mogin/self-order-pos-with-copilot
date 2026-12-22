import { beforeEach, describe, expect, it, vi } from "vitest";

const auth = { getUser: vi.fn() };
const maybeSingle = vi.fn();
const from = vi.fn(() => ({
  select: () => ({ eq: () => ({ maybeSingle }) }),
}));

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

const {
  ADMIN_ONLY,
  ANY_STAFF_ROLE,
  authorizationErrorResponse,
  authorizeStaffRequest,
  requireRole,
} = await import("@/lib/auth/authorization");

const USER_ID = "00000000-0000-0000-0000-00000000a002";

function signedInAs(role: "ADMIN" | "STAFF", isActive = true) {
  auth.getUser.mockResolvedValue({
    data: { user: { id: USER_ID, email: "user@example.com" } },
    error: null,
  });
  maybeSingle.mockResolvedValue({
    data: {
      id: "11111111-1111-1111-1111-111111111111",
      auth_user_id: USER_ID,
      name: "User",
      email: "user@example.com",
      role,
      is_active: isActive,
    },
    error: null,
  });
}

function signedOut() {
  auth.getUser.mockResolvedValue({ data: { user: null }, error: null });
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, "warn").mockImplementation(() => {});
});

describe("requireRole (pages)", () => {
  it("authorizes an active Admin on an Admin-only page", async () => {
    signedInAs("ADMIN");
    const result = await requireRole(ADMIN_ONLY, "/admin");
    expect(result.status).toBe("authorized");
  });

  it("forbids an active Staff on an Admin-only page", async () => {
    signedInAs("STAFF");
    await expect(requireRole(ADMIN_ONLY, "/admin")).resolves.toEqual({
      status: "forbidden",
    });
  });

  it("authorizes Staff where any staff role is allowed", async () => {
    signedInAs("STAFF");
    const result = await requireRole(ANY_STAFF_ROLE, "/staff");
    expect(result.status).toBe("authorized");
  });

  it("denies an inactive Admin before checking the role", async () => {
    signedInAs("ADMIN", false);
    await expect(requireRole(ADMIN_ONLY, "/admin")).resolves.toEqual({
      status: "denied",
    });
  });

  it("redirects signed-out users to login", async () => {
    signedOut();
    await expect(requireRole(ADMIN_ONLY, "/admin")).rejects.toThrow(
      "REDIRECT:/login?next=%2Fadmin",
    );
  });
});

describe("authorizeStaffRequest (Route Handlers / Server Actions)", () => {
  it("returns the profile for an allowed active role", async () => {
    signedInAs("ADMIN");
    const result = await authorizeStaffRequest(ADMIN_ONLY);
    expect(result).toMatchObject({ ok: true, profile: { role: "ADMIN" } });
  });

  it("returns 401 UNAUTHENTICATED without a session", async () => {
    signedOut();
    await expect(authorizeStaffRequest(ANY_STAFF_ROLE)).resolves.toMatchObject({
      ok: false,
      httpStatus: 401,
      code: "UNAUTHENTICATED",
    });
  });

  it("returns 403 FORBIDDEN for a wrong role", async () => {
    signedInAs("STAFF");
    await expect(authorizeStaffRequest(ADMIN_ONLY)).resolves.toMatchObject({
      ok: false,
      httpStatus: 403,
      code: "FORBIDDEN",
    });
  });

  it("returns the same 403 for an inactive profile as for a wrong role", async () => {
    signedInAs("ADMIN", false);
    const inactive = await authorizeStaffRequest(ADMIN_ONLY);
    signedInAs("STAFF");
    const wrongRole = await authorizeStaffRequest(ADMIN_ONLY);
    expect(inactive).toEqual(wrongRole);
  });
});

describe("authorizationErrorResponse", () => {
  it("builds a non-cacheable JSON error envelope", async () => {
    signedOut();
    const result = await authorizeStaffRequest(ANY_STAFF_ROLE);
    if (result.ok) throw new Error("expected failure");

    const response = authorizationErrorResponse(result, "req-1");

    expect(response.status).toBe(401);
    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
    await expect(response.json()).resolves.toEqual({
      error: {
        code: "UNAUTHENTICATED",
        message: "Silakan masuk terlebih dahulu.",
        requestId: "req-1",
      },
    });
  });
});
