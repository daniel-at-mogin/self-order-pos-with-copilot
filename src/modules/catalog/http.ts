import "server-only";

import { NO_STORE_HEADERS } from "@/lib/http/api-response";
import { createErrorEnvelope } from "@/lib/http/error-envelope";
import { logger } from "@/lib/logging/logger";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { CatalogServiceError, type CatalogServiceContext } from "./service";

export {
  NO_STORE_HEADERS,
  jsonSuccess,
  readJsonBody,
  validationErrorResponse,
} from "@/lib/http/api-response";

export async function createCatalogServiceContext(): Promise<CatalogServiceContext> {
  return { supabase: await createSupabaseServerClient() };
}

export function catalogErrorResponse(error: unknown) {
  if (error instanceof CatalogServiceError) {
    return Response.json(createErrorEnvelope(error.code, error.message), {
      status: error.httpStatus,
      headers: NO_STORE_HEADERS,
    });
  }
  logger.error("catalog_request_failed");
  return Response.json(
    createErrorEnvelope("INTERNAL_ERROR", "Terjadi kesalahan. Coba lagi."),
    { status: 500, headers: NO_STORE_HEADERS },
  );
}

export function firstIssue(
  issues: { message: string }[],
  fallback: string,
): string {
  return issues[0]?.message ?? fallback;
}
