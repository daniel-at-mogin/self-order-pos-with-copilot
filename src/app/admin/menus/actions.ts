"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { ADMIN_ONLY, authorizeStaffRequest } from "@/lib/auth/authorization";
import { logger } from "@/lib/logging/logger";
import { createCatalogServiceContext } from "@/modules/catalog/http";
import {
  categoryIdSchema,
  createCategorySchema,
  createMenuSchema,
  menuIdSchema,
  parsePriceField,
  parseTextField,
  reorderCategoriesSchema,
  reorderMenusSchema,
  updateCategorySchema,
  updateMenuSchema,
} from "@/modules/catalog/schemas";
import {
  CatalogServiceError,
  createCategory,
  createMenu,
  deleteCategory,
  deleteMenu,
  removeMenuImage,
  reorderCategories,
  reorderMenus,
  updateCategory,
  updateMenu,
} from "@/modules/catalog/service";
import type { CatalogActionState } from "./action-state";

const FAILED = "Terjadi kesalahan. Coba lagi.";

function failure(error: unknown): CatalogActionState {
  if (error instanceof CatalogServiceError) {
    return { status: "error", message: error.message };
  }
  logger.error("catalog_action_failed");
  return { status: "error", message: FAILED };
}

function invalid(
  issues: { message: string }[],
  fallback: string,
): CatalogActionState {
  return { status: "error", message: issues[0]?.message ?? fallback };
}

async function authorize(): Promise<CatalogActionState | null> {
  const authorization = await authorizeStaffRequest(ADMIN_ONLY);
  return authorization.ok
    ? null
    : { status: "error", message: authorization.message };
}

function parseBooleanField(value: FormDataEntryValue | null) {
  if (value === "true") return true;
  if (value === "false") return false;
  return undefined;
}

export async function createCategoryAction(
  _prev: CatalogActionState,
  formData: FormData,
): Promise<CatalogActionState> {
  const denied = await authorize();
  if (denied) return denied;

  const parsed = createCategorySchema.safeParse({
    name: parseTextField(formData.get("name")),
  });
  if (!parsed.success) {
    return invalid(parsed.error.issues, "Data kategori tidak valid.");
  }

  try {
    const category = await createCategory(
      await createCatalogServiceContext(),
      parsed.data,
    );
    refresh();
    return {
      status: "success",
      message: `Kategori ${category.name} berhasil ditambahkan.`,
    };
  } catch (error) {
    return failure(error);
  }
}

export async function updateCategoryAction(
  _prev: CatalogActionState,
  formData: FormData,
): Promise<CatalogActionState> {
  const denied = await authorize();
  if (denied) return denied;

  const id = categoryIdSchema.safeParse(formData.get("id"));
  if (!id.success) {
    return { status: "error", message: "ID kategori tidak valid." };
  }

  const parsed = updateCategorySchema.safeParse({
    name: parseTextField(formData.get("name")),
    isActive: parseBooleanField(formData.get("isActive")),
  });
  if (!parsed.success) {
    return invalid(parsed.error.issues, "Data kategori tidak valid.");
  }

  try {
    const category = await updateCategory(
      await createCatalogServiceContext(),
      id.data,
      parsed.data,
    );
    refresh();
    return {
      status: "success",
      message: `Kategori ${category.name} berhasil diperbarui.`,
    };
  } catch (error) {
    return failure(error);
  }
}

export async function deleteCategoryAction(
  _prev: CatalogActionState,
  formData: FormData,
): Promise<CatalogActionState> {
  const denied = await authorize();
  if (denied) return denied;

  const id = categoryIdSchema.safeParse(formData.get("id"));
  if (!id.success) {
    return { status: "error", message: "ID kategori tidak valid." };
  }

  try {
    await deleteCategory(await createCatalogServiceContext(), id.data);
    refresh();
    return { status: "success", message: "Kategori berhasil dihapus." };
  } catch (error) {
    return failure(error);
  }
}

export async function reorderCategoriesAction(
  ids: string[],
): Promise<CatalogActionState> {
  const denied = await authorize();
  if (denied) return denied;

  const parsed = reorderCategoriesSchema.safeParse({ ids });
  if (!parsed.success) {
    return invalid(parsed.error.issues, "Urutan kategori tidak valid.");
  }

  try {
    await reorderCategories(
      await createCatalogServiceContext(),
      parsed.data.ids,
    );
    refresh();
    return { status: "success", message: "Urutan kategori disimpan." };
  } catch (error) {
    return failure(error);
  }
}

export async function createMenuAction(
  _prev: CatalogActionState,
  formData: FormData,
): Promise<CatalogActionState> {
  const denied = await authorize();
  if (denied) return denied;

  const parsed = createMenuSchema.safeParse({
    categoryId: parseTextField(formData.get("categoryId")),
    name: parseTextField(formData.get("name")),
    description: parseTextField(formData.get("description")),
    price: parsePriceField(formData.get("price")),
  });
  if (!parsed.success) {
    return invalid(parsed.error.issues, "Data menu tidak valid.");
  }

  try {
    const menu = await createMenu(
      await createCatalogServiceContext(),
      parsed.data,
    );
    refresh();
    return {
      status: "success",
      message: `Menu ${menu.name} berhasil ditambahkan.`,
    };
  } catch (error) {
    return failure(error);
  }
}

export async function updateMenuAction(
  _prev: CatalogActionState,
  formData: FormData,
): Promise<CatalogActionState> {
  const denied = await authorize();
  if (denied) return denied;

  const id = menuIdSchema.safeParse(formData.get("id"));
  if (!id.success) return { status: "error", message: "ID menu tidak valid." };

  const parsed = updateMenuSchema.safeParse({
    categoryId: parseTextField(formData.get("categoryId")),
    name: parseTextField(formData.get("name")),
    description: parseTextField(formData.get("description")),
    price: parsePriceField(formData.get("price")),
    isActive: parseBooleanField(formData.get("isActive")),
  });
  if (!parsed.success) {
    return invalid(parsed.error.issues, "Data menu tidak valid.");
  }

  try {
    const menu = await updateMenu(
      await createCatalogServiceContext(),
      id.data,
      parsed.data,
    );
    refresh();
    return {
      status: "success",
      message: `Menu ${menu.name} berhasil diperbarui.`,
    };
  } catch (error) {
    return failure(error);
  }
}

export async function deleteMenuAction(
  _prev: CatalogActionState,
  formData: FormData,
): Promise<CatalogActionState> {
  const denied = await authorize();
  if (denied) return denied;

  const id = menuIdSchema.safeParse(formData.get("id"));
  if (!id.success) return { status: "error", message: "ID menu tidak valid." };

  // Set by the menu detail page, which no longer exists after deletion.
  const returnTo = categoryIdSchema.safeParse(formData.get("returnToCategory"));

  try {
    await deleteMenu(await createCatalogServiceContext(), id.data);
  } catch (error) {
    return failure(error);
  }

  if (returnTo.success) redirect(`/admin/menus?category=${returnTo.data}`);
  refresh();
  return { status: "success", message: "Menu berhasil dihapus." };
}

export async function reorderMenusAction(
  categoryId: string,
  ids: string[],
): Promise<CatalogActionState> {
  const denied = await authorize();
  if (denied) return denied;

  const parsed = reorderMenusSchema.safeParse({ categoryId, ids });
  if (!parsed.success) {
    return invalid(parsed.error.issues, "Urutan menu tidak valid.");
  }

  try {
    await reorderMenus(
      await createCatalogServiceContext(),
      parsed.data.categoryId,
      parsed.data.ids,
    );
    refresh();
    return { status: "success", message: "Urutan menu disimpan." };
  } catch (error) {
    return failure(error);
  }
}

export async function removeMenuImageAction(
  _prev: CatalogActionState,
  formData: FormData,
): Promise<CatalogActionState> {
  const denied = await authorize();
  if (denied) return denied;

  const id = menuIdSchema.safeParse(formData.get("id"));
  if (!id.success) return { status: "error", message: "ID menu tidak valid." };

  try {
    await removeMenuImage(await createCatalogServiceContext(), id.data);
    refresh();
    return { status: "success", message: "Foto menu berhasil dihapus." };
  } catch (error) {
    return failure(error);
  }
}
