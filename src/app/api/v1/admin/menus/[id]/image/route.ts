import type { NextRequest } from "next/server";
import {
  ADMIN_ONLY,
  authorizationErrorResponse,
  authorizeStaffRequest,
} from "@/lib/auth/authorization";
import {
  catalogErrorResponse,
  createCatalogServiceContext,
  jsonSuccess,
  validationErrorResponse,
} from "@/modules/catalog/http";
import { menuIdSchema } from "@/modules/catalog/schemas";
import { removeMenuImage } from "@/modules/catalog/service";

export async function DELETE(
  _request: NextRequest,
  ctx: RouteContext<"/api/v1/admin/menus/[id]/image">,
) {
  const authorization = await authorizeStaffRequest(ADMIN_ONLY);
  if (!authorization.ok) return authorizationErrorResponse(authorization);

  const id = menuIdSchema.safeParse((await ctx.params).id);
  if (!id.success) return validationErrorResponse("ID menu tidak valid.");

  try {
    const menu = await removeMenuImage(
      await createCatalogServiceContext(),
      id.data,
    );
    return jsonSuccess("Foto menu berhasil dihapus.", menu);
  } catch (error) {
    return catalogErrorResponse(error);
  }
}
