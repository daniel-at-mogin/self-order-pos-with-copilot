import {
  ADMIN_ONLY,
  authorizationErrorResponse,
  authorizeStaffRequest,
} from "@/lib/auth/authorization";
import { TABLE_QR_PDF_FILE_NAME } from "@/modules/tables/format";
import {
  NO_STORE_HEADERS,
  createTableServiceContext,
  tableErrorResponse,
} from "@/modules/tables/http";
import { buildActiveTablesQrPdf } from "@/modules/tables/service";

export async function GET() {
  const authorization = await authorizeStaffRequest(ADMIN_ONLY);
  if (!authorization.ok) return authorizationErrorResponse(authorization);

  try {
    const pdf = await buildActiveTablesQrPdf(await createTableServiceContext());
    return new Response(new Uint8Array(pdf), {
      headers: {
        ...NO_STORE_HEADERS,
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${TABLE_QR_PDF_FILE_NAME}"`,
      },
    });
  } catch (error) {
    return tableErrorResponse(error);
  }
}
