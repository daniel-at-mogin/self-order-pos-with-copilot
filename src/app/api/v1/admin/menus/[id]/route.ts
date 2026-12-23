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
import { menuIdSchema, updateMenuSchema } from "@/modules/catalog/schemas";
import { deleteMenu, getMenu, updateMenu } from "@/modules/catalog/service";

export async function GET(
  _request: NextRequest,
  ctx: RouteContext<"/api/v1/admin/menus/[id]">,
) {
  const authorization = await authorizeStaffRequest(ADMIN_ONLY);
  if (!authorization.ok) return authorizationErrorResponse(authorization);

  const id = menuIdSchema.safeParse((await ctx.params).id);
  if (!id.success) return validationErrorResponse("ID menu tidak valid.");

  try {
    const menu = await getMenu(await createCatalogServiceContext(), id.data);
    return jsonSuccess("Menu berhasil dimuat.", menu);
  } catch (error) {
    return catalogErrorResponse(error);
  }
}

export async function PATCH(
  request: NextRequest,
  ctx: RouteContext<"/api/v1/admin/menus/[id]">,
) {
  const authorization = await authorizeStaffRequest(ADMIN_ONLY);
  if (!authorization.ok) return authorizationErrorResponse(authorization);

  const id = menuIdSchema.safeParse((await ctx.params).id);
  if (!id.success) return validationErrorResponse("ID menu tidak valid.");

  const parsed = updateMenuSchema.safeParse(await readJsonBody(request));
  if (!parsed.success) {
    return validationErrorResponse(
      firstIssue(parsed.error.issues, "Data menu tidak valid."),
    );
  }

  try {
    const menu = await updateMenu(
      await createCatalogServiceContext(),
      id.data,
      parsed.data,
    );
    return jsonSuccess("Menu berhasil diperbarui.", menu);
  } catch (error) {
    return catalogErrorResponse(error);
  }
}

export async function DELETE(
  _request: NextRequest,
  ctx: RouteContext<"/api/v1/admin/menus/[id]">,
) {
  const authorization = await authorizeStaffRequest(ADMIN_ONLY);
  if (!authorization.ok) return authorizationErrorResponse(authorization);

  const id = menuIdSchema.safeParse((await ctx.params).id);
  if (!id.success) return validationErrorResponse("ID menu tidak valid.");

  try {
    await deleteMenu(await createCatalogServiceContext(), id.data);
    return jsonSuccess("Menu berhasil dihapus.", { id: id.data });
  } catch (error) {
    return catalogErrorResponse(error);
  }
}
