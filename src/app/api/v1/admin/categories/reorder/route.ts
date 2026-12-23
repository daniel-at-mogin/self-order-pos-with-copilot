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
import { reorderCategoriesSchema } from "@/modules/catalog/schemas";
import { listCategories, reorderCategories } from "@/modules/catalog/service";

export async function PATCH(request: Request) {
  const authorization = await authorizeStaffRequest(ADMIN_ONLY);
  if (!authorization.ok) return authorizationErrorResponse(authorization);

  const parsed = reorderCategoriesSchema.safeParse(await readJsonBody(request));
  if (!parsed.success) {
    return validationErrorResponse(
      firstIssue(parsed.error.issues, "Urutan kategori tidak valid."),
    );
  }

  try {
    const context = await createCatalogServiceContext();
    await reorderCategories(context, parsed.data.ids);
    return jsonSuccess(
      "Urutan kategori berhasil disimpan.",
      await listCategories(context),
    );
  } catch (error) {
    return catalogErrorResponse(error);
  }
}
