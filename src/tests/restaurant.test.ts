// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  authorizeStaffRequest: vi.fn(),
  refresh: vi.fn(),
  rpc: vi.fn(),
  settings: null as Record<string, unknown> | null,
}));

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ io: async () => {}, refresh: mocks.refresh }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: async () => ({
    rpc: mocks.rpc,
    from: () => ({
      select: () => ({
        single: async () => ({ data: mocks.settings, error: null }),
      }),
    }),
  }),
}));
vi.mock("@/lib/auth/authorization", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/auth/authorization")>()),
  authorizeStaffRequest: mocks.authorizeStaffRequest,
}));

const { getNextOpeningAt } = await import("@/lib/time/operating-hours");
const {
  describeTemporaryCloseReason,
  resolveRestaurantStatus,
  toRestaurantStatusSource,
} = await import("@/modules/restaurant/status");
const { operatingHoursSchema, temporaryCloseSchema } =
  await import("@/modules/restaurant/schemas");
const hoursRoute =
  await import("@/app/api/v1/admin/settings/operating-hours/route");
const closeRoute =
  await import("@/app/api/v1/admin/restaurant/temporary-close/route");
const reopenRoute = await import("@/app/api/v1/admin/restaurant/reopen/route");
const { reopenAction, temporarilyCloseAction, updateOperatingHoursAction } =
  await import("@/app/admin/operating-hours/actions");

const at = (iso: string) => new Date(iso);
const DAY_SCHEDULE = { openingTime: "09:00", closingTime: "22:00" };
const NIGHT_SCHEDULE = { openingTime: "17:00", closingTime: "02:00" };

function settingsRow(overrides: Record<string, unknown> = {}) {
  return {
    id: true,
    timezone: "Asia/Jakarta",
    opening_time: "09:00:00",
    closing_time: "22:00:00",
    temporary_close_reason: null,
    temporary_close_reason_other: null,
    temporarily_closed_at: null,
    temporary_close_until: null,
    updated_by: null,
    created_at: "2026-12-23T00:00:00Z",
    updated_at: "2026-12-23T00:00:00Z",
    ...overrides,
  };
}

const ADMIN = {
  ok: true,
  profile: { id: "a", authUserId: "a", name: "A", email: "a@x", role: "ADMIN" },
};
const FORBIDDEN = {
  ok: false,
  httpStatus: 403,
  code: "FORBIDDEN",
  message: "Anda tidak memiliki akses.",
};

function rpcResult(result: { data?: unknown; error?: unknown }) {
  mocks.rpc.mockReturnValue({
    single: async () => ({ data: null, error: null, ...result }),
  });
}

const rpcError = (message: string, code = "55000") => ({
  error: { code, message, details: "", hint: "" },
});

function jsonRequest(method: string, body: unknown) {
  return new Request("http://localhost/api/v1/admin/x", {
    method,
    headers: { "Content-Type": "application/json" },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

function form(fields: Record<string, string>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(at("2026-12-23T12:00:00+07:00"));
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://127.0.0.1:54321");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "synthetic-public-key");
  mocks.settings = settingsRow();
  mocks.authorizeStaffRequest.mockResolvedValue(ADMIN);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

describe("resolveRestaurantStatus", () => {
  it("is open inside regular hours", () => {
    const status = resolveRestaurantStatus(
      { schedule: DAY_SCHEDULE, temporaryClose: null },
      at("2026-12-23T12:00:00+07:00"),
    );
    expect(status).toMatchObject({ code: "OPEN", canOrder: true });
    expect(status.nextOpeningAt).toBeNull();
  });

  it("reports the next opening outside hours, including overnight", () => {
    expect(
      resolveRestaurantStatus(
        { schedule: DAY_SCHEDULE, temporaryClose: null },
        at("2026-12-23T22:00:00+07:00"),
      ),
    ).toMatchObject({
      code: "OUTSIDE_HOURS",
      canOrder: false,
      nextOpeningAt: at("2026-12-24T09:00:00+07:00"),
    });
    expect(
      resolveRestaurantStatus(
        { schedule: NIGHT_SCHEDULE, temporaryClose: null },
        at("2026-12-24T01:59:00+07:00"),
      ).code,
    ).toBe("OPEN");
  });

  it("treats unconfigured hours as outside hours without a next opening", () => {
    expect(
      resolveRestaurantStatus(
        { schedule: null, temporaryClose: null },
        at("2026-12-23T12:00:00+07:00"),
      ),
    ).toEqual({
      code: "OUTSIDE_HOURS",
      canOrder: false,
      temporaryClose: null,
      nextOpeningAt: null,
    });
  });

  it("blocks ordering during an active temporary close until it ends", () => {
    const temporaryClose = {
      reasonCode: "OUT_OF_STOCK" as const,
      reasonOther: null,
      until: at("2026-12-24T09:00:00+07:00"),
    };
    const source = { schedule: DAY_SCHEDULE, temporaryClose };

    expect(
      resolveRestaurantStatus(source, at("2026-12-23T12:00:00+07:00")),
    ).toEqual({
      code: "TEMPORARILY_CLOSED",
      canOrder: false,
      temporaryClose,
      nextOpeningAt: temporaryClose.until,
    });
    expect(
      resolveRestaurantStatus(source, at("2026-12-24T08:59:59+07:00")).code,
    ).toBe("TEMPORARILY_CLOSED");
    // Auto-reset: at the next opening the close no longer applies.
    expect(
      resolveRestaurantStatus(source, at("2026-12-24T09:00:00+07:00")),
    ).toMatchObject({ code: "OPEN", canOrder: true, temporaryClose: null });
  });

  it("maps database rows and shows the custom reason for OTHER", () => {
    expect(
      toRestaurantStatusSource(
        settingsRow({
          temporary_close_reason: "OTHER",
          temporary_close_reason_other: "Listrik padam",
          temporary_close_until: "2026-12-24T02:00:00+00:00",
        }) as never,
      ),
    ).toEqual({
      schedule: DAY_SCHEDULE,
      temporaryClose: {
        reasonCode: "OTHER",
        reasonOther: "Listrik padam",
        until: at("2026-12-24T09:00:00+07:00"),
      },
    });
    expect(describeTemporaryCloseReason("OTHER", "Listrik padam")).toBe(
      "Listrik padam",
    );
    expect(describeTemporaryCloseReason("EMERGENCY", null)).toBe("Darurat");
  });

  // Same fixtures as private.next_opening_after in restaurant_settings.test.sql.
  it.each([
    [
      "09:00",
      "22:00",
      "2026-12-23T08:59:00+07:00",
      "2026-12-23T09:00:00+07:00",
    ],
    [
      "09:00",
      "22:00",
      "2026-12-23T09:00:00+07:00",
      "2026-12-24T09:00:00+07:00",
    ],
    [
      "09:00",
      "22:00",
      "2026-12-23T23:30:00+07:00",
      "2026-12-24T09:00:00+07:00",
    ],
    [
      "17:00",
      "02:00",
      "2026-12-24T01:00:00+07:00",
      "2026-12-24T17:00:00+07:00",
    ],
    [
      "17:00",
      "02:00",
      "2026-12-31T20:00:00+07:00",
      "2027-01-01T17:00:00+07:00",
    ],
    [
      "00:00",
      "08:00",
      "2026-12-23T23:59:59+07:00",
      "2026-12-24T00:00:00+07:00",
    ],
  ])(
    "matches the SQL next opening for %s-%s at %s",
    (openingTime, closingTime, now, expected) => {
      expect(getNextOpeningAt({ openingTime, closingTime }, at(now))).toEqual(
        at(expected),
      );
    },
  );
});

describe("restaurant schemas", () => {
  it("validates operating hours", () => {
    expect(operatingHoursSchema.safeParse(DAY_SCHEDULE).success).toBe(true);
    expect(
      operatingHoursSchema.safeParse({
        openingTime: "09:00",
        closingTime: "09:00",
      }).success,
    ).toBe(false);
    expect(
      operatingHoursSchema.safeParse({ ...DAY_SCHEDULE, timezone: "UTC" })
        .success,
    ).toBe(false);
  });

  it("requires a reason and custom text only for OTHER", () => {
    expect(temporaryCloseSchema.safeParse({}).success).toBe(false);
    expect(
      temporaryCloseSchema.safeParse({ reasonCode: "OTHER", reasonOther: "  " })
        .success,
    ).toBe(false);
    expect(
      temporaryCloseSchema.safeParse({
        reasonCode: "OTHER",
        reasonOther: "x".repeat(201),
      }).success,
    ).toBe(false);
    expect(
      temporaryCloseSchema.safeParse({
        reasonCode: "EMERGENCY",
        reasonOther: "extra",
      }).success,
    ).toBe(false);
    expect(
      temporaryCloseSchema.parse({ reasonCode: "EMERGENCY", reasonOther: "" }),
    ).toEqual({ reasonCode: "EMERGENCY", reasonOther: undefined });
    expect(
      temporaryCloseSchema.parse({
        reasonCode: "OTHER",
        reasonOther: " Listrik padam ",
      }),
    ).toEqual({ reasonCode: "OTHER", reasonOther: "Listrik padam" });
  });
});

describe("operating hours API", () => {
  it("rejects non-Admin callers", async () => {
    mocks.authorizeStaffRequest.mockResolvedValue(FORBIDDEN);
    const response = await hoursRoute.GET();
    expect(response.status).toBe(403);
    expect(mocks.rpc).not.toHaveBeenCalled();
  });

  it("returns the settings with the computed status", async () => {
    const response = await hoursRoute.GET();
    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
    const body = await response.json();
    expect(body.data).toEqual({
      timezone: "Asia/Jakarta",
      openingTime: "09:00",
      closingTime: "22:00",
      status: {
        code: "OPEN",
        label: "Buka",
        canOrder: true,
        temporaryClose: null,
        nextOpeningAt: null,
      },
      updatedAt: "2026-12-23T00:00:00Z",
    });
  });

  it("validates and saves hours", async () => {
    let response = await hoursRoute.PUT(
      jsonRequest("PUT", { openingTime: "9:00", closingTime: "22:00" }),
    );
    expect(response.status).toBe(422);
    expect(mocks.rpc).not.toHaveBeenCalled();

    rpcResult({
      data: settingsRow({ opening_time: "17:00:00", closing_time: "02:00:00" }),
    });
    response = await hoursRoute.PUT(jsonRequest("PUT", NIGHT_SCHEDULE));
    expect(response.status).toBe(200);
    expect(mocks.rpc).toHaveBeenCalledWith("admin_update_operating_hours", {
      p_opening_time: "17:00",
      p_closing_time: "02:00",
    });
    expect((await response.json()).data.status).toMatchObject({
      code: "OUTSIDE_HOURS",
      nextOpeningAt: "2026-12-23T10:00:00.000Z",
    });
  });
});

describe("temporary close and reopen API", () => {
  it("rejects an invalid reason before calling the database", async () => {
    const response = await closeRoute.POST(
      jsonRequest("POST", { reasonCode: "OTHER" }),
    );
    expect(response.status).toBe(422);
    expect(mocks.rpc).not.toHaveBeenCalled();
  });

  it("closes until the next opening and exposes the reason", async () => {
    rpcResult({
      data: settingsRow({
        temporary_close_reason: "OTHER",
        temporary_close_reason_other: "Listrik padam",
        temporarily_closed_at: "2026-12-23T05:00:00+00:00",
        temporary_close_until: "2026-12-24T02:00:00+00:00",
      }),
    });
    const response = await closeRoute.POST(
      jsonRequest("POST", {
        reasonCode: "OTHER",
        reasonOther: "Listrik padam",
      }),
    );
    expect(response.status).toBe(200);
    expect(mocks.rpc).toHaveBeenCalledWith(
      "admin_temporarily_close_restaurant",
      { p_reason: "OTHER", p_reason_other: "Listrik padam" },
    );
    expect((await response.json()).data.status).toEqual({
      code: "TEMPORARILY_CLOSED",
      label: "Tutup Sementara",
      canOrder: false,
      temporaryClose: {
        reasonCode: "OTHER",
        reasonOther: "Listrik padam",
        reasonLabel: "Listrik padam",
        closedAt: "2026-12-23T05:00:00+00:00",
        until: "2026-12-24T02:00:00.000Z",
      },
      nextOpeningAt: "2026-12-24T02:00:00.000Z",
    });
  });

  it("omits custom text for predefined reasons", async () => {
    rpcResult({ error: rpcError("ALREADY_TEMPORARILY_CLOSED").error });
    const response = await closeRoute.POST(
      jsonRequest("POST", { reasonCode: "EMERGENCY" }),
    );
    expect(mocks.rpc).toHaveBeenCalledWith(
      "admin_temporarily_close_restaurant",
      { p_reason: "EMERGENCY" },
    );
    expect(response.status).toBe(409);
    expect((await response.json()).error.code).toBe(
      "ALREADY_TEMPORARILY_CLOSED",
    );
  });

  it.each([
    ["OPERATING_HOURS_NOT_CONFIGURED", "55000", 409],
    ["INVALID_TEMPORARY_CLOSE_REASON", "22023", 422],
    ["FORBIDDEN", "42501", 403],
  ])("maps %s from the database", async (message, code, status) => {
    rpcResult(rpcError(message, code));
    const response = await closeRoute.POST(
      jsonRequest("POST", { reasonCode: "EMERGENCY" }),
    );
    expect(response.status).toBe(status);
  });

  it("reopens and reports conflicts", async () => {
    rpcResult({ data: settingsRow() });
    let response = await reopenRoute.POST();
    expect(response.status).toBe(200);
    expect(mocks.rpc).toHaveBeenCalledWith("admin_reopen_restaurant");
    expect((await response.json()).data.status.code).toBe("OPEN");

    rpcResult(rpcError("NOT_TEMPORARILY_CLOSED"));
    response = await reopenRoute.POST();
    expect(response.status).toBe(409);
    expect((await response.json()).error.code).toBe("NOT_TEMPORARILY_CLOSED");
  });

  it("hides unexpected database errors", async () => {
    rpcResult(rpcError("boom", "XX000"));
    const response = await reopenRoute.POST();
    expect(response.status).toBe(500);
    expect((await response.json()).error.code).toBe("INTERNAL_ERROR");
  });
});

describe("operating hours actions", () => {
  it("saves hours and refreshes the page", async () => {
    rpcResult({ data: settingsRow() });
    const state = await updateOperatingHoursAction(
      { status: "idle" },
      form(DAY_SCHEDULE),
    );
    expect(state).toEqual({
      status: "success",
      message: "Jam operasional berhasil disimpan.",
    });
    expect(mocks.refresh).toHaveBeenCalled();
  });

  it("returns validation and conflict messages", async () => {
    expect(
      await temporarilyCloseAction(
        { status: "idle" },
        form({ reasonCode: "OTHER", reasonOther: "" }),
      ),
    ).toEqual({
      status: "error",
      message: "Tuliskan alasan untuk pilihan Lainnya.",
    });

    rpcResult(rpcError("NOT_TEMPORARILY_CLOSED"));
    expect(await reopenAction()).toEqual({
      status: "error",
      message: "Restoran tidak sedang tutup sementara.",
    });
    expect(mocks.refresh).not.toHaveBeenCalled();
  });

  it("rejects non-Admin callers", async () => {
    mocks.authorizeStaffRequest.mockResolvedValue(FORBIDDEN);
    expect(await reopenAction()).toEqual({
      status: "error",
      message: "Anda tidak memiliki akses.",
    });
    expect(mocks.rpc).not.toHaveBeenCalled();
  });
});
