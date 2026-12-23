"use server";

import { refresh } from "next/cache";
import { ADMIN_ONLY, authorizeStaffRequest } from "@/lib/auth/authorization";
import { logger } from "@/lib/logging/logger";
import { createRestaurantServiceContext } from "@/modules/restaurant/http";
import {
  operatingHoursSchema,
  temporaryCloseSchema,
} from "@/modules/restaurant/schemas";
import {
  RestaurantServiceError,
  reopenRestaurant,
  temporarilyCloseRestaurant,
  updateOperatingHours,
} from "@/modules/restaurant/service";
import type { RestaurantActionState } from "./action-state";

function failure(error: unknown): RestaurantActionState {
  if (error instanceof RestaurantServiceError) {
    return { status: "error", message: error.message };
  }
  logger.error("restaurant_settings_action_failed");
  return { status: "error", message: "Terjadi kesalahan. Coba lagi." };
}

function textField(formData: FormData, name: string) {
  const value = formData.get(name);
  return typeof value === "string" ? value : undefined;
}

export async function updateOperatingHoursAction(
  _prev: RestaurantActionState,
  formData: FormData,
): Promise<RestaurantActionState> {
  const authorization = await authorizeStaffRequest(ADMIN_ONLY);
  if (!authorization.ok) {
    return { status: "error", message: authorization.message };
  }

  const parsed = operatingHoursSchema.safeParse({
    openingTime: textField(formData, "openingTime"),
    closingTime: textField(formData, "closingTime"),
  });
  if (!parsed.success) {
    return {
      status: "error",
      message:
        parsed.error.issues[0]?.message ?? "Jam operasional tidak valid.",
    };
  }

  try {
    await updateOperatingHours(
      await createRestaurantServiceContext(),
      parsed.data,
    );
    refresh();
    return { status: "success", message: "Jam operasional berhasil disimpan." };
  } catch (error) {
    return failure(error);
  }
}

export async function temporarilyCloseAction(
  _prev: RestaurantActionState,
  formData: FormData,
): Promise<RestaurantActionState> {
  const authorization = await authorizeStaffRequest(ADMIN_ONLY);
  if (!authorization.ok) {
    return { status: "error", message: authorization.message };
  }

  const parsed = temporaryCloseSchema.safeParse({
    reasonCode: textField(formData, "reasonCode"),
    reasonOther: textField(formData, "reasonOther"),
  });
  if (!parsed.success) {
    return {
      status: "error",
      message:
        parsed.error.issues[0]?.message ??
        "Alasan tutup sementara tidak valid.",
    };
  }

  try {
    await temporarilyCloseRestaurant(
      await createRestaurantServiceContext(),
      parsed.data,
    );
    refresh();
    return { status: "success", message: "Restoran ditutup sementara." };
  } catch (error) {
    return failure(error);
  }
}

export async function reopenAction(): Promise<RestaurantActionState> {
  const authorization = await authorizeStaffRequest(ADMIN_ONLY);
  if (!authorization.ok) {
    return { status: "error", message: authorization.message };
  }

  try {
    await reopenRestaurant(await createRestaurantServiceContext());
    refresh();
    return { status: "success", message: "Restoran dibuka kembali." };
  } catch (error) {
    return failure(error);
  }
}
