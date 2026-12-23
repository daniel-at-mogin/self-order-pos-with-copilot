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
import { createCategorySchema } from "@/modules/catalog/schemas";
import { createCategory, listCategories } from "@/modules/catalog/service";

export async function GET() {
  const authorization = await authorizeStaffRequest(ADMIN_ONLY);
  if (!authorization.ok) return authorizationErrorResponse(authorization);

  try {
    const categories = await listCategories(
      await createCatalogServiceContext(),
    );
    return jsonSuccess("Daftar kategori berhasil dimuat.", categories);
  } catch (error) {
    return catalogErrorResponse(error);
  }
}

export async function POST(request: Request) {
  const authorization = await authorizeStaffRequest(ADMIN_ONLY);
  if (!authorization.ok) return authorizationErrorResponse(authorization);

  const parsed = createCategorySchema.safeParse(await readJsonBody(request));
  if (!parsed.success) {
    return validationErrorResponse(
      firstIssue(parsed.error.issues, "Data kategori tidak valid."),
    );
  }

  try {
    const category = await createCategory(
      await createCatalogServiceContext(),
      parsed.data,
    );
    return jsonSuccess("Kategori berhasil ditambahkan.", category, 201);
  } catch (error) {
    return catalogErrorResponse(error);
  }
}
