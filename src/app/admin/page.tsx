import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { RoleGate } from "@/components/auth/role-gate";
import { RestaurantStatusSummary } from "@/components/restaurant/restaurant-status-summary";
import { ADMIN_ONLY } from "@/lib/auth/authorization";
import { createRestaurantServiceContext } from "@/modules/restaurant/http";
import { getRestaurantSettings } from "@/modules/restaurant/service";

export const metadata: Metadata = { title: "Dashboard" };

async function RestaurantStatusCard() {
  const { status } = await getRestaurantSettings(
    await createRestaurantServiceContext(),
  );
  return (
    <div className="grid gap-2 rounded-lg border p-4">
      <h2 className="text-sm font-medium">Status restoran</h2>
      <RestaurantStatusSummary status={status} />
      <Link
        href="/admin/operating-hours"
        className="w-fit text-sm font-medium text-primary underline-offset-4 hover:underline"
      >
        Kelola jam operasional
      </Link>
    </div>
  );
}

export default function AdminDashboardPage() {
  return (
    <Suspense fallback={<p role="status">Memuat...</p>}>
      <RoleGate roles={ADMIN_ONLY} path="/admin">
        {(profile) => (
          <section className="grid gap-4">
            <div className="grid gap-2">
              <h1 className="text-2xl font-semibold">Dashboard</h1>
              <p className="text-sm text-muted-foreground">
                Halo, {profile.name}. Ringkasan penjualan akan tersedia pada
                tahap berikutnya.
              </p>
            </div>
            <RestaurantStatusCard />
          </section>
        )}
      </RoleGate>
    </Suspense>
  );
}
