import type { Metadata } from "next";
import { Suspense } from "react";
import { RoleGate } from "@/components/auth/role-gate";
import { ADMIN_ONLY } from "@/lib/auth/authorization";
import { createTableServiceContext } from "@/modules/tables/http";
import { listTables } from "@/modules/tables/service";
import { CreateTableForm, TableRowControls } from "./table-forms";

export const metadata: Metadata = { title: "Meja" };

async function TablesContent() {
  const tables = await listTables(await createTableServiceContext());
  const activeCount = tables.filter((table) => table.isActive).length;

  return (
    <section className="grid gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="grid gap-1">
          <h1 className="text-2xl font-semibold">Meja</h1>
          <p className="text-sm text-muted-foreground">
            QR setiap meja bersifat permanen dan tidak berubah saat nomor meja
            diubah. Nomor yang pernah dipakai tidak dapat digunakan lagi.
          </p>
        </div>
        {activeCount > 0 ? (
          <a
            href="/api/v1/admin/tables/qr-pdf"
            download
            className="inline-flex h-8 items-center rounded-lg bg-primary px-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/80"
          >
            Unduh PDF QR ({activeCount} meja aktif)
          </a>
        ) : null}
      </div>

      <CreateTableForm />

      {tables.length === 0 ? (
        <p className="text-sm text-muted-foreground">Belum ada meja.</p>
      ) : (
        <ul className="grid gap-3">
          {tables.map((table) => (
            <li
              key={table.id}
              className="grid gap-3 rounded-lg border p-4 sm:grid-cols-[10rem_1fr]"
            >
              <div className="grid gap-1">
                <span className="font-semibold">{table.label}</span>
                <span
                  className={
                    table.isActive
                      ? "text-sm text-foreground"
                      : "text-sm text-muted-foreground"
                  }
                >
                  {table.isActive ? "Aktif" : "Nonaktif"}
                </span>
              </div>
              <div className="grid gap-2">
                <p className="text-xs break-all text-muted-foreground">
                  {table.orderUrl}
                </p>
                <TableRowControls
                  id={table.id}
                  label={table.label}
                  tableNumber={table.tableNumber}
                  isActive={table.isActive}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default function AdminTablesPage() {
  return (
    <Suspense fallback={<p role="status">Memuat...</p>}>
      <RoleGate roles={ADMIN_ONLY} path="/admin/tables">
        {() => <TablesContent />}
      </RoleGate>
    </Suspense>
  );
}
