import "server-only";

import type { PostgrestError, SupabaseClient } from "@supabase/supabase-js";
import { io } from "next/cache";
import { logger } from "@/lib/logging/logger";
import type { Database, Tables } from "@/lib/supabase/database.types";
import type { OperatingHoursInput, TemporaryCloseInput } from "./schemas";
import {
  RESTAURANT_STATUS_LABELS,
  describeTemporaryCloseReason,
  resolveRestaurantStatus,
  toRestaurantStatusSource,
  toTimeOfDay,
  type RestaurantStatusCode,
  type TemporaryCloseReason,
} from "./status";

export type RestaurantServiceContext = {
  supabase: SupabaseClient<Database>;
};

export type RestaurantStatusDto = {
  code: RestaurantStatusCode;
  label: string;
  canOrder: boolean;
  temporaryClose: {
    reasonCode: TemporaryCloseReason;
    reasonOther: string | null;
    reasonLabel: string;
    closedAt: string | null;
    until: string;
  } | null;
  nextOpeningAt: string | null;
};

export type RestaurantSettingsDto = {
  timezone: string;
  openingTime: string | null;
  closingTime: string | null;
  status: RestaurantStatusDto;
  updatedAt: string;
};

export type RestaurantErrorCode =
  | "FORBIDDEN"
  | "VALIDATION_ERROR"
  | "OPERATING_HOURS_NOT_CONFIGURED"
  | "ALREADY_TEMPORARILY_CLOSED"
  | "NOT_TEMPORARILY_CLOSED";

export class RestaurantServiceError extends Error {
  constructor(
    readonly code: RestaurantErrorCode,
    readonly httpStatus: 403 | 409 | 422,
    message: string,
  ) {
    super(message);
    this.name = "RestaurantServiceError";
  }
}

// Error messages raised by the restaurant admin RPCs.
function mapRpcError(error: PostgrestError): Error {
  if (error.code === "42501") {
    return new RestaurantServiceError(
      "FORBIDDEN",
      403,
      "Anda tidak memiliki akses.",
    );
  }
  switch (error.message) {
    case "INVALID_OPERATING_HOURS":
      return new RestaurantServiceError(
        "VALIDATION_ERROR",
        422,
        "Jam buka dan jam tutup tidak valid.",
      );
    case "INVALID_TEMPORARY_CLOSE_REASON":
      return new RestaurantServiceError(
        "VALIDATION_ERROR",
        422,
        "Alasan tutup sementara tidak valid.",
      );
    case "OPERATING_HOURS_NOT_CONFIGURED":
      return new RestaurantServiceError(
        "OPERATING_HOURS_NOT_CONFIGURED",
        409,
        "Atur jam operasional terlebih dahulu.",
      );
    case "ALREADY_TEMPORARILY_CLOSED":
      return new RestaurantServiceError(
        "ALREADY_TEMPORARILY_CLOSED",
        409,
        "Restoran sudah dalam status tutup sementara.",
      );
    case "NOT_TEMPORARILY_CLOSED":
      return new RestaurantServiceError(
        "NOT_TEMPORARILY_CLOSED",
        409,
        "Restoran tidak sedang tutup sementara.",
      );
    default:
      logger.error("restaurant_settings_rpc_failed");
      return new Error("Restaurant settings operation failed");
  }
}

async function currentInstant(): Promise<Date> {
  await io();
  return new Date();
}

export function toRestaurantSettingsDto(
  row: Tables<"restaurant_settings">,
  now: Date,
): RestaurantSettingsDto {
  const status = resolveRestaurantStatus(toRestaurantStatusSource(row), now);
  return {
    timezone: row.timezone,
    openingTime: row.opening_time ? toTimeOfDay(row.opening_time) : null,
    closingTime: row.closing_time ? toTimeOfDay(row.closing_time) : null,
    status: {
      code: status.code,
      label: RESTAURANT_STATUS_LABELS[status.code],
      canOrder: status.canOrder,
      temporaryClose: status.temporaryClose
        ? {
            reasonCode: status.temporaryClose.reasonCode,
            reasonOther: status.temporaryClose.reasonOther,
            reasonLabel: describeTemporaryCloseReason(
              status.temporaryClose.reasonCode,
              status.temporaryClose.reasonOther,
            ),
            closedAt: row.temporarily_closed_at,
            until: status.temporaryClose.until.toISOString(),
          }
        : null,
      nextOpeningAt: status.nextOpeningAt?.toISOString() ?? null,
    },
    updatedAt: row.updated_at,
  };
}

export async function getRestaurantSettings({
  supabase,
}: RestaurantServiceContext): Promise<RestaurantSettingsDto> {
  const { data, error } = await supabase
    .from("restaurant_settings")
    .select("*")
    .single();
  if (error) {
    logger.error("restaurant_settings_lookup_failed");
    throw new Error("Restaurant settings lookup failed");
  }
  return toRestaurantSettingsDto(data, await currentInstant());
}

export async function updateOperatingHours(
  { supabase }: RestaurantServiceContext,
  input: OperatingHoursInput,
): Promise<RestaurantSettingsDto> {
  const { data, error } = await supabase
    .rpc("admin_update_operating_hours", {
      p_opening_time: input.openingTime,
      p_closing_time: input.closingTime,
    })
    .single();
  if (error) throw mapRpcError(error);
  return toRestaurantSettingsDto(data, await currentInstant());
}

export async function temporarilyCloseRestaurant(
  { supabase }: RestaurantServiceContext,
  input: TemporaryCloseInput,
): Promise<RestaurantSettingsDto> {
  const { data, error } = await supabase
    .rpc("admin_temporarily_close_restaurant", {
      p_reason: input.reasonCode,
      ...(input.reasonOther !== undefined
        ? { p_reason_other: input.reasonOther }
        : {}),
    })
    .single();
  if (error) throw mapRpcError(error);
  return toRestaurantSettingsDto(data, await currentInstant());
}

export async function reopenRestaurant({
  supabase,
}: RestaurantServiceContext): Promise<RestaurantSettingsDto> {
  const { data, error } = await supabase
    .rpc("admin_reopen_restaurant")
    .single();
  if (error) throw mapRpcError(error);
  return toRestaurantSettingsDto(data, await currentInstant());
}
