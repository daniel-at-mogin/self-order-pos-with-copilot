import type { Metadata } from "next";
import { Suspense } from "react";
import { RoleGate } from "@/components/auth/role-gate";
import { ANY_STAFF_ROLE } from "@/lib/auth/authorization";

export const metadata: Metadata = { title: "Antrean Pesanan" };

export default function StaffQueuePage() {
  return (
    <Suspense fallback={<p role="status">Memuat...</p>}>
      <RoleGate roles={ANY_STAFF_ROLE} path="/staff">
        {() => (
          <section className="grid gap-2">
            <h1 className="text-2xl font-semibold">Antrean Pesanan</h1>
            <p className="text-base text-muted-foreground">
              Antrean pesanan dapur akan tersedia pada tahap berikutnya.
            </p>
          </section>
        )}
      </RoleGate>
    </Suspense>
  );
}
