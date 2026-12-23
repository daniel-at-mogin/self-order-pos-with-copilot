import "server-only";

import { getAppBaseUrl } from "@/lib/env.server";
import { createErrorEnvelope } from "@/lib/http/error-envelope";
import { logger } from "@/lib/logging/logger";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { TableServiceError, type TableServiceContext } from "./service";

export const NO_STORE_HEADERS = { "Cache-Control": "private, no-store" };

export async function createTableServiceContext(): Promise<TableServiceContext> {
  return {
    supabase: await createSupabaseServerClient(),
    baseUrl: getAppBaseUrl(),
  };
}

export function jsonSuccess(message: string, data: unknown, status = 200) {
  return Response.json(
    { status: "success", message, data },
    { status, headers: NO_STORE_HEADERS },
  );
}

export function validationErrorResponse(message: string) {
  return Response.json(createErrorEnvelope("VALIDATION_ERROR", message), {
    status: 422,
    headers: NO_STORE_HEADERS,
  });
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

export async function readJsonBody(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return undefined;
  }
}
