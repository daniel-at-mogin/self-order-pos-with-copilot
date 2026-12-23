import "server-only";

import { getAppBaseUrl } from "@/lib/env.server";
import { NO_STORE_HEADERS } from "@/lib/http/api-response";
import { createErrorEnvelope } from "@/lib/http/error-envelope";
import { logger } from "@/lib/logging/logger";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { TableServiceError, type TableServiceContext } from "./service";

export {
  NO_STORE_HEADERS,
  jsonSuccess,
  readJsonBody,
  validationErrorResponse,
} from "@/lib/http/api-response";

export async function createTableServiceContext(): Promise<TableServiceContext> {
  return {
    supabase: await createSupabaseServerClient(),
    baseUrl: getAppBaseUrl(),
  };
}

export function tableErrorResponse(error: unknown) {
  if (error instanceof TableServiceError) {
    return Response.json(createErrorEnvelope(error.code, error.message), {
      status: error.httpStatus,
      headers: NO_STORE_HEADERS,
    });
  }
  logger.error("dining_table_request_failed");
  return Response.json(
    createErrorEnvelope("INTERNAL_ERROR", "Terjadi kesalahan. Coba lagi."),
    { status: 500, headers: NO_STORE_HEADERS },
  );
}
