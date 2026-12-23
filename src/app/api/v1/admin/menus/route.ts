import type { NextRequest } from "next/server";
import {
  ADMIN_ONLY,
  authorizationErrorResponse,
  authorizeStaffRequest,
} from "@/lib/auth/authorization";
import {
  catalogErrorResponse,
  createCatalogServiceContext,
  firstIssue,
  jsonSuccess,
  readJsonBody,
  validationErrorResponse,
} from "@/modules/catalog/http";
import { categoryIdSchema, createMenuSchema } from "@/modules/catalog/schemas";
import { createMenu, listMenus } from "@/modules/catalog/service";

export async function GET(request: NextRequest) {
  const authorization = await authorizeStaffRequest(ADMIN_ONLY);
  if (!authorization.ok) return authorizationErrorResponse(authorization);

  const rawCategoryId = request.nextUrl.searchParams.get("categoryId");
  let categoryId: string | undefined;
  if (rawCategoryId !== null) {
    const parsed = categoryIdSchema.safeParse(rawCategoryId);
    if (!parsed.success) {
      return validationErrorResponse("ID kategori tidak valid.");
    }
    categoryId = parsed.data;
  }

  try {
    const menus = await listMenus(
      await createCatalogServiceContext(),
      categoryId,
    );
    return jsonSuccess("Daftar menu berhasil dimuat.", menus);
  } catch (error) {
    return catalogErrorResponse(error);
  }
}

export async function POST(request: Request) {
  const authorization = await authorizeStaffRequest(ADMIN_ONLY);
  if (!authorization.ok) return authorizationErrorResponse(authorization);

  const parsed = createMenuSchema.safeParse(await readJsonBody(request));
  if (!parsed.success) {
    return validationErrorResponse(
      firstIssue(parsed.error.issues, "Data menu tidak valid."),
    );
  }

  try {
    const menu = await createMenu(
      await createCatalogServiceContext(),
      parsed.data,
    );
    return jsonSuccess("Menu berhasil ditambahkan.", menu, 201);
  } catch (error) {
    return catalogErrorResponse(error);
  }
}
