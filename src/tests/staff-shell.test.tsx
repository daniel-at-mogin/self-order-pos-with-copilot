import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const auth = { getUser: vi.fn(), resetPasswordForEmail: vi.fn() };
const maybeSingle = vi.fn();
const from = vi.fn(() => ({
  select: () => ({ eq: () => ({ maybeSingle }) }),
}));
let pathname = "/admin";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ io: async () => {} }));
vi.mock("next/headers", () => ({
  headers: async () => new Headers({ origin: "http://localhost:3000" }),
}));
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: async () => ({ auth, from }),
}));
vi.mock("next/navigation", () => ({
  redirect: (path: string) => {
    throw new Error(`REDIRECT:${path}`);
  },
  usePathname: () => pathname,
}));

const { isNavItemActive, ADMIN_NAV, STAFF_NAV } =
  await import("@/lib/navigation/staff-navigation");
const { StaffNav } = await import("@/components/shell/staff-nav");
const { AdminMobileNav } = await import("@/components/shell/admin-nav");
const { AdminShell, StaffShell } =
  await import("@/components/shell/role-shells");
const { RoleGate } = await import("@/components/auth/role-gate");
const { RoleRouter } = await import("@/components/auth/role-router");
const { ADMIN_ONLY } = await import("@/lib/auth/authorization");
const { GET } = await import("@/app/api/v1/staff/profile/route");
const { sendOwnPasswordReset } = await import("@/app/staff/profile/actions");

const USER_ID = "00000000-0000-0000-0000-00000000c001";

function signedInAs(role: "ADMIN" | "STAFF", isActive = true) {
  auth.getUser.mockResolvedValue({
    data: { user: { id: USER_ID, email: "login@example.com" } },
    error: null,
  });
  maybeSingle.mockResolvedValue({
    data: {
      id: "22222222-2222-2222-2222-222222222222",
      auth_user_id: USER_ID,
      name: "Sari",
      email: "sari@example.com",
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
  vi.spyOn(console, "error").mockImplementation(() => {});
  pathname = "/admin";
});

afterEach(cleanup);

describe("isNavItemActive", () => {
  const dashboard = ADMIN_NAV[0].items[0];
  const profile = STAFF_NAV[2];

  it("matches section home pages exactly", () => {
    expect(isNavItemActive("/admin", dashboard)).toBe(true);
    expect(isNavItemActive("/admin/orders", dashboard)).toBe(false);
  });

  it("matches nested routes by path segment, not by string prefix", () => {
    expect(isNavItemActive("/staff/profile/edit", profile)).toBe(true);
    expect(isNavItemActive("/staff/profiles", profile)).toBe(false);
  });
});

describe("staff navigation", () => {
  it("marks the current page and renders unbuilt modules as disabled", () => {
    pathname = "/staff/profile";
    render(<StaffNav />);

    expect(screen.getByRole("link", { name: "Profil Akun" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(
      screen.getByRole("link", { name: "Antrean Pesanan" }),
    ).not.toHaveAttribute("aria-current");
    expect(
      screen.queryByRole("link", { name: /Riwayat Pesanan/ }),
    ).not.toBeInTheDocument();
    expect(screen.getByText("Riwayat Pesanan").parentElement).toHaveAttribute(
      "aria-disabled",
      "true",
    );
  });
});

describe("AdminMobileNav", () => {
  it("toggles the menu and closes it after navigating", () => {
    render(<AdminMobileNav />);
    const toggle = screen.getByRole("button", { name: "Buka menu" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");

    fireEvent.click(toggle);
    const nav = screen.getByRole("navigation", { name: "Navigasi Admin" });
    expect(toggle).toHaveAttribute("aria-expanded", "true");

    fireEvent.click(within(nav).getByRole("link", { name: "Dashboard" }));
    expect(
      screen.queryByRole("navigation", { name: "Navigasi Admin" }),
    ).not.toBeInTheDocument();
  });
});

describe("RoleGate", () => {
  const gate = () =>
    RoleGate({
      roles: ADMIN_ONLY,
      path: "/admin",
      children: (profile) => <p>Konten untuk {profile.name}</p>,
    });

  it("renders page content for an allowed role", async () => {
    signedInAs("ADMIN");
    render(await gate());
    expect(screen.getByText("Konten untuk Sari")).toBeInTheDocument();
  });

  it("renders the forbidden view without page content for a wrong role", async () => {
    signedInAs("STAFF");
    render(await gate());
    expect(
      screen.getByText("Anda tidak memiliki akses ke halaman ini."),
    ).toBeInTheDocument();
    expect(screen.queryByText(/Konten untuk/)).not.toBeInTheDocument();
  });

  it("renders the access denied view for an inactive profile", async () => {
    signedInAs("ADMIN", false);
    render(await gate());
    expect(
      screen.getByText(/tidak memiliki akses staf yang aktif/),
    ).toBeInTheDocument();
  });

  it("redirects signed-out users to login with the page path", async () => {
    signedOut();
    await expect(gate()).rejects.toThrow("REDIRECT:/login?next=%2Fadmin");
  });
});

describe("role shells", () => {
  it("shows the Admin sidebar and user to an Admin", async () => {
    signedInAs("ADMIN");
    render(await AdminShell({ children: <p>isi</p> }));

    expect(
      screen.getByRole("navigation", { name: "Navigasi Admin" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Sari")).toBeInTheDocument();
    expect(screen.getByText("isi")).toBeInTheDocument();
  });

  it("hides Admin navigation from Staff while still rendering the page slot", async () => {
    signedInAs("STAFF");
    render(await AdminShell({ children: <p>isi</p> }));

    expect(screen.queryByRole("navigation")).not.toBeInTheDocument();
    expect(screen.getByText("isi")).toBeInTheDocument();
  });

  it("lets an Admin use the Staff shell", async () => {
    signedInAs("ADMIN");
    pathname = "/staff";
    render(await StaffShell({ children: <p>isi</p> }));

    expect(
      screen.getByRole("navigation", { name: "Navigasi Staf" }),
    ).toBeInTheDocument();
  });

  it("hides Staff navigation from an inactive profile", async () => {
    signedInAs("STAFF", false);
    render(await StaffShell({ children: <p>isi</p> }));

    expect(screen.queryByRole("navigation")).not.toBeInTheDocument();
  });
});

describe("RoleRouter (/account)", () => {
  it.each([
    ["ADMIN", "/admin"],
    ["STAFF", "/staff"],
  ] as const)("sends %s to %s", async (role, home) => {
    signedInAs(role);
    await expect(RoleRouter()).rejects.toThrow(`REDIRECT:${home}`);
  });

  it("shows access denied instead of redirecting an inactive profile", async () => {
    signedInAs("STAFF", false);
    render((await RoleRouter()) as React.ReactElement);
    expect(screen.getByRole("alert")).toHaveTextContent("Akses ditolak");
  });
});

describe("GET /api/v1/staff/profile", () => {
  it("returns 401 without a session", async () => {
    signedOut();
    const response = await GET();
    expect(response.status).toBe(401);
    await expect(response.json()).resolves.toMatchObject({
      error: { code: "UNAUTHENTICATED" },
    });
  });

  it("returns 403 for an inactive profile", async () => {
    signedInAs("STAFF", false);
    expect((await GET()).status).toBe(403);
  });

  it("returns only the public profile fields in the success envelope", async () => {
    signedInAs("STAFF");
    const response = await GET();

    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
    await expect(response.json()).resolves.toEqual({
      status: "success",
      message: "Profil staf berhasil dimuat.",
      data: {
        id: "22222222-2222-2222-2222-222222222222",
        name: "Sari",
        email: "sari@example.com",
        role: "STAFF",
      },
    });
  });
});

describe("sendOwnPasswordReset", () => {
  it("sends the reset link to the session's own Auth email", async () => {
    signedInAs("STAFF");
    auth.resetPasswordForEmail.mockResolvedValue({ error: null });

    await expect(sendOwnPasswordReset()).resolves.toEqual({
      status: "success",
      message: "Tautan reset password telah dikirim ke login@example.com.",
    });
    expect(auth.resetPasswordForEmail).toHaveBeenCalledWith(
      "login@example.com",
      {
        redirectTo: "http://localhost:3000/auth/callback?next=/reset-password",
      },
    );
  });

  it("refuses without an active staff profile", async () => {
    signedInAs("ADMIN", false);

    await expect(sendOwnPasswordReset()).resolves.toEqual({
      status: "error",
      message: "Anda tidak memiliki akses.",
    });
    expect(auth.resetPasswordForEmail).not.toHaveBeenCalled();
  });

  it("reports rate limiting without logging the email", async () => {
    signedInAs("STAFF");
    auth.resetPasswordForEmail.mockResolvedValue({ error: { status: 429 } });

    await expect(sendOwnPasswordReset()).resolves.toMatchObject({
      status: "error",
      message: "Terlalu banyak percobaan. Coba lagi beberapa saat lagi.",
    });
    expect(JSON.stringify(vi.mocked(console.warn).mock.calls)).not.toContain(
      "login@example.com",
    );
  });
});
