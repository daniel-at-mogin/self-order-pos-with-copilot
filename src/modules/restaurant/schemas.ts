import { z } from "zod";
import { timeOfDaySchema } from "@/lib/time/operating-hours";
import { TEMPORARY_CLOSE_REASONS } from "./status";

export const TEMPORARY_CLOSE_REASON_OTHER_MAX = 200;

export const operatingHoursSchema = z
  .strictObject({
    openingTime: timeOfDaySchema,
    closingTime: timeOfDaySchema,
  })
  .refine((value) => value.openingTime !== value.closingTime, {
    message: "Jam buka dan jam tutup tidak boleh sama.",
    path: ["closingTime"],
  });

export const temporaryCloseSchema = z
  .strictObject({
    reasonCode: z.enum(TEMPORARY_CLOSE_REASONS, {
      error: "Pilih alasan tutup sementara.",
    }),
    reasonOther: z
      .string({ error: "Alasan lainnya tidak valid." })
      .trim()
      .max(
        TEMPORARY_CLOSE_REASON_OTHER_MAX,
        `Alasan lainnya maksimal ${TEMPORARY_CLOSE_REASON_OTHER_MAX} karakter.`,
      )
      .optional(),
  })
  .superRefine((value, ctx) => {
    const hasOther = (value.reasonOther ?? "") !== "";
    if (value.reasonCode === "OTHER" && !hasOther) {
      ctx.addIssue({
        code: "custom",
        message: "Tuliskan alasan untuk pilihan Lainnya.",
        path: ["reasonOther"],
      });
    }
    if (value.reasonCode !== "OTHER" && hasOther) {
      ctx.addIssue({
        code: "custom",
        message: "Alasan tambahan hanya untuk pilihan Lainnya.",
        path: ["reasonOther"],
      });
    }
  })
  .transform((value) => ({
    reasonCode: value.reasonCode,
    reasonOther: value.reasonCode === "OTHER" ? value.reasonOther : undefined,
  }));

export type OperatingHoursInput = z.infer<typeof operatingHoursSchema>;
export type TemporaryCloseInput = z.infer<typeof temporaryCloseSchema>;
