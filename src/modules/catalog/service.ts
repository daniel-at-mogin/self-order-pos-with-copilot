import "server-only";

import { randomUUID } from "node:crypto";
import type { PostgrestError, SupabaseClient } from "@supabase/supabase-js";
import { logger } from "@/lib/logging/logger";
import type { Database, Tables } from "@/lib/supabase/database.types";
import { checkMenuImage } from "./image";
import type {
  CreateCategoryInput,
  CreateMenuInput,
  UpdateCategoryInput,
  UpdateMenuInput,
} from "./schemas";

export const MENU_IMAGE_BUCKET = "menu-images";

export type CatalogServiceContext = {
  supabase: SupabaseClient<Database>;
};

export type CategoryDto = {
  id: string;
  name: string;
  sortOrder: number;
  isActive: boolean;
  menuCount: number;
  createdAt: string;
  updatedAt: string;
};

export type MenuDto = {
  id: string;
  categoryId: string;
  name: string;
  description: string | null;
  price: number;
  imagePath: string | null;
  imageUrl: string | null;
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
};

export type CatalogErrorCode =
  | "FORBIDDEN"
  | "VALIDATION_ERROR"
  | "IMAGE_TOO_LARGE"
  | "UNSUPPORTED_IMAGE_TYPE"
  | "CATEGORY_NOT_FOUND"
  | "MENU_NOT_FOUND"
  | "CATEGORY_NAME_TAKEN"
  | "CATEGORY_HAS_MENUS"
  | "CATEGORY_HAS_HISTORY"
  | "MENU_HAS_HISTORY"
  | "REORDER_MISMATCH";

export class CatalogServiceError extends Error {
  constructor(
    readonly code: CatalogErrorCode,
    readonly httpStatus: 403 | 404 | 409 | 422,
    message: string,
  ) {
    super(message);
    this.name = "CatalogServiceError";
  }
}

const ERRORS: Record<
  CatalogErrorCode,
  { status: 403 | 404 | 409 | 422; message: string }
> = {
  FORBIDDEN: { status: 403, message: "Anda tidak memiliki akses." },
  VALIDATION_ERROR: { status: 422, message: "Data katalog tidak valid." },
  IMAGE_TOO_LARGE: { status: 422, message: "Ukuran foto maksimal 2 MB." },
  UNSUPPORTED_IMAGE_TYPE: {
    status: 422,
    message: "Format foto harus JPG, PNG, atau WebP.",
  },
  CATEGORY_NOT_FOUND: { status: 404, message: "Kategori tidak ditemukan." },
  MENU_NOT_FOUND: { status: 404, message: "Menu tidak ditemukan." },
  CATEGORY_NAME_TAKEN: {
    status: 409,
    message: "Nama kategori sudah digunakan.",
  },
  CATEGORY_HAS_MENUS: {
    status: 409,
    message:
      "Kategori masih memiliki menu. Pindahkan atau hapus menu terlebih dahulu.",
  },
  CATEGORY_HAS_HISTORY: {
    status: 409,
    message: "Kategori sudah memiliki riwayat transaksi. Nonaktifkan saja.",
  },
  MENU_HAS_HISTORY: {
    status: 409,
    message: "Menu sudah memiliki riwayat transaksi. Nonaktifkan saja.",
  },
  REORDER_MISMATCH: {
    status: 409,
    message: "Data urutan sudah berubah. Muat ulang halaman lalu coba lagi.",
  },
};

export function catalogError(code: CatalogErrorCode): CatalogServiceError {
  return new CatalogServiceError(
    code,
    ERRORS[code].status,
    ERRORS[code].message,
  );
}

// The catalog RPCs raise the error code as the message; several codes share a SQLSTATE.
export function mapCatalogRpcError(error: PostgrestError): Error {
  if (error.message in ERRORS) {
    return catalogError(error.message as CatalogErrorCode);
  }
  logger.error("catalog_rpc_failed");
  return new Error("Catalog operation failed");
}

type CategoryRow = Tables<"categories">;
type MenuRow = Tables<"menus">;

function toCategoryDto(row: CategoryRow, menuCount: number): CategoryDto {
  return {
    id: row.id,
    name: row.name,
    sortOrder: row.sort_order,
    isActive: row.is_active,
    menuCount,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function imageUrl(
  supabase: SupabaseClient<Database>,
  path: string | null,
): string | null {
  if (!path) return null;
  return supabase.storage.from(MENU_IMAGE_BUCKET).getPublicUrl(path).data
    .publicUrl;
}

function toMenuDto(supabase: SupabaseClient<Database>, row: MenuRow): MenuDto {
  return {
    id: row.id,
    categoryId: row.category_id,
    name: row.name,
    description: row.description,
    price: row.price,
    imagePath: row.image_path,
    imageUrl: imageUrl(supabase, row.image_path),
    isActive: row.is_active,
    sortOrder: row.sort_order,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

const CATEGORY_COLUMNS =
  "id, name, sort_order, is_active, created_at, updated_at";
const MENU_COLUMNS =
  "id, category_id, name, description, price, image_path, is_active, sort_order, created_at, updated_at";

async function countMenus(
  supabase: SupabaseClient<Database>,
  categoryId: string,
): Promise<number> {
  const { count, error } = await supabase
    .from("menus")
    .select("id", { count: "exact", head: true })
    .eq("category_id", categoryId);
  if (error) {
    logger.error("catalog_menu_count_failed");
    throw new Error("Menu count failed");
  }
  return count ?? 0;
}

export async function listCategories({
  supabase,
}: CatalogServiceContext): Promise<CategoryDto[]> {
  const { data, error } = await supabase
    .from("categories")
    .select(`${CATEGORY_COLUMNS}, menus(count)`)
    .order("sort_order", { ascending: true });
  if (error) {
    logger.error("catalog_category_list_failed");
    throw new Error("Category list failed");
  }
  return data.map(({ menus, ...row }) =>
    toCategoryDto(row, menus[0]?.count ?? 0),
  );
}

export async function createCategory(
  { supabase }: CatalogServiceContext,
  input: CreateCategoryInput,
): Promise<CategoryDto> {
  const { data, error } = await supabase
    .rpc("admin_create_category", { p_name: input.name })
    .single();
  if (error) throw mapCatalogRpcError(error);
  return toCategoryDto(data, 0);
}

export async function updateCategory(
  { supabase }: CatalogServiceContext,
  id: string,
  input: UpdateCategoryInput,
): Promise<CategoryDto> {
  const { data, error } = await supabase
    .rpc("admin_update_category", {
      p_id: id,
      ...(input.name !== undefined ? { p_name: input.name } : {}),
      ...(input.isActive !== undefined ? { p_is_active: input.isActive } : {}),
    })
    .single();
  if (error) throw mapCatalogRpcError(error);
  return toCategoryDto(data, await countMenus(supabase, id));
}

export async function deleteCategory(
  { supabase }: CatalogServiceContext,
  id: string,
): Promise<void> {
  const { error } = await supabase.rpc("admin_delete_category", { p_id: id });
  if (error) throw mapCatalogRpcError(error);
}

export async function reorderCategories(
  { supabase }: CatalogServiceContext,
  ids: string[],
): Promise<void> {
  const { error } = await supabase.rpc("admin_reorder_categories", {
    p_ids: ids,
  });
  if (error) throw mapCatalogRpcError(error);
}

export async function listMenus(
  { supabase }: CatalogServiceContext,
  categoryId?: string,
): Promise<MenuDto[]> {
  let query = supabase.from("menus").select(MENU_COLUMNS);
  if (categoryId) query = query.eq("category_id", categoryId);
  const { data, error } = await query
    .order("category_id", { ascending: true })
    .order("sort_order", { ascending: true });
  if (error) {
    logger.error("catalog_menu_list_failed");
    throw new Error("Menu list failed");
  }
  return data.map((row) => toMenuDto(supabase, row));
}

export async function getMenu(
  { supabase }: CatalogServiceContext,
  id: string,
): Promise<MenuDto> {
  const { data, error } = await supabase
    .from("menus")
    .select(MENU_COLUMNS)
    .eq("id", id)
    .maybeSingle();
  if (error) {
    logger.error("catalog_menu_lookup_failed");
    throw new Error("Menu lookup failed");
  }
  if (!data) throw catalogError("MENU_NOT_FOUND");
  return toMenuDto(supabase, data);
}

export async function createMenu(
  { supabase }: CatalogServiceContext,
  input: CreateMenuInput,
): Promise<MenuDto> {
  const { data, error } = await supabase
    .rpc("admin_create_menu", {
      p_category_id: input.categoryId,
      p_name: input.name,
      // Blank descriptions are stored as null by the RPC.
      p_description: input.description ?? "",
      p_price: input.price,
    })
    .single();
  if (error) throw mapCatalogRpcError(error);
  return toMenuDto(supabase, data);
}

export async function updateMenu(
  { supabase }: CatalogServiceContext,
  id: string,
  input: UpdateMenuInput,
): Promise<MenuDto> {
  const { data, error } = await supabase
    .rpc("admin_update_menu", {
      p_id: id,
      ...(input.categoryId !== undefined
        ? { p_category_id: input.categoryId }
        : {}),
      ...(input.name !== undefined ? { p_name: input.name } : {}),
      ...(input.description !== undefined
        ? { p_description: input.description }
        : {}),
      ...(input.price !== undefined ? { p_price: input.price } : {}),
      ...(input.isActive !== undefined ? { p_is_active: input.isActive } : {}),
    })
    .single();
  if (error) throw mapCatalogRpcError(error);
  return toMenuDto(supabase, data);
}

async function removeImageObject(
  supabase: SupabaseClient<Database>,
  path: string | null,
): Promise<void> {
  if (!path) return;
  const { error } = await supabase.storage
    .from(MENU_IMAGE_BUCKET)
    .remove([path]);
  if (error) logger.warn("catalog_image_cleanup_failed");
}

export async function deleteMenu(
  { supabase }: CatalogServiceContext,
  id: string,
): Promise<void> {
  const { data: oldPath, error } = await supabase.rpc("admin_delete_menu", {
    p_id: id,
  });
  if (error) throw mapCatalogRpcError(error);
  await removeImageObject(supabase, oldPath);
}

export async function reorderMenus(
  { supabase }: CatalogServiceContext,
  categoryId: string,
  ids: string[],
): Promise<void> {
  const { error } = await supabase.rpc("admin_reorder_menus", {
    p_category_id: categoryId,
    p_ids: ids,
  });
  if (error) throw mapCatalogRpcError(error);
}

export async function setMenuImage(
  context: CatalogServiceContext,
  menuId: string,
  file: { type: string; bytes: Uint8Array },
): Promise<MenuDto> {
  const check = checkMenuImage(file.type, file.bytes);
  if (!check.ok) throw catalogError(check.code);

  const { supabase } = context;
  const path = `menus/${menuId}/${randomUUID()}.${check.extension}`;
  const upload = await supabase.storage
    .from(MENU_IMAGE_BUCKET)
    .upload(path, file.bytes, {
      contentType: check.mimeType,
      cacheControl: "31536000",
      upsert: false,
    });
  if (upload.error) {
    logger.error("catalog_image_upload_failed");
    throw new Error("Menu image upload failed");
  }

  const { data: oldPath, error } = await supabase.rpc("admin_set_menu_image", {
    p_id: menuId,
    p_image_path: path,
  });
  if (error) {
    await removeImageObject(supabase, path);
    throw mapCatalogRpcError(error);
  }
  await removeImageObject(supabase, oldPath);
  return getMenu(context, menuId);
}

export async function removeMenuImage(
  context: CatalogServiceContext,
  menuId: string,
): Promise<MenuDto> {
  const { supabase } = context;
  const { data: oldPath, error } = await supabase.rpc("admin_set_menu_image", {
    p_id: menuId,
    // The RPC treats null as "remove the photo".
    p_image_path: null as unknown as string,
  });
  if (error) throw mapCatalogRpcError(error);
  await removeImageObject(supabase, oldPath);
  return getMenu(context, menuId);
}
