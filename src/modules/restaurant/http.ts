import "server-only";

import { NO_STORE_HEADERS } from "@/lib/http/api-response";
import { createErrorEnvelope } from "@/lib/http/error-envelope";
import { logger } from "@/lib/logging/logger";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  RestaurantServiceError,
  type RestaurantServiceContext,
} from "./service";

export async function createRestaurantServiceContext(): Promise<RestaurantServiceContext> {
  return { supabase: await createSupabaseServerClient() };
}

export function restaurantErrorResponse(error: unknown) {
  if (error instanceof RestaurantServiceError) {
    return Response.json(createErrorEnvelope(error.code, error.message), {
      status: error.httpStatus,
      headers: NO_STORE_HEADERS,
    });
  }
  logger.error("restaurant_settings_request_failed");
  return Response.json(
    createErrorEnvelope("INTERNAL_ERROR", "Terjadi kesalahan. Coba lagi."),
    { status: 500, headers: NO_STORE_HEADERS },
  );
}
