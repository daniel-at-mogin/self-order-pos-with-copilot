// @vitest-environment node
import { PDFDocument } from "pdf-lib";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  authorizeStaffRequest: vi.fn(),
  refresh: vi.fn(),
  rpc: vi.fn(),
  rows: [] as Array<Record<string, unknown>>,
}));

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ io: async () => {}, refresh: mocks.refresh }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: async () => ({
    rpc: mocks.rpc,
    from: () => ({
      select: () => ({
        order: async () => ({ data: mocks.rows, error: null }),
        eq: (_column: string, id: string) => ({
          maybeSingle: async () => ({
            data: mocks.rows.find((row) => row.id === id) ?? null,
            error: null,
          }),
        }),
      }),
    }),
  }),
}));
vi.mock("@/lib/auth/authorization", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/auth/authorization")>()),
  authorizeStaffRequest: mocks.authorizeStaffRequest,
}));

const { getAppBaseUrl } = await import("@/lib/env.server");
const { buildTableOrderUrl, formatTableLabel, tableQrFileName } =
  await import("@/modules/tables/format");
const { createTableSchema, parseTableNumberField, updateTableSchema } =
  await import("@/modules/tables/schemas");
const { buildTableQrPdf, generateTableQrPng } =
  await import("@/modules/tables/qr");
const tablesRoute = await import("@/app/api/v1/admin/tables/route");
const tableRoute = await import("@/app/api/v1/admin/tables/[id]/route");
const qrRoute = await import("@/app/api/v1/admin/tables/[id]/qr/route");
const pdfRoute = await import("@/app/api/v1/admin/tables/qr-pdf/route");
const { createTableAction, updateTableAction } =
  await import("@/app/admin/tables/actions");

const BASE_URL = "https://pos.example.com";
const ACTIVE_ID = "11111111-1111-4111-8111-111111111111";
const INACTIVE_ID = "22222222-2222-4222-8222-222222222222";

function row(id: string, tableNumber: number, isActive: boolean) {
  return {
    id,
    table_code: `c0de0000-0000-4000-8000-00000000000${tableNumber % 10}`,
    table_number: tableNumber,
    is_active: isActive,
    created_at: "2026-12-23T04:00:00Z",
    updated_at: "2026-12-23T04:00:00Z",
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
const UNAUTHENTICATED = {
  ok: false,
  httpStatus: 401,
  code: "UNAUTHENTICATED",
  message: "Silakan masuk terlebih dahulu.",
};

function rpcResult(result: { data?: unknown; error?: unknown }) {
  mocks.rpc.mockReturnValue({
    single: async () => ({ data: null, error: null, ...result }),
  });
}

function jsonRequest(method: string, body: unknown) {
  return new Request("http://localhost/api/v1/admin/tables", {
    method,
    headers: { "Content-Type": "application/json" },
    body: typeof body === "string" ? body : JSON.stringify(body),
  }) as never;
}

const ctx = (id: string) => ({ params: Promise.resolve({ id }) }) as never;

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://127.0.0.1:54321");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "synthetic-public-key");
  vi.stubEnv("APP_BASE_URL", `${BASE_URL}/`);
  mocks.rows = [row(ACTIVE_ID, 1, true), row(INACTIVE_ID, 12, false)];
  mocks.authorizeStaffRequest.mockResolvedValue(ADMIN);
});

afterEach(() => vi.unstubAllEnvs());

describe("table formatting", () => {
  it("pads labels and file names to at least two digits", () => {
    expect(formatTableLabel(1)).toBe("Meja 01");
    expect(formatTableLabel(12)).toBe("Meja 12");
    expect(formatTableLabel(105)).toBe("Meja 105");
    expect(tableQrFileName(7)).toBe("qr-meja-07.png");
  });

  it("builds the permanent order URL from the table code", () => {
    expect(buildTableOrderUrl(`${BASE_URL}//`, "abc")).toBe(
      `${BASE_URL}/order/abc`,
    );
  });
});

describe("APP_BASE_URL", () => {
  it("normalizes a trailing slash", () => {
    expect(getAppBaseUrl()).toBe(BASE_URL);
  });

  it.each([undefined, "not-a-url", "ftp://pos.example.com"])(
    "rejects %s without echoing the value",
    (value) => {
      vi.stubEnv("APP_BASE_URL", value);
      expect(getAppBaseUrl).toThrow(
        /^Invalid server environment: APP_BASE_URL$/,
      );
    },
  );
});

describe("table schemas", () => {
  it.each([1, 999])("accepts table number %s", (tableNumber) => {
    expect(createTableSchema.safeParse({ tableNumber }).success).toBe(true);
  });

  it.each([0, 1000, 1.5, Number.NaN, "5", undefined])(
    "rejects table number %s",
    (tableNumber) => {
      expect(createTableSchema.safeParse({ tableNumber }).success).toBe(false);
    },
  );

  it("rejects unknown fields so table_code cannot be supplied", () => {
    expect(
      createTableSchema.safeParse({ tableNumber: 3, tableCode: "x" }).success,
    ).toBe(false);
    expect(updateTableSchema.safeParse({ tableCode: "x" }).success).toBe(false);
  });

  it("requires at least one field on update", () => {
    expect(updateTableSchema.safeParse({}).success).toBe(false);
    expect(updateTableSchema.safeParse({ isActive: false }).success).toBe(true);
  });

  it("parses form numbers strictly", () => {
    expect(parseTableNumberField(" 7 ")).toBe(7);
    expect(parseTableNumberField("")).toBeUndefined();
    expect(parseTableNumberField("7e1")).toBeNaN();
  });
});

describe("QR and PDF generation", () => {
  it("produces a PNG", async () => {
    const png = await generateTableQrPng(`${BASE_URL}/order/abc`);
    expect([...png.subarray(0, 4)]).toEqual([0x89, 0x50, 0x4e, 0x47]);
  });

  it("renders one A4 page per table", async () => {
    const bytes = await buildTableQrPdf([
      { tableNumber: 1, orderUrl: `${BASE_URL}/order/a` },
      { tableNumber: 2, orderUrl: `${BASE_URL}/order/b` },
    ]);
    const pdf = await PDFDocument.load(bytes);
    expect(pdf.getPageCount()).toBe(2);
    expect(pdf.getPage(0).getSize()).toEqual({ width: 595.28, height: 841.89 });
  });
});

describe("Admin table routes", () => {
  it.each([
    ["list", () => tablesRoute.GET()],
    ["create", () => tablesRoute.POST(jsonRequest("POST", { tableNumber: 3 }))],
    [
      "update",
      () =>
        tableRoute.PATCH(
          jsonRequest("PATCH", { isActive: false }),
          ctx(ACTIVE_ID),
        ),
    ],
    ["qr", () => qrRoute.GET(jsonRequest("GET", undefined), ctx(ACTIVE_ID))],
    ["pdf", () => pdfRoute.GET()],
  ])("rejects Staff on %s without touching data", async (_name, call) => {
    mocks.authorizeStaffRequest.mockResolvedValue(FORBIDDEN);
    const response = await call();
    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({
      error: { code: "FORBIDDEN", message: "Anda tidak memiliki akses." },
    });
    expect(mocks.rpc).not.toHaveBeenCalled();
  });

  it("rejects signed-out callers with 401", async () => {
    mocks.authorizeStaffRequest.mockResolvedValue(UNAUTHENTICATED);
    expect((await tablesRoute.GET()).status).toBe(401);
  });

  it("lists tables with labels and permanent QR URLs", async () => {
    const response = await tablesRoute.GET();
    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
    const body = await response.json();
    expect(body.status).toBe("success");
    expect(body.data[0]).toMatchObject({
      id: ACTIVE_ID,
      label: "Meja 01",
      isActive: true,
      orderUrl: `${BASE_URL}/order/${row(ACTIVE_ID, 1, true).table_code}`,
    });
  });

  it("creates a table through the RPC", async () => {
    rpcResult({ data: row(ACTIVE_ID, 3, true) });
    const response = await tablesRoute.POST(
      jsonRequest("POST", { tableNumber: 3 }),
    );
    expect(response.status).toBe(201);
    expect((await response.json()).data.label).toBe("Meja 03");
    expect(mocks.rpc).toHaveBeenCalledWith("admin_create_dining_table", {
      p_table_number: 3,
    });
  });

  it.each([
    ["malformed JSON", "{"],
    ["out of range", { tableNumber: 1000 }],
  ])("returns 422 for %s without calling the RPC", async (_name, body) => {
    const response = await tablesRoute.POST(jsonRequest("POST", body));
    expect(response.status).toBe(422);
    expect((await response.json()).error.code).toBe("VALIDATION_ERROR");
    expect(mocks.rpc).not.toHaveBeenCalled();
  });

  it("maps a used or retired number to 409", async () => {
    rpcResult({
      error: { code: "23505", message: "TABLE_NUMBER_UNAVAILABLE" },
    });
    const response = await tablesRoute.POST(
      jsonRequest("POST", { tableNumber: 1 }),
    );
    expect(response.status).toBe(409);
    expect((await response.json()).error.code).toBe("TABLE_NUMBER_UNAVAILABLE");
  });

  it("sends only provided fields on update", async () => {
    rpcResult({ data: row(ACTIVE_ID, 1, false) });
    const response = await tableRoute.PATCH(
      jsonRequest("PATCH", { isActive: false }),
      ctx(ACTIVE_ID),
    );
    expect(response.status).toBe(200);
    expect(mocks.rpc).toHaveBeenCalledWith("admin_update_dining_table", {
      p_id: ACTIVE_ID,
      p_is_active: false,
    });
  });

  it("validates the table id and maps a missing table to 404", async () => {
    const invalid = await tableRoute.PATCH(
      jsonRequest("PATCH", { isActive: false }),
      ctx("qr-pdf"),
    );
    expect(invalid.status).toBe(422);

    rpcResult({ error: { code: "P0002", message: "TABLE_NOT_FOUND" } });
    const missing = await tableRoute.PATCH(
      jsonRequest("PATCH", { tableNumber: 4 }),
      ctx(ACTIVE_ID),
    );
    expect(missing.status).toBe(404);
  });

  it("downloads a PNG QR for an active table only", async () => {
    const ok = await qrRoute.GET(jsonRequest("GET", undefined), ctx(ACTIVE_ID));
    expect(ok.status).toBe(200);
    expect(ok.headers.get("Content-Type")).toBe("image/png");
    expect(ok.headers.get("Content-Disposition")).toBe(
      'attachment; filename="qr-meja-01.png"',
    );

    const inactive = await qrRoute.GET(
      jsonRequest("GET", undefined),
      ctx(INACTIVE_ID),
    );
    expect(inactive.status).toBe(409);
    expect((await inactive.json()).error.code).toBe("TABLE_INACTIVE");
  });

  it("builds the PDF from active tables only", async () => {
    mocks.rows = [
      row(ACTIVE_ID, 1, true),
      row(INACTIVE_ID, 12, false),
      row("33333333-3333-4333-8333-333333333333", 5, true),
    ];
    const response = await pdfRoute.GET();
    expect(response.headers.get("Content-Type")).toBe("application/pdf");
    const pdf = await PDFDocument.load(await response.arrayBuffer());
    expect(pdf.getPageCount()).toBe(2);
  });

  it("returns 409 when no table is active", async () => {
    mocks.rows = [row(INACTIVE_ID, 12, false)];
    const response = await pdfRoute.GET();
    expect(response.status).toBe(409);
    expect((await response.json()).error.code).toBe("NO_ACTIVE_TABLES");
  });
});

describe("table Server Actions", () => {
  function form(fields: Record<string, string>) {
    const data = new FormData();
    for (const [key, value] of Object.entries(fields)) data.set(key, value);
    return data;
  }

  it("creates a table and refreshes the page", async () => {
    rpcResult({ data: row(ACTIVE_ID, 4, true) });
    await expect(
      createTableAction({ status: "idle" }, form({ tableNumber: "4" })),
    ).resolves.toEqual({
      status: "success",
      message: "Meja 04 berhasil ditambahkan.",
    });
    expect(mocks.refresh).toHaveBeenCalledOnce();
  });

  it("rejects Staff before calling the RPC", async () => {
    mocks.authorizeStaffRequest.mockResolvedValue(FORBIDDEN);
    await expect(
      updateTableAction(
        { status: "idle" },
        form({ id: ACTIVE_ID, isActive: "false" }),
      ),
    ).resolves.toEqual({
      status: "error",
      message: "Anda tidak memiliki akses.",
    });
    expect(mocks.rpc).not.toHaveBeenCalled();
  });

  it("surfaces the retired-number conflict message", async () => {
    rpcResult({
      error: { code: "23505", message: "TABLE_NUMBER_UNAVAILABLE" },
    });
    await expect(
      updateTableAction(
        { status: "idle" },
        form({ id: ACTIVE_ID, tableNumber: "1" }),
      ),
    ).resolves.toEqual({
      status: "error",
      message: "Nomor meja sudah atau pernah digunakan. Pilih nomor lain.",
    });
    expect(mocks.refresh).not.toHaveBeenCalled();
  });
});
