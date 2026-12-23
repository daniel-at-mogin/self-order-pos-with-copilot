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
import { createTableSchema } from "@/modules/tables/schemas";
import { createTable, listTables } from "@/modules/tables/service";

export async function GET() {
  const authorization = await authorizeStaffRequest(ADMIN_ONLY);
  if (!authorization.ok) return authorizationErrorResponse(authorization);

  try {
    const tables = await listTables(await createTableServiceContext());
    return jsonSuccess("Daftar meja berhasil dimuat.", tables);
  } catch (error) {
    return tableErrorResponse(error);
  }
}

export async function POST(request: Request) {
  const authorization = await authorizeStaffRequest(ADMIN_ONLY);
  if (!authorization.ok) return authorizationErrorResponse(authorization);

  const parsed = createTableSchema.safeParse(await readJsonBody(request));
  if (!parsed.success) {
    return validationErrorResponse(
      parsed.error.issues[0]?.message ?? "Data meja tidak valid.",
    );
  }

  try {
    const table = await createTable(
      await createTableServiceContext(),
      parsed.data,
    );
    return jsonSuccess("Meja berhasil ditambahkan.", table, 201);
  } catch (error) {
    return tableErrorResponse(error);
  }
}
