import type { Metadata } from "next";
import { Suspense } from "react";
import { RoleGate } from "@/components/auth/role-gate";
import { ADMIN_ONLY } from "@/lib/auth/authorization";
import { createCatalogServiceContext } from "@/modules/catalog/http";
import { listCategories, listMenus } from "@/modules/catalog/service";
import {
  CategoryList,
  CreateCategoryForm,
  CreateMenuForm,
  MenuList,
} from "./catalog-forms";

export const metadata: Metadata = { title: "Kategori & Menu" };

async function CatalogContent({
  searchParams,
}: Pick<PageProps<"/admin/menus">, "searchParams">) {
  const { category } = await searchParams;
  const context = await createCatalogServiceContext();
  const categories = await listCategories(context);
  const selected =
    categories.find((item) => item.id === category) ?? categories[0] ?? null;
  const menus = selected ? await listMenus(context, selected.id) : [];

  return (
    <section className="grid gap-6">
      <div className="grid gap-1">
        <h1 className="text-2xl font-semibold">Kategori & Menu</h1>
        <p className="text-sm text-muted-foreground">
          Seret ikon ⠿ untuk mengubah urutan. Menonaktifkan kategori tidak
          mengubah status menu di dalamnya.
        </p>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[22rem_1fr]">
        <div className="grid gap-4">
          <h2 className="text-lg font-semibold">Kategori</h2>
          <CreateCategoryForm />
          {categories.length === 0 ? (
            <p className="text-sm text-muted-foreground">Belum ada kategori.</p>
          ) : (
            <CategoryList
              categories={categories}
              selectedId={selected?.id ?? null}
            />
          )}
        </div>

        <div className="grid gap-4">
          {selected ? (
            <>
              <h2 className="text-lg font-semibold">
                Menu dalam {selected.name}
              </h2>
              <CreateMenuForm key={selected.id} categoryId={selected.id} />
              {menus.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Belum ada menu dalam kategori ini.
                </p>
              ) : (
                <MenuList
                  key={selected.id}
                  categoryId={selected.id}
                  menus={menus}
                />
              )}
            </>
          ) : (
            <p className="text-sm text-muted-foreground">
              Tambahkan kategori terlebih dahulu sebelum menambahkan menu.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}

export default function AdminMenusPage({
  searchParams,
}: PageProps<"/admin/menus">) {
  return (
    <Suspense fallback={<p role="status">Memuat...</p>}>
      <RoleGate roles={ADMIN_ONLY} path="/admin/menus">
        {() => <CatalogContent searchParams={searchParams} />}
      </RoleGate>
    </Suspense>
  );
}
