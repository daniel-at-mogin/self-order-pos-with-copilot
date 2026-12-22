import { beforeEach, describe, expect, it, vi } from "vitest";

const auth = {
  signInWithPassword: vi.fn(),
  resetPasswordForEmail: vi.fn(),
  getUser: vi.fn(),
  updateUser: vi.fn(),
  signOut: vi.fn(),
};
const requestHeaders = new Headers({ origin: "http://localhost:3000" });

vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: async () => ({ auth }),
}));
vi.mock("next/headers", () => ({ headers: async () => requestHeaders }));
vi.mock("next/navigation", () => ({
  redirect: (path: string) => {
    throw new Error(`REDIRECT:${path}`);
  },
}));

const { login, logout, requestPasswordReset, updatePassword } =
  await import("@/app/(auth)/actions");
const { RESET_REQUESTED_MESSAGE } = await import("@/lib/auth/action-state");

const idle = { status: "idle" } as const;

function form(values: Record<string, string>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("login", () => {
  it("returns one generic message for any credential failure without logging the email", async () => {
    auth.signInWithPassword.mockResolvedValue({
      error: { status: 400, code: "invalid_credentials" },
    });

    const state = await login(
      idle,
      form({ email: "staff@example.com", password: "wrong-pass1" }),
    );

    expect(state).toEqual({
      status: "error",
      message: "Email atau password salah.",
      values: { email: "staff@example.com" },
    });
    expect(JSON.stringify(vi.mocked(console.warn).mock.calls)).not.toContain(
      "staff@example.com",
    );
  });

  it("shows the same generic message when rate limited and logs the reason server-side only", async () => {
    auth.signInWithPassword.mockResolvedValue({
      error: { status: 429, code: "over_request_rate_limit" },
    });

    const state = await login(
      idle,
      form({ email: "staff@example.com", password: "x" }),
    );

    expect(state).toEqual({
      status: "error",
      message: "Email atau password salah.",
      values: { email: "staff@example.com" },
    });
    expect(console.warn).toHaveBeenCalledExactlyOnceWith(
      JSON.stringify({ level: "warn", event: "auth_login_rate_limited" }),
    );
  });

  it("does not call Supabase when input is invalid", async () => {
    const state = await login(idle, form({ email: "bukan-email" }));

    expect(state.status).toBe("error");
    expect(state.fieldErrors?.email).toBeDefined();
    expect(state.fieldErrors?.password).toBeDefined();
    expect(auth.signInWithPassword).not.toHaveBeenCalled();
  });

  it.each([
    ["/account?tab=1", "/account?tab=1"],
    ["https://evil.example", "/account"],
  ])("redirects to a safe next path (%s)", async (next, expected) => {
    auth.signInWithPassword.mockResolvedValue({ error: null });

    await expect(
      login(
        idle,
        form({ email: "Staff@Example.com", password: "abcdefg1", next }),
      ),
    ).rejects.toThrow(`REDIRECT:${expected}`);
    expect(auth.signInWithPassword).toHaveBeenCalledWith({
      email: "staff@example.com",
      password: "abcdefg1",
    });
  });
});

describe("requestPasswordReset", () => {
  it.each([{ error: null }, { error: { status: 400 } }])(
    "returns the same non-disclosing response (%o)",
    async (result) => {
      auth.resetPasswordForEmail.mockResolvedValue(result);

      const state = await requestPasswordReset(
        idle,
        form({ email: "someone@example.com" }),
      );

      expect(state).toEqual({
        status: "success",
        message: RESET_REQUESTED_MESSAGE,
      });
      expect(auth.resetPasswordForEmail).toHaveBeenCalledWith(
        "someone@example.com",
        {
          redirectTo:
            "http://localhost:3000/auth/callback?next=/reset-password",
        },
      );
    },
  );
});

describe("updatePassword", () => {
  it("enforces the password policy before contacting Supabase", async () => {
    const state = await updatePassword(
      idle,
      form({ password: "abcdefgh", confirmPassword: "abcdefgh" }),
    );

    expect(state.fieldErrors?.password).toMatch(/huruf serta angka/);
    expect(auth.updateUser).not.toHaveBeenCalled();
  });

  it("requires a recovery session", async () => {
    auth.getUser.mockResolvedValue({ data: { user: null } });

    const state = await updatePassword(
      idle,
      form({ password: "abcdefg1", confirmPassword: "abcdefg1" }),
    );

    expect(state.message).toMatch(/tidak valid/);
    expect(auth.updateUser).not.toHaveBeenCalled();
  });

  it("explains when the new password matches the old one", async () => {
    auth.getUser.mockResolvedValue({ data: { user: { id: "u1" } } });
    auth.updateUser.mockResolvedValue({
      error: { status: 422, code: "same_password" },
    });

    const state = await updatePassword(
      idle,
      form({ password: "abcdefg1", confirmPassword: "abcdefg1" }),
    );
    expect(state.fieldErrors?.password).toMatch(/berbeda/);
  });

  it("updates the password and redirects to the account page", async () => {
    auth.getUser.mockResolvedValue({ data: { user: { id: "u1" } } });
    auth.updateUser.mockResolvedValue({ error: null });

    await expect(
      updatePassword(
        idle,
        form({ password: "abcdefg1", confirmPassword: "abcdefg1" }),
      ),
    ).rejects.toThrow("REDIRECT:/account");
    expect(auth.updateUser).toHaveBeenCalledWith({ password: "abcdefg1" });
  });
});

it("logout ends only the current device session", async () => {
  auth.signOut.mockResolvedValue({ error: null });

  await expect(logout()).rejects.toThrow("REDIRECT:/login");
  expect(auth.signOut).toHaveBeenCalledWith({ scope: "local" });
});
