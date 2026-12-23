import type { NextRequest } from "next/server";
import {
  ADMIN_ONLY,
  authorizationErrorResponse,
  authorizeStaffRequest,
} from "@/lib/auth/authorization";
import {
  NO_STORE_HEADERS,
  createTableServiceContext,
  tableErrorResponse,
  validationErrorResponse,
} from "@/modules/tables/http";
import { tableIdSchema } from "@/modules/tables/schemas";
import { getActiveTableQr } from "@/modules/tables/service";

export async function GET(
  _request: NextRequest,
  ctx: RouteContext<"/api/v1/admin/tables/[id]/qr">,
) {
  const authorization = await authorizeStaffRequest(ADMIN_ONLY);
  if (!authorization.ok) return authorizationErrorResponse(authorization);

  const id = tableIdSchema.safeParse((await ctx.params).id);
  if (!id.success) return validationErrorResponse("ID meja tidak valid.");

  try {
    const { fileName, png } = await getActiveTableQr(
      await createTableServiceContext(),
      id.data,
    );
    return new Response(new Uint8Array(png), {
      headers: {
        ...NO_STORE_HEADERS,
        "Content-Type": "image/png",
        "Content-Disposition": `attachment; filename="${fileName}"`,
      },
    });
  } catch (error) {
    return tableErrorResponse(error);
  }
}
