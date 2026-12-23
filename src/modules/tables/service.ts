import "server-only";

import type { PostgrestError, SupabaseClient } from "@supabase/supabase-js";
import { logger } from "@/lib/logging/logger";
import type { Database, Tables } from "@/lib/supabase/database.types";
import {
  buildTableOrderUrl,
  formatTableLabel,
  tableQrFileName,
} from "./format";
import { buildTableQrPdf, generateTableQrPng } from "./qr";
import type { CreateTableInput, UpdateTableInput } from "./schemas";

export type TableServiceContext = {
  supabase: SupabaseClient<Database>;
  baseUrl: string;
};

export type TableDto = {
  id: string;
  tableCode: string;
  tableNumber: number;
  label: string;
  isActive: boolean;
  orderUrl: string;
  createdAt: string;
  updatedAt: string;
};

export type TableErrorCode =
  | "FORBIDDEN"
  | "VALIDATION_ERROR"
  | "TABLE_NOT_FOUND"
  | "TABLE_NUMBER_UNAVAILABLE"
  | "TABLE_INACTIVE"
  | "NO_ACTIVE_TABLES";

export class TableServiceError extends Error {
  constructor(
    readonly code: TableErrorCode,
    readonly httpStatus: 403 | 404 | 409 | 422,
    message: string,
  ) {
    super(message);
    this.name = "TableServiceError";
  }
}

const NOT_FOUND = () =>
  new TableServiceError("TABLE_NOT_FOUND", 404, "Meja tidak ditemukan.");

// SQLSTATEs raised by the admin_*_dining_table RPCs.
function mapRpcError(error: PostgrestError): Error {
  switch (error.code) {
    case "42501":
      return new TableServiceError(
        "FORBIDDEN",
        403,
        "Anda tidak memiliki akses.",
      );
    case "22023":
      return new TableServiceError(
        "VALIDATION_ERROR",
        422,
        "Nomor meja harus antara 1 dan 999.",
      );
    case "P0002":
      return NOT_FOUND();
    case "23505":
      return new TableServiceError(
        "TABLE_NUMBER_UNAVAILABLE",
        409,
        "Nomor meja sudah atau pernah digunakan. Pilih nomor lain.",
      );
    default:
      logger.error("dining_table_rpc_failed");
      return new Error("Dining table operation failed");
  }
}

function toDto(row: Tables<"dining_tables">, baseUrl: string): TableDto {
  return {
    id: row.id,
    tableCode: row.table_code,
    tableNumber: row.table_number,
    label: formatTableLabel(row.table_number),
    isActive: row.is_active,
    orderUrl: buildTableOrderUrl(baseUrl, row.table_code),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

const TABLE_COLUMNS =
  "id, table_code, table_number, is_active, created_at, updated_at";

export async function listTables({
  supabase,
  baseUrl,
}: TableServiceContext): Promise<TableDto[]> {
  const { data, error } = await supabase
    .from("dining_tables")
    .select(TABLE_COLUMNS)
    .order("table_number", { ascending: true });
  if (error) {
    logger.error("dining_table_list_failed");
    throw new Error("Dining table list failed");
  }
  return data.map((row) => toDto(row, baseUrl));
}

export async function getTable(
  { supabase, baseUrl }: TableServiceContext,
  id: string,
): Promise<TableDto> {
  const { data, error } = await supabase
    .from("dining_tables")
    .select(TABLE_COLUMNS)
    .eq("id", id)
    .maybeSingle();
  if (error) {
    logger.error("dining_table_lookup_failed");
    throw new Error("Dining table lookup failed");
  }
  if (!data) throw NOT_FOUND();
  return toDto(data, baseUrl);
}

export async function createTable(
  { supabase, baseUrl }: TableServiceContext,
  input: CreateTableInput,
): Promise<TableDto> {
  const { data, error } = await supabase
    .rpc("admin_create_dining_table", { p_table_number: input.tableNumber })
    .single();
  if (error) throw mapRpcError(error);
  return toDto(data, baseUrl);
}

export async function updateTable(
  { supabase, baseUrl }: TableServiceContext,
  id: string,
  input: UpdateTableInput,
): Promise<TableDto> {
  const { data, error } = await supabase
    .rpc("admin_update_dining_table", {
      p_id: id,
      ...(input.tableNumber !== undefined
        ? { p_table_number: input.tableNumber }
        : {}),
      ...(input.isActive !== undefined ? { p_is_active: input.isActive } : {}),
    })
    .single();
  if (error) throw mapRpcError(error);
  return toDto(data, baseUrl);
}

export async function getActiveTableQr(
  context: TableServiceContext,
  id: string,
): Promise<{ fileName: string; png: Buffer }> {
  const table = await getTable(context, id);
  if (!table.isActive) {
    throw new TableServiceError(
      "TABLE_INACTIVE",
      409,
      "QR hanya dapat diunduh untuk meja aktif.",
    );
  }
  return {
    fileName: tableQrFileName(table.tableNumber),
    png: await generateTableQrPng(table.orderUrl),
  };
}

export async function buildActiveTablesQrPdf(
  context: TableServiceContext,
): Promise<Uint8Array> {
  const active = (await listTables(context)).filter((table) => table.isActive);
  if (active.length === 0) {
    throw new TableServiceError(
      "NO_ACTIVE_TABLES",
      409,
      "Belum ada meja aktif untuk dicetak.",
    );
  }
  return buildTableQrPdf(active);
}
