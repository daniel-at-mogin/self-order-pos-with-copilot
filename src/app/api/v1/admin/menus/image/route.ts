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
import { MENU_IMAGE_MAX_BYTES } from "@/modules/catalog/image";
import { menuIdSchema } from "@/modules/catalog/schemas";
import { catalogError, setMenuImage } from "@/modules/catalog/service";

// Multipart overhead allowance on top of the 2 MB image limit.
const MAX_REQUEST_BYTES = MENU_IMAGE_MAX_BYTES + 64 * 1024;

export async function POST(request: Request) {
  const authorization = await authorizeStaffRequest(ADMIN_ONLY);
  if (!authorization.ok) return authorizationErrorResponse(authorization);

  const declaredLength = Number(request.headers.get("content-length") ?? "0");
  if (declaredLength > MAX_REQUEST_BYTES) {
    return catalogErrorResponse(catalogError("IMAGE_TOO_LARGE"));
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return validationErrorResponse("Data foto tidak valid.");
  }

  const menuId = menuIdSchema.safeParse(form.get("menuId"));
  if (!menuId.success) return validationErrorResponse("ID menu tidak valid.");

  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return validationErrorResponse("Pilih foto menu terlebih dahulu.");
  }
  if (file.size > MENU_IMAGE_MAX_BYTES) {
    return catalogErrorResponse(catalogError("IMAGE_TOO_LARGE"));
  }

  try {
    const menu = await setMenuImage(
      await createCatalogServiceContext(),
      menuId.data,
      { type: file.type, bytes: new Uint8Array(await file.arrayBuffer()) },
    );
    return jsonSuccess("Foto menu berhasil disimpan.", menu);
  } catch (error) {
    return catalogErrorResponse(error);
  }
}
