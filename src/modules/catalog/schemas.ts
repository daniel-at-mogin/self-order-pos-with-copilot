import { z } from "zod";

export const CATEGORY_NAME_MAX = 50;
export const MENU_NAME_MAX = 100;
export const MENU_DESCRIPTION_MAX = 500;
export const MENU_PRICE_MIN = 1;
export const MENU_PRICE_MAX = 99_999_999;

export const categoryIdSchema = z.uuid("ID kategori tidak valid.");
export const menuIdSchema = z.uuid("ID menu tidak valid.");

const categoryName = z
  .string({ error: "Nama kategori wajib diisi." })
  .trim()
  .min(1, "Nama kategori wajib diisi.")
  .max(
    CATEGORY_NAME_MAX,
    `Nama kategori maksimal ${CATEGORY_NAME_MAX} karakter.`,
  );

const menuName = z
  .string({ error: "Nama menu wajib diisi." })
  .trim()
  .min(1, "Nama menu wajib diisi.")
  .max(MENU_NAME_MAX, `Nama menu maksimal ${MENU_NAME_MAX} karakter.`);

// An empty description clears the stored value.
const menuDescription = z
  .string({ error: "Deskripsi tidak valid." })
  .trim()
  .max(
    MENU_DESCRIPTION_MAX,
    `Deskripsi maksimal ${MENU_DESCRIPTION_MAX} karakter.`,
  );

const menuPrice = z
  .number({ error: "Harga wajib berupa angka." })
  .int("Harga harus bilangan bulat Rupiah.")
  .min(MENU_PRICE_MIN, "Harga minimal Rp1.")
  .max(MENU_PRICE_MAX, "Harga maksimal Rp99.999.999.");

const isActive = z.boolean({ error: "Status aktif tidak valid." });

export const createCategorySchema = z.strictObject({ name: categoryName });

export const updateCategorySchema = z
  .strictObject({
    name: categoryName.optional(),
    isActive: isActive.optional(),
  })
  .refine((value) => value.name !== undefined || value.isActive !== undefined, {
    message: "Tidak ada perubahan yang dikirim.",
  });

const orderedIds = (message: string) =>
  z
    .array(z.uuid(message), { error: message })
    .min(1, message)
    .max(1000, message)
    .refine((ids) => new Set(ids).size === ids.length, { message });

export const reorderCategoriesSchema = z.strictObject({
  ids: orderedIds("Urutan kategori tidak valid."),
});

export const createMenuSchema = z.strictObject({
  categoryId: categoryIdSchema,
  name: menuName,
  description: menuDescription.optional(),
  price: menuPrice,
});

export const updateMenuSchema = z
  .strictObject({
    categoryId: categoryIdSchema.optional(),
    name: menuName.optional(),
    description: menuDescription.optional(),
    price: menuPrice.optional(),
    isActive: isActive.optional(),
  })
  .refine((value) => Object.values(value).some((v) => v !== undefined), {
    message: "Tidak ada perubahan yang dikirim.",
  });

export const reorderMenusSchema = z.strictObject({
  categoryId: categoryIdSchema,
  ids: orderedIds("Urutan menu tidak valid."),
});

export type CreateCategoryInput = z.infer<typeof createCategorySchema>;
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;
export type CreateMenuInput = z.infer<typeof createMenuSchema>;
export type UpdateMenuInput = z.infer<typeof updateMenuSchema>;

/** Parses a Rupiah form field ("25000" or "25.000"), leaving invalid input for Zod to report. */
export function parsePriceField(value: FormDataEntryValue | null) {
  if (typeof value !== "string" || value.trim() === "") return undefined;
  const normalized = value.trim().replace(/\./g, "");
  return /^\d+$/.test(normalized) ? Number(normalized) : Number.NaN;
}

export function parseTextField(value: FormDataEntryValue | null) {
  return typeof value === "string" ? value : undefined;
}
