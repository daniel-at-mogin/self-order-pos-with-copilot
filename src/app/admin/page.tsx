import type { Metadata } from "next";
import { Suspense } from "react";
import { RoleGate } from "@/components/auth/role-gate";
import { ADMIN_ONLY } from "@/lib/auth/authorization";

export const metadata: Metadata = { title: "Dashboard" };

export default function AdminDashboardPage() {
  return (
    <Suspense fallback={<p role="status">Memuat...</p>}>
      <RoleGate roles={ADMIN_ONLY} path="/admin">
        {(profile) => (
          <section className="grid gap-2">
            <h1 className="text-2xl font-semibold">Dashboard</h1>
            <p className="text-sm text-muted-foreground">
              Halo, {profile.name}. Ringkasan penjualan akan tersedia pada tahap
              berikutnya.
            </p>
          </section>
        )}
      </RoleGate>
    </Suspense>
  );
}
