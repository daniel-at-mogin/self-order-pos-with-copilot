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
import { reorderMenusSchema } from "@/modules/catalog/schemas";
import { listMenus, reorderMenus } from "@/modules/catalog/service";

export async function PATCH(request: Request) {
  const authorization = await authorizeStaffRequest(ADMIN_ONLY);
  if (!authorization.ok) return authorizationErrorResponse(authorization);

  const parsed = reorderMenusSchema.safeParse(await readJsonBody(request));
  if (!parsed.success) {
    return validationErrorResponse(
      firstIssue(parsed.error.issues, "Urutan menu tidak valid."),
    );
  }

  try {
    const context = await createCatalogServiceContext();
    await reorderMenus(context, parsed.data.categoryId, parsed.data.ids);
    return jsonSuccess(
      "Urutan menu berhasil disimpan.",
      await listMenus(context, parsed.data.categoryId),
    );
  } catch (error) {
    return catalogErrorResponse(error);
  }
}
