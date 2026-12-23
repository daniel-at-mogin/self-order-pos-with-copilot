"use client";

import { useRouter } from "next/navigation";
import { useActionState, useState, useTransition } from "react";
import { FormMessage } from "@/app/(auth)/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  MENU_IMAGE_MAX_BYTES,
  MENU_IMAGE_TYPES,
} from "@/modules/catalog/image";
import { MENU_DESCRIPTION_MAX, MENU_NAME_MAX } from "@/modules/catalog/schemas";
import type { CategoryDto, MenuDto } from "@/modules/catalog/service";
import { removeMenuImageAction, updateMenuAction } from "../actions";
import {
  INITIAL_CATALOG_ACTION_STATE,
  type CatalogActionState,
} from "../action-state";
import { MenuThumbnail } from "../catalog-forms";

const ACCEPTED_TYPES = Object.keys(MENU_IMAGE_TYPES).join(",");

export function EditMenuForm({
  menu,
  categories,
}: {
  menu: MenuDto;
  categories: Pick<CategoryDto, "id" | "name" | "isActive">[];
}) {
  const [state, formAction, pending] = useActionState(
    updateMenuAction,
    INITIAL_CATALOG_ACTION_STATE,
  );

  return (
    <form action={formAction} className="grid gap-3">
      <input type="hidden" name="id" value={menu.id} />
      <div className="grid gap-1">
        <Label htmlFor="menu-category">Kategori</Label>
        <select
          id="menu-category"
          name="categoryId"
          defaultValue={menu.categoryId}
          className="h-8 rounded-lg border border-input bg-transparent px-2.5 text-sm"
        >
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
              {category.isActive ? "" : " (nonaktif)"}
            </option>
          ))}
        </select>
        <p className="text-xs text-muted-foreground">
          Menu yang dipindahkan ditempatkan di urutan terakhir kategori tujuan.
        </p>
      </div>
      <div className="grid gap-1">
        <Label htmlFor="menu-name">Nama menu</Label>
        <Input
          id="menu-name"
          name="name"
          required
          maxLength={MENU_NAME_MAX}
          defaultValue={menu.name}
        />
      </div>
      <div className="grid gap-1">
        <Label htmlFor="menu-description">Deskripsi (opsional)</Label>
        <textarea
          id="menu-description"
          name="description"
          maxLength={MENU_DESCRIPTION_MAX}
          rows={3}
          defaultValue={menu.description ?? ""}
          className="rounded-lg border border-input bg-transparent px-2.5 py-1.5 text-sm"
        />
      </div>
      <div className="grid gap-1">
        <Label htmlFor="menu-price">Harga (Rp)</Label>
        <Input
          id="menu-price"
          name="price"
          type="number"
          inputMode="numeric"
          min={1}
          max={99999999}
          step={1}
          required
          defaultValue={menu.price}
          className="w-40"
        />
        <p className="text-xs text-muted-foreground">
          Perubahan harga tidak memengaruhi pesanan yang sudah dibuat.
        </p>
      </div>
      <div className="grid gap-1">
        <Label htmlFor="menu-active">Status</Label>
        <select
          id="menu-active"
          name="isActive"
          defaultValue={String(menu.isActive)}
          className="h-8 w-40 rounded-lg border border-input bg-transparent px-2.5 text-sm"
        >
          <option value="true">Aktif</option>
          <option value="false">Nonaktif</option>
        </select>
      </div>
      <div>
        <Button type="submit" disabled={pending}>
          {pending ? "Menyimpan..." : "Simpan perubahan"}
        </Button>
      </div>
      {state.status === "idle" ? null : (
        <FormMessage status={state.status} message={state.message} />
      )}
    </form>
  );
}

type UploadResponse = { message?: string; error?: { message?: string } };

export function MenuImageForm({ menu }: { menu: MenuDto }) {
  const router = useRouter();
  const [uploadState, setUploadState] = useState<CatalogActionState>(
    INITIAL_CATALOG_ACTION_STATE,
  );
  const [uploading, startUpload] = useTransition();
  const [removeState, removeAction, removing] = useActionState(
    removeMenuImageAction,
    INITIAL_CATALOG_ACTION_STATE,
  );

  function handleUpload(formData: FormData) {
    const file = formData.get("file");
    if (!(file instanceof File) || file.size === 0) {
      setUploadState({
        status: "error",
        message: "Pilih foto menu terlebih dahulu.",
      });
      return;
    }
    if (file.size > MENU_IMAGE_MAX_BYTES) {
      setUploadState({
        status: "error",
        message: "Ukuran foto maksimal 2 MB.",
      });
      return;
    }

    startUpload(async () => {
      try {
        const response = await fetch("/api/v1/admin/menus/image", {
          method: "POST",
          body: formData,
        });
        const body = (await response
          .json()
          .catch(() => ({}))) as UploadResponse;
        if (!response.ok) {
          setUploadState({
            status: "error",
            message: body.error?.message ?? "Foto gagal diunggah. Coba lagi.",
          });
          return;
        }
        setUploadState({
          status: "success",
          message: body.message ?? "Foto menu berhasil disimpan.",
        });
        router.refresh();
      } catch {
        setUploadState({
          status: "error",
          message: "Foto gagal diunggah. Periksa koneksi lalu coba lagi.",
        });
      }
    });
  }

  return (
    <div className="grid gap-3">
      <MenuThumbnail menu={menu} size="h-40 w-40" />
      <form action={handleUpload} className="grid gap-2">
        <input type="hidden" name="menuId" value={menu.id} />
        <Label htmlFor="menu-image">
          {menu.imageUrl ? "Ganti foto" : "Unggah foto"}
        </Label>
        <Input
          id="menu-image"
          name="file"
          type="file"
          accept={ACCEPTED_TYPES}
          required
        />
        <p className="text-xs text-muted-foreground">
          JPG, PNG, atau WebP. Maksimal 2 MB.
        </p>
        <div>
          <Button type="submit" disabled={uploading}>
            {uploading ? "Mengunggah..." : "Simpan foto"}
          </Button>
        </div>
        {uploadState.status === "idle" ? null : (
          <FormMessage
            status={uploadState.status}
            message={uploadState.message}
          />
        )}
      </form>
      {menu.imageUrl ? (
        <form action={removeAction} className="grid gap-2">
          <input type="hidden" name="id" value={menu.id} />
          <div>
            <Button
              type="submit"
              variant="outline"
              size="sm"
              disabled={removing}
            >
              {removing ? "Menghapus..." : "Hapus foto"}
            </Button>
          </div>
        </form>
      ) : null}
      {removeState.status === "idle" ? null : (
        <FormMessage
          status={removeState.status}
          message={removeState.message}
        />
      )}
    </div>
  );
}
