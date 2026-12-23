import type { Metadata } from "next";
import { Suspense } from "react";
import { RoleGate } from "@/components/auth/role-gate";
import { RestaurantStatusSummary } from "@/components/restaurant/restaurant-status-summary";
import { ADMIN_ONLY } from "@/lib/auth/authorization";
import { createRestaurantServiceContext } from "@/modules/restaurant/http";
import { getRestaurantSettings } from "@/modules/restaurant/service";
import {
  OperatingHoursForm,
  ReopenControl,
  TemporaryCloseForm,
} from "./operating-hours-forms";

export const metadata: Metadata = { title: "Jam Operasional" };

async function OperatingHoursContent() {
  const settings = await getRestaurantSettings(
    await createRestaurantServiceContext(),
  );
  const { status } = settings;

  return (
    <section className="grid gap-8">
      <div className="grid gap-3">
        <h1 className="text-2xl font-semibold">Jam Operasional</h1>
        <RestaurantStatusSummary status={status} />
      </div>

      <div className="grid gap-2">
        <h2 className="text-lg font-semibold">Jadwal harian</h2>
        <p className="text-sm text-muted-foreground">
          Berlaku setiap hari dalam WIB (Asia/Jakarta). Jam tutup yang lebih
          awal dari jam buka berarti restoran tutup setelah tengah malam.
          Perubahan berlaku segera.
        </p>
        <OperatingHoursForm
          key={`${settings.openingTime}-${settings.closingTime}`}
          openingTime={settings.openingTime}
          closingTime={settings.closingTime}
        />
      </div>

      <div className="grid gap-2">
        <h2 className="text-lg font-semibold">Tutup sementara</h2>
        {status.code === "TEMPORARILY_CLOSED" ? (
          <ReopenControl />
        ) : settings.openingTime ? (
          <>
            <p className="text-sm text-muted-foreground">
              Pesanan baru diblokir sampai Admin membuka kembali atau otomatis
              pada jam buka berikutnya. Pesanan yang sudah dibuat tetap dapat
              dibayar.
            </p>
            <TemporaryCloseForm />
          </>
        ) : (
          <p className="text-sm text-muted-foreground">
            Atur jam operasional terlebih dahulu sebelum menutup sementara.
          </p>
        )}
      </div>
    </section>
  );
}

export default function AdminOperatingHoursPage() {
  return (
    <Suspense fallback={<p role="status">Memuat...</p>}>
      <RoleGate roles={ADMIN_ONLY} path="/admin/operating-hours">
        {() => <OperatingHoursContent />}
      </RoleGate>
    </Suspense>
  );
}
