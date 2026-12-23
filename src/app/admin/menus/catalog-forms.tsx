"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { FormMessage } from "@/app/(auth)/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatRupiah } from "@/modules/catalog/format";
import {
  CATEGORY_NAME_MAX,
  MENU_DESCRIPTION_MAX,
  MENU_NAME_MAX,
} from "@/modules/catalog/schemas";
import type { CategoryDto, MenuDto } from "@/modules/catalog/service";
import {
  createCategoryAction,
  createMenuAction,
  deleteCategoryAction,
  deleteMenuAction,
  reorderCategoriesAction,
  reorderMenusAction,
  updateCategoryAction,
  updateMenuAction,
} from "./actions";
import {
  INITIAL_CATALOG_ACTION_STATE,
  type CatalogActionState,
} from "./action-state";
import { SortableList } from "./sortable-list";

function StateMessage({ state }: { state: CatalogActionState }) {
  return state.status === "idle" ? null : (
    <FormMessage status={state.status} message={state.message} />
  );
}

function StatusBadge({ isActive }: { isActive: boolean }) {
  return (
    <span
      className={
        isActive
          ? "rounded bg-primary/10 px-1.5 py-0.5 text-xs text-foreground"
          : "rounded bg-muted px-1.5 py-0.5 text-xs text-muted-foreground"
      }
    >
      {isActive ? "Aktif" : "Nonaktif"}
    </span>
  );
}

type DeleteControlProps = {
  action: (
    prev: CatalogActionState,
    formData: FormData,
  ) => Promise<CatalogActionState>;
  id: string;
  prompt: string;
  hidden?: Record<string, string>;
};

export function DeleteControl({
  action,
  id,
  prompt,
  hidden,
}: DeleteControlProps) {
  const [state, formAction, pending] = useActionState(
    action,
    INITIAL_CATALOG_ACTION_STATE,
  );
  const [confirming, setConfirming] = useState(false);

  return (
    <div className="grid gap-2">
      {confirming ? (
        <form action={formAction} className="grid gap-2">
          <input type="hidden" name="id" value={id} />
          {Object.entries(hidden ?? {}).map(([name, value]) => (
            <input key={name} type="hidden" name={name} value={value} />
          ))}
          <p className="text-sm">{prompt}</p>
          <div className="flex gap-2">
            <Button
              type="submit"
              variant="destructive"
              size="sm"
              disabled={pending}
            >
              {pending ? "Menghapus..." : "Ya, hapus"}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={pending}
              onClick={() => setConfirming(false)}
            >
              Batal
            </Button>
          </div>
        </form>
      ) : (
        <div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setConfirming(true)}
          >
            Hapus
          </Button>
        </div>
      )}
      <StateMessage state={state} />
    </div>
  );
}

function ToggleActiveForm({
  action,
  id,
  name,
  isActive,
}: {
  action: (
    prev: CatalogActionState,
    formData: FormData,
  ) => Promise<CatalogActionState>;
  id: string;
  name: string;
  isActive: boolean;
}) {
  const [state, formAction, pending] = useActionState(
    action,
    INITIAL_CATALOG_ACTION_STATE,
  );
  return (
    <div className="grid gap-1">
      <form action={formAction}>
        <input type="hidden" name="id" value={id} />
        <input type="hidden" name="isActive" value={String(!isActive)} />
        <Button
          type="submit"
          variant={isActive ? "destructive" : "secondary"}
          size="sm"
          disabled={pending}
          aria-label={`${isActive ? "Nonaktifkan" : "Aktifkan"} ${name}`}
        >
          {isActive ? "Nonaktifkan" : "Aktifkan"}
        </Button>
      </form>
      <StateMessage state={state} />
    </div>
  );
}

export function CreateCategoryForm() {
  const [state, formAction, pending] = useActionState(
    createCategoryAction,
    INITIAL_CATALOG_ACTION_STATE,
  );

  return (
    <form action={formAction} className="grid gap-2">
      <Label htmlFor="new-category-name">Kategori baru</Label>
      <div className="flex gap-2">
        <Input
          id="new-category-name"
          name="name"
          required
          maxLength={CATEGORY_NAME_MAX}
          placeholder="Contoh: Minuman"
        />
        <Button type="submit" disabled={pending}>
          {pending ? "Menyimpan..." : "Tambah"}
        </Button>
      </div>
      <StateMessage state={state} />
    </form>
  );
}

function RenameCategoryForm({ category }: { category: CategoryDto }) {
  const [state, formAction, pending] = useActionState(
    updateCategoryAction,
    INITIAL_CATALOG_ACTION_STATE,
  );
  return (
    <div className="grid gap-1">
      <form action={formAction} className="flex items-center gap-2">
        <input type="hidden" name="id" value={category.id} />
        <Input
          name="name"
          required
          maxLength={CATEGORY_NAME_MAX}
          defaultValue={category.name}
          aria-label={`Nama baru untuk kategori ${category.name}`}
          className="h-8"
        />
        <Button type="submit" variant="outline" size="sm" disabled={pending}>
          Ubah nama
        </Button>
      </form>
      <StateMessage state={state} />
    </div>
  );
}

export function CategoryList({
  categories,
  selectedId,
}: {
  categories: CategoryDto[];
  selectedId: string | null;
}) {
  return (
    <SortableList
      items={categories}
      itemLabel={(category) => `kategori ${category.name}`}
      onReorder={reorderCategoriesAction}
      renderItem={(category) => (
        <div className="grid gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/admin/menus?category=${category.id}`}
              aria-current={category.id === selectedId ? "true" : undefined}
              className={`font-medium underline-offset-4 hover:underline ${
                category.id === selectedId ? "text-primary" : ""
              }`}
            >
              {category.name}
            </Link>
            <span className="text-xs text-muted-foreground">
              {category.menuCount} menu
            </span>
            <StatusBadge isActive={category.isActive} />
          </div>
          {category.id === selectedId ? (
            <div className="grid gap-2">
              <RenameCategoryForm category={category} />
              <div className="flex flex-wrap items-start gap-2">
                <ToggleActiveForm
                  action={updateCategoryAction}
                  id={category.id}
                  name={`kategori ${category.name}`}
                  isActive={category.isActive}
                />
                <DeleteControl
                  action={deleteCategoryAction}
                  id={category.id}
                  prompt={`Hapus kategori ${category.name}? Kategori hanya dapat dihapus jika tidak memiliki menu.`}
                />
              </div>
            </div>
          ) : null}
        </div>
      )}
    />
  );
}

export function CreateMenuForm({ categoryId }: { categoryId: string }) {
  const [state, formAction, pending] = useActionState(
    createMenuAction,
    INITIAL_CATALOG_ACTION_STATE,
  );

  return (
    <form action={formAction} className="grid gap-3 rounded-lg border p-4">
      <input type="hidden" name="categoryId" value={categoryId} />
      <div className="grid gap-3 sm:grid-cols-[1fr_10rem]">
        <div className="grid gap-1">
          <Label htmlFor="new-menu-name">Nama menu</Label>
          <Input
            id="new-menu-name"
            name="name"
            required
            maxLength={MENU_NAME_MAX}
          />
        </div>
        <div className="grid gap-1">
          <Label htmlFor="new-menu-price">Harga (Rp)</Label>
          <Input
            id="new-menu-price"
            name="price"
            type="number"
            inputMode="numeric"
            min={1}
            max={99999999}
            step={1}
            required
          />
        </div>
      </div>
      <div className="grid gap-1">
        <Label htmlFor="new-menu-description">Deskripsi (opsional)</Label>
        <textarea
          id="new-menu-description"
          name="description"
          maxLength={MENU_DESCRIPTION_MAX}
          rows={2}
          className="rounded-lg border border-input bg-transparent px-2.5 py-1.5 text-sm"
        />
      </div>
      <div>
        <Button type="submit" disabled={pending}>
          {pending ? "Menyimpan..." : "Tambah menu"}
        </Button>
      </div>
      <StateMessage state={state} />
    </form>
  );
}

export function MenuThumbnail({
  menu,
  size = "h-14 w-14",
}: {
  menu: Pick<MenuDto, "imageUrl" | "name">;
  size?: string;
}) {
  if (!menu.imageUrl) {
    return (
      <div
        className={`${size} flex shrink-0 items-center justify-center rounded-md bg-muted text-center text-[10px] text-muted-foreground`}
      >
        Tanpa foto
      </div>
    );
  }
  return (
    // Supabase Storage origin differs per environment, so next/image remote patterns are not used.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={menu.imageUrl}
      alt={`Foto ${menu.name}`}
      className={`${size} shrink-0 rounded-md object-cover`}
      loading="lazy"
    />
  );
}

export function MenuList({
  categoryId,
  menus,
}: {
  categoryId: string;
  menus: MenuDto[];
}) {
  return (
    <SortableList
      items={menus}
      itemLabel={(menu) => `menu ${menu.name}`}
      onReorder={(ids) => reorderMenusAction(categoryId, ids)}
      renderItem={(menu) => (
        <div className="flex flex-wrap items-start gap-3">
          <MenuThumbnail menu={menu} />
          <div className="grid min-w-0 flex-1 gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-medium break-words">{menu.name}</span>
              <StatusBadge isActive={menu.isActive} />
            </div>
            <span className="text-sm">{formatRupiah(menu.price)}</span>
            <div className="flex flex-wrap items-start gap-2">
              <Link
                href={`/admin/menus/${menu.id}`}
                className="inline-flex h-7 items-center rounded-lg border px-2.5 text-sm font-medium hover:bg-muted"
              >
                Ubah
              </Link>
              <ToggleActiveForm
                action={updateMenuAction}
                id={menu.id}
                name={`menu ${menu.name}`}
                isActive={menu.isActive}
              />
              <DeleteControl
                action={deleteMenuAction}
                id={menu.id}
                prompt={`Hapus menu ${menu.name}? Menu yang sudah pernah dipesan hanya dapat dinonaktifkan.`}
              />
            </div>
          </div>
        </div>
      )}
    />
  );
}
