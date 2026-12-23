import type { NextRequest } from "next/server";
import {
  ADMIN_ONLY,
  authorizationErrorResponse,
  authorizeStaffRequest,
} from "@/lib/auth/authorization";
import {
  createTableServiceContext,
  jsonSuccess,
  readJsonBody,
  tableErrorResponse,
  validationErrorResponse,
} from "@/modules/tables/http";
import { tableIdSchema, updateTableSchema } from "@/modules/tables/schemas";
import { updateTable } from "@/modules/tables/service";

export async function PATCH(
  request: NextRequest,
  ctx: RouteContext<"/api/v1/admin/tables/[id]">,
) {
  const authorization = await authorizeStaffRequest(ADMIN_ONLY);
  if (!authorization.ok) return authorizationErrorResponse(authorization);

  const id = tableIdSchema.safeParse((await ctx.params).id);
  if (!id.success) return validationErrorResponse("ID meja tidak valid.");

  const parsed = updateTableSchema.safeParse(await readJsonBody(request));
  if (!parsed.success) {
    return validationErrorResponse(
      parsed.error.issues[0]?.message ?? "Data meja tidak valid.",
    );
  }

  try {
    const table = await updateTable(
      await createTableServiceContext(),
      id.data,
      parsed.data,
    );
    return jsonSuccess("Meja berhasil diperbarui.", table);
  } catch (error) {
    return tableErrorResponse(error);
  }
}
