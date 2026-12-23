// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type Result = { data?: unknown; error?: unknown; count?: number };

const mocks = vi.hoisted(() => ({
  authorizeStaffRequest: vi.fn(),
  refresh: vi.fn(),
  redirect: vi.fn(),
  rpc: vi.fn(),
  upload: vi.fn(),
  remove: vi.fn(),
  query: { data: [] as unknown, error: null as unknown, count: 0 },
}));

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ io: async () => {}, refresh: mocks.refresh }));
vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: async () => {
    const builder: Record<string, unknown> = {
      select: () => builder,
      eq: () => builder,
      order: () => builder,
      maybeSingle: async () => {
        const rows = mocks.query.data as unknown[];
        return { data: rows[0] ?? null, error: mocks.query.error };
      },
      then: (resolve: (value: unknown) => unknown) => resolve(mocks.query),
    };
    return {
      rpc: mocks.rpc,
      from: () => builder,
      storage: {
        from: () => ({
          upload: mocks.upload,
          remove: mocks.remove,
          getPublicUrl: (path: string) => ({
            data: {
              publicUrl: `http://127.0.0.1:54321/storage/v1/object/public/menu-images/${path}`,
            },
          }),
        }),
      },
    };
  },
}));
vi.mock("@/lib/auth/authorization", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/auth/authorization")>()),
  authorizeStaffRequest: mocks.authorizeStaffRequest,
}));

const schemas = await import("@/modules/catalog/schemas");
const { checkMenuImage, detectImageType, MENU_IMAGE_MAX_BYTES } =
  await import("@/modules/catalog/image");
const { formatRupiah } = await import("@/modules/catalog/format");
const { mapCatalogRpcError, CatalogServiceError } =
  await import("@/modules/catalog/service");
const categoriesRoute = await import("@/app/api/v1/admin/categories/route");
const categoryRoute = await import("@/app/api/v1/admin/categories/[id]/route");
const categoryReorderRoute =
  await import("@/app/api/v1/admin/categories/reorder/route");
const menusRoute = await import("@/app/api/v1/admin/menus/route");
const menuRoute = await import("@/app/api/v1/admin/menus/[id]/route");
const menuReorderRoute = await import("@/app/api/v1/admin/menus/reorder/route");
const imageRoute = await import("@/app/api/v1/admin/menus/image/route");
const menuImageRoute =
  await import("@/app/api/v1/admin/menus/[id]/image/route");
const actions = await import("@/app/admin/menus/actions");

const CATEGORY_ID = "11111111-1111-4111-8111-111111111111";
const MENU_ID = "22222222-2222-4222-8222-222222222222";
const OLD_PATH = `menus/${MENU_ID}/33333333-3333-4333-8333-333333333333.png`;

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

const categoryRow = {
  id: CATEGORY_ID,
  name: "Makanan",
  sort_order: 1,
  is_active: true,
  created_at: "2026-12-23T04:00:00Z",
  updated_at: "2026-12-23T04:00:00Z",
};

const menuRow = {
  id: MENU_ID,
  category_id: CATEGORY_ID,
  name: "Nasi Goreng",
  description: null,
  price: 25000,
  image_path: null as string | null,
  is_active: true,
  sort_order: 1,
  created_at: "2026-12-23T04:00:00Z",
  updated_at: "2026-12-23T04:00:00Z",
};

/** Supports both `await rpc(...)` and `await rpc(...).single()`. */
function rpcReturns(...results: Result[]) {
  for (const result of results) {
    const value = { data: null, error: null, ...result };
    mocks.rpc.mockReturnValueOnce({
      single: async () => value,
      then: (resolve: (v: unknown) => unknown) => resolve(value),
    });
  }
}

const rpcError = (message: string, code = "P0001") => ({
  error: { message, code, details: "", hint: "" },
});

function jsonRequest(method: string, body: unknown, url = "/api/v1/admin") {
  return new Request(`http://localhost${url}`, {
    method,
    headers: { "Content-Type": "application/json" },
    body: typeof body === "string" ? body : JSON.stringify(body),
  }) as never;
}

const ctx = (id: string) => ({ params: Promise.resolve({ id }) }) as never;

const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0]);
const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0]);
const WEBP = new Uint8Array([
  0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50,
]);

function imageRequest(bytes: Uint8Array, type: string, menuId = MENU_ID) {
  const form = new FormData();
  form.set("menuId", menuId);
  form.set(
    "file",
    new File([bytes as Uint8Array<ArrayBuffer>], "photo", { type }),
  );
  return new Request("http://localhost/api/v1/admin/menus/image", {
    method: "POST",
    body: form,
  });
}

async function body(response: Response) {
  const json = (await response.json()) as {
    error?: { code: string; message: string };
  };
  return json.error ?? {};
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.rpc.mockReset();
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
  mocks.authorizeStaffRequest.mockResolvedValue(ADMIN);
  mocks.query = { data: [], error: null, count: 0 };
  mocks.upload.mockResolvedValue({ data: {}, error: null });
  mocks.remove.mockResolvedValue({ data: [], error: null });
});

afterEach(() => vi.unstubAllEnvs());

describe("catalog schemas", () => {
  it("trims category names and enforces 1-50 characters", () => {
    expect(schemas.createCategorySchema.parse({ name: "  Minuman " })).toEqual({
      name: "Minuman",
    });
    expect(
      schemas.createCategorySchema.safeParse({ name: "   " }).success,
    ).toBe(false);
    expect(
      schemas.createCategorySchema.safeParse({ name: "a".repeat(51) }).success,
    ).toBe(false);
  });

  it("requires at least one category change", () => {
    expect(schemas.updateCategorySchema.safeParse({}).success).toBe(false);
    expect(
      schemas.updateCategorySchema.safeParse({ isActive: false }).success,
    ).toBe(true);
  });

  it.each([0, 100_000_000, 1.5])("rejects menu price %s", (price) => {
    expect(
      schemas.createMenuSchema.safeParse({
        categoryId: CATEGORY_ID,
        name: "Teh",
        price,
      }).success,
    ).toBe(false);
  });

  it("accepts boundary prices and limits descriptions to 500 characters", () => {
    for (const price of [1, 99_999_999]) {
      expect(
        schemas.createMenuSchema.safeParse({
          categoryId: CATEGORY_ID,
          name: "Teh",
          price,
        }).success,
      ).toBe(true);
    }
    expect(
      schemas.updateMenuSchema.safeParse({ description: "d".repeat(501) })
        .success,
    ).toBe(false);
    expect(schemas.updateMenuSchema.parse({ description: "  " })).toEqual({
      description: "",
    });
  });

  it("rejects duplicate ids when reordering", () => {
    expect(
      schemas.reorderCategoriesSchema.safeParse({
        ids: [CATEGORY_ID, CATEGORY_ID],
      }).success,
    ).toBe(false);
  });

  it("parses Rupiah form values", () => {
    expect(schemas.parsePriceField("25.000")).toBe(25000);
    expect(schemas.parsePriceField(" 15000 ")).toBe(15000);
    expect(schemas.parsePriceField("")).toBeUndefined();
    expect(schemas.parsePriceField("12,5")).toBeNaN();
  });

  it("formats prices as Rupiah without decimals", () => {
    expect(formatRupiah(25000).replace(/\s/g, " ")).toBe("Rp 25.000");
  });
});

describe("menu image checks", () => {
  it("detects JPEG, PNG, and WebP signatures", () => {
    expect(detectImageType(JPEG)).toBe("image/jpeg");
    expect(detectImageType(PNG)).toBe("image/png");
    expect(detectImageType(WEBP)).toBe("image/webp");
    expect(detectImageType(new TextEncoder().encode("<svg/>"))).toBeNull();
  });

  it("rejects a declared type that does not match the signature", () => {
    expect(checkMenuImage("image/jpeg", PNG)).toEqual({
      ok: false,
      code: "UNSUPPORTED_IMAGE_TYPE",
    });
  });

  it("rejects files above 2 MB", () => {
    const big = new Uint8Array(MENU_IMAGE_MAX_BYTES + 1);
    big.set(PNG);
    expect(checkMenuImage("image/png", big)).toEqual({
      ok: false,
      code: "IMAGE_TOO_LARGE",
    });
  });
});

describe("catalog RPC error mapping", () => {
  it.each([
    ["CATEGORY_NAME_TAKEN", 409],
    ["CATEGORY_HAS_MENUS", 409],
    ["CATEGORY_HAS_HISTORY", 409],
    ["MENU_HAS_HISTORY", 409],
    ["REORDER_MISMATCH", 409],
    ["CATEGORY_NOT_FOUND", 404],
    ["MENU_NOT_FOUND", 404],
    ["VALIDATION_ERROR", 422],
    ["FORBIDDEN", 403],
  ])("maps %s to HTTP %s", (code, status) => {
    const error = mapCatalogRpcError(rpcError(code).error as never);
    expect(error).toBeInstanceOf(CatalogServiceError);
    expect((error as InstanceType<typeof CatalogServiceError>).httpStatus).toBe(
      status,
    );
  });

  it("hides unknown database errors", () => {
    const error = mapCatalogRpcError(
      rpcError('relation "x" does not exist', "42P01").error as never,
    );
    expect(error).not.toBeInstanceOf(CatalogServiceError);
    expect(error.message).toBe("Catalog operation failed");
  });
});

describe("category routes", () => {
  it.each([
    [UNAUTHENTICATED, 401],
    [FORBIDDEN, 403],
  ])("rejects unauthorized callers", async (result, status) => {
    mocks.authorizeStaffRequest.mockResolvedValue(result);
    const response = await categoriesRoute.GET();
    expect(response.status).toBe(status);
    expect(mocks.rpc).not.toHaveBeenCalled();
  });

  it("lists categories with menu counts and no-store caching", async () => {
    mocks.query.data = [{ ...categoryRow, menus: [{ count: 3 }] }];
    const response = await categoriesRoute.GET();
    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
    expect(await response.json()).toMatchObject({
      data: [{ id: CATEGORY_ID, name: "Makanan", menuCount: 3 }],
    });
  });

  it("creates a category with a trimmed name", async () => {
    rpcReturns({ data: categoryRow });
    const response = await categoriesRoute.POST(
      jsonRequest("POST", { name: " Makanan " }),
    );
    expect(response.status).toBe(201);
    expect(mocks.rpc).toHaveBeenCalledWith("admin_create_category", {
      p_name: "Makanan",
    });
  });

  it("rejects invalid input before calling the database", async () => {
    const response = await categoriesRoute.POST(jsonRequest("POST", "{"));
    expect(response.status).toBe(422);
    expect(mocks.rpc).not.toHaveBeenCalled();
  });

  it("maps a duplicate name to 409", async () => {
    rpcReturns(rpcError("CATEGORY_NAME_TAKEN", "23505"));
    const response = await categoriesRoute.POST(
      jsonRequest("POST", { name: "makanan" }),
    );
    expect(response.status).toBe(409);
    expect(await body(response)).toMatchObject({ code: "CATEGORY_NAME_TAKEN" });
  });

  it("updates only the fields sent", async () => {
    rpcReturns({ data: { ...categoryRow, is_active: false } });
    const response = await categoryRoute.PATCH(
      jsonRequest("PATCH", { isActive: false }),
      ctx(CATEGORY_ID),
    );
    expect(response.status).toBe(200);
    expect(mocks.rpc).toHaveBeenCalledWith("admin_update_category", {
      p_id: CATEGORY_ID,
      p_is_active: false,
    });
  });

  it("rejects an invalid category id", async () => {
    const response = await categoryRoute.PATCH(
      jsonRequest("PATCH", { name: "X" }),
      ctx("not-a-uuid"),
    );
    expect(response.status).toBe(422);
  });

  it.each([
    ["CATEGORY_HAS_MENUS", 409],
    ["CATEGORY_HAS_HISTORY", 409],
    ["CATEGORY_NOT_FOUND", 404],
  ])("maps delete failure %s", async (code, status) => {
    rpcReturns(rpcError(code));
    const response = await categoryRoute.DELETE(
      jsonRequest("DELETE", undefined),
      ctx(CATEGORY_ID),
    );
    expect(response.status).toBe(status);
    expect(await body(response)).toMatchObject({ code });
  });

  it("returns 409 when the reorder list is stale", async () => {
    rpcReturns(rpcError("REORDER_MISMATCH", "55000"));
    const response = await categoryReorderRoute.PATCH(
      jsonRequest("PATCH", { ids: [CATEGORY_ID] }),
    );
    expect(response.status).toBe(409);
  });
});

describe("menu routes", () => {
  it("rejects a non-uuid category filter", async () => {
    const request = new Request(
      "http://localhost/api/v1/admin/menus?categoryId=abc",
    );
    const response = await menusRoute.GET(
      Object.assign(request, { nextUrl: new URL(request.url) }) as never,
    );
    expect(response.status).toBe(422);
  });

  it("creates a menu and returns the DTO", async () => {
    rpcReturns({ data: menuRow });
    const response = await menusRoute.POST(
      jsonRequest("POST", {
        categoryId: CATEGORY_ID,
        name: "Nasi Goreng",
        price: 25000,
      }),
    );
    expect(response.status).toBe(201);
    expect(mocks.rpc).toHaveBeenCalledWith("admin_create_menu", {
      p_category_id: CATEGORY_ID,
      p_name: "Nasi Goreng",
      p_description: "",
      p_price: 25000,
    });
    expect(await response.json()).toMatchObject({
      data: { id: MENU_ID, price: 25000, imageUrl: null },
    });
  });

  it("rejects a client-supplied price of zero", async () => {
    const response = await menusRoute.POST(
      jsonRequest("POST", { categoryId: CATEGORY_ID, name: "X", price: 0 }),
    );
    expect(response.status).toBe(422);
    expect(mocks.rpc).not.toHaveBeenCalled();
  });

  it("rejects an empty update", async () => {
    const response = await menuRoute.PATCH(
      jsonRequest("PATCH", {}),
      ctx(MENU_ID),
    );
    expect(response.status).toBe(422);
  });

  it("returns 404 for an unknown menu", async () => {
    const response = await menuRoute.GET(
      jsonRequest("GET", undefined) as never,
      ctx(MENU_ID),
    );
    expect(response.status).toBe(404);
  });

  it("removes the stored photo after deleting a menu", async () => {
    rpcReturns({ data: OLD_PATH });
    const response = await menuRoute.DELETE(
      jsonRequest("DELETE", undefined),
      ctx(MENU_ID),
    );
    expect(response.status).toBe(200);
    expect(mocks.remove).toHaveBeenCalledWith([OLD_PATH]);
  });

  it("keeps a menu with order history", async () => {
    rpcReturns(rpcError("MENU_HAS_HISTORY", "23503"));
    const response = await menuRoute.DELETE(
      jsonRequest("DELETE", undefined),
      ctx(MENU_ID),
    );
    expect(response.status).toBe(409);
    expect(mocks.remove).not.toHaveBeenCalled();
  });

  it("saves menu order within a category", async () => {
    rpcReturns({});
    const response = await menuReorderRoute.PATCH(
      jsonRequest("PATCH", { categoryId: CATEGORY_ID, ids: [MENU_ID] }),
    );
    expect(response.status).toBe(200);
    expect(mocks.rpc).toHaveBeenCalledWith("admin_reorder_menus", {
      p_category_id: CATEGORY_ID,
      p_ids: [MENU_ID],
    });
  });
});

describe("menu image routes", () => {
  it("rejects Staff before reading the upload", async () => {
    mocks.authorizeStaffRequest.mockResolvedValue(FORBIDDEN);
    const response = await imageRoute.POST(imageRequest(PNG, "image/png"));
    expect(response.status).toBe(403);
    expect(mocks.upload).not.toHaveBeenCalled();
  });

  it("rejects a file whose content is not the declared image type", async () => {
    const response = await imageRoute.POST(
      imageRequest(new TextEncoder().encode("<svg/>"), "image/png"),
    );
    expect(response.status).toBe(422);
    expect(await body(response)).toMatchObject({
      code: "UNSUPPORTED_IMAGE_TYPE",
    });
    expect(mocks.upload).not.toHaveBeenCalled();
  });

  it("rejects files above 2 MB", async () => {
    const big = new Uint8Array(MENU_IMAGE_MAX_BYTES + 1);
    big.set(PNG);
    const response = await imageRoute.POST(imageRequest(big, "image/png"));
    expect(response.status).toBe(422);
    expect(await body(response)).toMatchObject({ code: "IMAGE_TOO_LARGE" });
  });

  it("uploads under the menu prefix and removes the replaced photo", async () => {
    rpcReturns({ data: OLD_PATH });
    mocks.query.data = [{ ...menuRow, image_path: "set" }];
    const response = await imageRoute.POST(imageRequest(WEBP, "image/webp"));

    expect(response.status).toBe(200);
    const [path, , options] = mocks.upload.mock.calls[0] as [
      string,
      unknown,
      Record<string, unknown>,
    ];
    expect(path).toMatch(new RegExp(`^menus/${MENU_ID}/[0-9a-f-]{36}\\.webp$`));
    expect(options).toMatchObject({ contentType: "image/webp", upsert: false });
    expect(mocks.rpc).toHaveBeenCalledWith("admin_set_menu_image", {
      p_id: MENU_ID,
      p_image_path: path,
    });
    expect(mocks.remove).toHaveBeenCalledWith([OLD_PATH]);
  });

  it("deletes the new object when the menu cannot be updated", async () => {
    rpcReturns(rpcError("MENU_NOT_FOUND", "P0002"));
    const response = await imageRoute.POST(imageRequest(JPEG, "image/jpeg"));
    expect(response.status).toBe(404);
    const [path] = mocks.upload.mock.calls[0] as [string];
    expect(mocks.remove).toHaveBeenCalledWith([path]);
  });

  it("removes a menu photo", async () => {
    rpcReturns({ data: OLD_PATH });
    mocks.query.data = [menuRow];
    const response = await menuImageRoute.DELETE(
      jsonRequest("DELETE", undefined),
      ctx(MENU_ID),
    );
    expect(response.status).toBe(200);
    expect(mocks.rpc).toHaveBeenCalledWith("admin_set_menu_image", {
      p_id: MENU_ID,
      p_image_path: null,
    });
    expect(mocks.remove).toHaveBeenCalledWith([OLD_PATH]);
  });
});

describe("catalog actions", () => {
  const idle = { status: "idle" } as const;

  function form(values: Record<string, string>) {
    const data = new FormData();
    for (const [key, value] of Object.entries(values)) data.set(key, value);
    return data;
  }

  it("returns the authorization message for Staff", async () => {
    mocks.authorizeStaffRequest.mockResolvedValue(FORBIDDEN);
    const state = await actions.createCategoryAction(
      idle,
      form({ name: "Minuman" }),
    );
    expect(state).toEqual({ status: "error", message: FORBIDDEN.message });
    expect(mocks.rpc).not.toHaveBeenCalled();
  });

  it("creates a menu from a formatted Rupiah price", async () => {
    rpcReturns({ data: menuRow });
    const state = await actions.createMenuAction(
      idle,
      form({
        categoryId: CATEGORY_ID,
        name: "Nasi Goreng",
        description: "",
        price: "25.000",
      }),
    );
    expect(state.status).toBe("success");
    expect(mocks.rpc).toHaveBeenCalledWith(
      "admin_create_menu",
      expect.objectContaining({ p_price: 25000 }),
    );
    expect(mocks.refresh).toHaveBeenCalled();
  });

  it("reports a blocked category deletion", async () => {
    rpcReturns(rpcError("CATEGORY_HAS_MENUS", "55000"));
    const state = await actions.deleteCategoryAction(
      idle,
      form({ id: CATEGORY_ID }),
    );
    expect(state).toMatchObject({ status: "error" });
    expect(state.status === "error" && state.message).toMatch(
      /masih memiliki menu/,
    );
  });

  it("returns to the category list after deleting from the detail page", async () => {
    rpcReturns({ data: null });
    await actions.deleteMenuAction(
      idle,
      form({ id: MENU_ID, returnToCategory: CATEGORY_ID }),
    );
    expect(mocks.redirect).toHaveBeenCalledWith(
      `/admin/menus?category=${CATEGORY_ID}`,
    );
  });

  it("reports a stale reorder", async () => {
    rpcReturns(rpcError("REORDER_MISMATCH", "55000"));
    const state = await actions.reorderMenusAction(CATEGORY_ID, [MENU_ID]);
    expect(state.status).toBe("error");
    expect(mocks.refresh).not.toHaveBeenCalled();
  });
});
