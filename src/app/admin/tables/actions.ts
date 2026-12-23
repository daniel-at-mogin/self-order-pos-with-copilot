"use server";

import { refresh } from "next/cache";
import { ADMIN_ONLY, authorizeStaffRequest } from "@/lib/auth/authorization";
import { logger } from "@/lib/logging/logger";
import { createTableServiceContext } from "@/modules/tables/http";
import {
  createTableSchema,
  parseTableNumberField,
  tableIdSchema,
  updateTableSchema,
} from "@/modules/tables/schemas";
import {
  TableServiceError,
  createTable,
  updateTable,
} from "@/modules/tables/service";
import type { TableActionState } from "./action-state";

const FAILED = "Terjadi kesalahan. Coba lagi.";

function failure(error: unknown): TableActionState {
  if (error instanceof TableServiceError) {
    return { status: "error", message: error.message };
  }
  logger.error("dining_table_action_failed");
  return { status: "error", message: FAILED };
}

export async function createTableAction(
  _prev: TableActionState,
  formData: FormData,
): Promise<TableActionState> {
  const authorization = await authorizeStaffRequest(ADMIN_ONLY);
  if (!authorization.ok) {
    return { status: "error", message: authorization.message };
  }

  const parsed = createTableSchema.safeParse({
    tableNumber: parseTableNumberField(formData.get("tableNumber")),
  });
  if (!parsed.success) {
    return {
      status: "error",
      message: parsed.error.issues[0]?.message ?? "Data meja tidak valid.",
    };
  }

  try {
    const table = await createTable(
      await createTableServiceContext(),
      parsed.data,
    );
    refresh();
    return {
      status: "success",
      message: `${table.label} berhasil ditambahkan.`,
    };
  } catch (error) {
    return failure(error);
  }
}

export async function updateTableAction(
  _prev: TableActionState,
  formData: FormData,
): Promise<TableActionState> {
  const authorization = await authorizeStaffRequest(ADMIN_ONLY);
  if (!authorization.ok) {
    return { status: "error", message: authorization.message };
  }

  const id = tableIdSchema.safeParse(formData.get("id"));
  if (!id.success) return { status: "error", message: "ID meja tidak valid." };

  const isActiveField = formData.get("isActive");
  const parsed = updateTableSchema.safeParse({
    tableNumber: parseTableNumberField(formData.get("tableNumber")),
    isActive:
      isActiveField === "true"
        ? true
        : isActiveField === "false"
          ? false
          : undefined,
  });
  if (!parsed.success) {
    return {
      status: "error",
      message: parsed.error.issues[0]?.message ?? "Data meja tidak valid.",
    };
  }

  try {
    const table = await updateTable(
      await createTableServiceContext(),
      id.data,
      parsed.data,
    );
    refresh();
    return {
      status: "success",
      message: `${table.label} berhasil diperbarui.`,
    };
  } catch (error) {
    return failure(error);
  }
}
