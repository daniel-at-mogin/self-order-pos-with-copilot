import { z } from "zod";
import { TABLE_NUMBER_MAX, TABLE_NUMBER_MIN } from "./format";

const tableNumber = z
  .number({ error: "Nomor meja wajib berupa angka." })
  .int("Nomor meja harus bilangan bulat.")
  .min(TABLE_NUMBER_MIN, `Nomor meja minimal ${TABLE_NUMBER_MIN}.`)
  .max(TABLE_NUMBER_MAX, `Nomor meja maksimal ${TABLE_NUMBER_MAX}.`);

export const tableIdSchema = z.uuid("ID meja tidak valid.");

export const createTableSchema = z.strictObject({ tableNumber });

export const updateTableSchema = z
  .strictObject({
    tableNumber: tableNumber.optional(),
    isActive: z.boolean({ error: "Status aktif tidak valid." }).optional(),
  })
  .refine(
    (value) => value.tableNumber !== undefined || value.isActive !== undefined,
    { message: "Tidak ada perubahan yang dikirim." },
  );

export type CreateTableInput = z.infer<typeof createTableSchema>;
export type UpdateTableInput = z.infer<typeof updateTableSchema>;

/** Parses a form text field into a number, leaving invalid input for Zod to report. */
export function parseTableNumberField(value: FormDataEntryValue | null) {
  if (typeof value !== "string" || value.trim() === "") return undefined;
  const trimmed = value.trim();
  return /^-?\d+$/.test(trimmed) ? Number(trimmed) : Number.NaN;
}
