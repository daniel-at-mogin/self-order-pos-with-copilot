import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

type CookieAdapter = {
  setAll: (
    cookies: { name: string; value: string; options: object }[],
    headers: Record<string, string>,
  ) => void;
};

const getClaims = vi.fn();
const exchangeCodeForSession = vi.fn();
let cookieAdapter: CookieAdapter;

vi.mock("@supabase/ssr", () => ({
  createServerClient: (_url: string, _key: string, options: object) => {
    cookieAdapter = (options as { cookies: CookieAdapter }).cookies;
    return { auth: { getClaims } };
  },
}));
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: async () => ({
    auth: { exchangeCodeForSession },
  }),
}));

const { updateSession } = await import("@/lib/auth/proxy-session");
const { GET } = await import("@/app/auth/callback/route");

beforeEach(() => {
  vi.resetAllMocks();
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://127.0.0.1:54321");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "synthetic-public-key");
});

describe("proxy session refresh", () => {
  it("redirects signed-out users from protected pages and keeps the return path", async () => {
    getClaims.mockImplementation(async () => {
      cookieAdapter.setAll(
        [{ name: "sb-auth", value: "", options: { maxAge: 0 } }],
        { "Cache-Control": "private, no-store" },
      );
      return { data: null };
    });

    const response = await updateSession(
      new NextRequest("http://localhost:3000/account?tab=1"),
    );

    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe(
      "http://localhost:3000/login?next=%2Faccount%3Ftab%3D1",
    );
    expect(response.cookies.get("sb-auth")?.value).toBe("");
  });

  it("lets signed-in users through and forwards refreshed cookies", async () => {
    getClaims.mockImplementation(async () => {
      cookieAdapter.setAll(
        [{ name: "sb-auth", value: "refreshed", options: {} }],
        { "Cache-Control": "private, no-store" },
      );
      return { data: { claims: { sub: "u1" } } };
    });

    const response = await updateSession(
      new NextRequest("http://localhost:3000/account"),
    );

    expect(response.headers.get("location")).toBeNull();
    expect(response.cookies.get("sb-auth")?.value).toBe("refreshed");
    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
  });

  it.each(["/admin/orders", "/staff/profile"])(
    "redirects signed-out users from staff area %s",
    async (path) => {
      getClaims.mockResolvedValue({ data: null });

      const response = await updateSession(
        new NextRequest(`http://localhost:3000${path}`),
      );
      expect(response.headers.get("location")).toBe(
        `http://localhost:3000/login?next=${encodeURIComponent(path)}`,
      );
    },
  );

  it.each([
    "/login",
    "/forgot-password",
    "/accounting",
    "/administrator",
    "/staffing",
    "/api/v1/staff/profile",
  ])("does not redirect public path %s", async (path) => {
    getClaims.mockResolvedValue({ data: null });

    const response = await updateSession(
      new NextRequest(`http://localhost:3000${path}`),
    );
    expect(response.headers.get("location")).toBeNull();
  });
});

describe("auth callback", () => {
  it("exchanges the code and redirects to a safe next path", async () => {
    exchangeCodeForSession.mockResolvedValue({ error: null });

    const response = await GET(
      new NextRequest(
        "http://localhost:3000/auth/callback?code=abc&next=/reset-password",
      ),
    );

    expect(exchangeCodeForSession).toHaveBeenCalledWith("abc");
    expect(response.headers.get("location")).toBe("/reset-password");
  });

  it("ignores off-site next values", async () => {
    exchangeCodeForSession.mockResolvedValue({ error: null });

    const response = await GET(
      new NextRequest(
        "http://localhost:3000/auth/callback?code=abc&next=//evil.example",
      ),
    );
    expect(response.headers.get("location")).toBe("/account");
  });

  it.each([
    "http://localhost:3000/auth/callback?next=/reset-password",
    "http://localhost:3000/auth/callback?code=expired",
  ])(
    "sends invalid or expired links back to request a new one (%s)",
    async (url) => {
      exchangeCodeForSession.mockResolvedValue({ error: { status: 400 } });

      const response = await GET(new NextRequest(url));
      expect(response.headers.get("location")).toBe(
        "/forgot-password?error=invalid_link",
      );
    },
  );
});
