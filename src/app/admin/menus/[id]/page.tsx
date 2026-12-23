import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { RoleGate } from "@/components/auth/role-gate";
import { ADMIN_ONLY } from "@/lib/auth/authorization";
import { createCatalogServiceContext } from "@/modules/catalog/http";
import { menuIdSchema } from "@/modules/catalog/schemas";
import {
  CatalogServiceError,
  getMenu,
  listCategories,
} from "@/modules/catalog/service";
import { deleteMenuAction } from "../actions";
import { DeleteControl } from "../catalog-forms";
import { EditMenuForm, MenuImageForm } from "./menu-detail-forms";

export const metadata: Metadata = { title: "Ubah Menu" };

async function MenuDetailContent({
  params,
}: Pick<PageProps<"/admin/menus/[id]">, "params">) {
  const id = menuIdSchema.safeParse((await params).id);
  if (!id.success) notFound();

  const context = await createCatalogServiceContext();
  const menu = await getMenu(context, id.data).catch((error: unknown) => {
    if (error instanceof CatalogServiceError) notFound();
    throw error;
  });
  const categories = await listCategories(context);

  return (
    <section className="grid gap-6">
      <div className="grid gap-1">
        <Link
          href={`/admin/menus?category=${menu.categoryId}`}
          className="text-sm text-muted-foreground underline-offset-4 hover:underline"
        >
          ← Kembali ke Kategori & Menu
        </Link>
        <h1 className="text-2xl font-semibold break-words">{menu.name}</h1>
      </div>

      <div className="grid items-start gap-8 lg:grid-cols-[1fr_18rem]">
        <EditMenuForm
          key={menu.updatedAt}
          menu={menu}
          categories={categories}
        />
        <div className="grid gap-6">
          <MenuImageForm menu={menu} />
          <div className="grid gap-2 border-t pt-4">
            <h2 className="text-sm font-semibold">Hapus menu</h2>
            <DeleteControl
              action={deleteMenuAction}
              id={menu.id}
              prompt={`Hapus menu ${menu.name}? Menu yang sudah pernah dipesan hanya dapat dinonaktifkan.`}
              hidden={{ returnToCategory: menu.categoryId }}
            />
          </div>
        </div>
      </div>
    </section>
  );
}

export default function AdminMenuDetailPage({
  params,
}: PageProps<"/admin/menus/[id]">) {
  return (
    <Suspense fallback={<p role="status">Memuat...</p>}>
      <RoleGate roles={ADMIN_ONLY} path="/admin/menus">
        {() => <MenuDetailContent params={params} />}
      </RoleGate>
    </Suspense>
  );
}
