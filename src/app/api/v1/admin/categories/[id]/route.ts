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
import {
  categoryIdSchema,
  updateCategorySchema,
} from "@/modules/catalog/schemas";
import { deleteCategory, updateCategory } from "@/modules/catalog/service";

export async function PATCH(
  request: NextRequest,
  ctx: RouteContext<"/api/v1/admin/categories/[id]">,
) {
  const authorization = await authorizeStaffRequest(ADMIN_ONLY);
  if (!authorization.ok) return authorizationErrorResponse(authorization);

  const id = categoryIdSchema.safeParse((await ctx.params).id);
  if (!id.success) return validationErrorResponse("ID kategori tidak valid.");

  const parsed = updateCategorySchema.safeParse(await readJsonBody(request));
  if (!parsed.success) {
    return validationErrorResponse(
      firstIssue(parsed.error.issues, "Data kategori tidak valid."),
    );
  }

  try {
    const category = await updateCategory(
      await createCatalogServiceContext(),
      id.data,
      parsed.data,
    );
    return jsonSuccess("Kategori berhasil diperbarui.", category);
  } catch (error) {
    return catalogErrorResponse(error);
  }
}

export async function DELETE(
  _request: NextRequest,
  ctx: RouteContext<"/api/v1/admin/categories/[id]">,
) {
  const authorization = await authorizeStaffRequest(ADMIN_ONLY);
  if (!authorization.ok) return authorizationErrorResponse(authorization);

  const id = categoryIdSchema.safeParse((await ctx.params).id);
  if (!id.success) return validationErrorResponse("ID kategori tidak valid.");

  try {
    await deleteCategory(await createCatalogServiceContext(), id.data);
    return jsonSuccess("Kategori berhasil dihapus.", { id: id.data });
  } catch (error) {
    return catalogErrorResponse(error);
  }
}
