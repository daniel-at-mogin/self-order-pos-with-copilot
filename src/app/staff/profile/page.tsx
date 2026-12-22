import type { Metadata } from "next";
import { Suspense } from "react";
import { RoleGate } from "@/components/auth/role-gate";
import { ANY_STAFF_ROLE } from "@/lib/auth/authorization";
import { ROLE_LABELS } from "@/lib/navigation/staff-navigation";
import { PasswordResetForm } from "./password-reset-form";

export const metadata: Metadata = { title: "Profil Akun" };

export default function StaffProfilePage() {
  return (
    <Suspense fallback={<p role="status">Memuat...</p>}>
      <RoleGate roles={ANY_STAFF_ROLE} path="/staff/profile">
        {(profile) => (
          <section className="grid max-w-md gap-6">
            <h1 className="text-2xl font-semibold">Profil Akun</h1>
            <dl className="grid gap-3 text-base">
              <div>
                <dt className="text-sm text-muted-foreground">Nama</dt>
                <dd className="font-medium">{profile.name}</dd>
              </div>
              <div>
                <dt className="text-sm text-muted-foreground">Email</dt>
                <dd className="font-medium">{profile.email}</dd>
              </div>
              <div>
                <dt className="text-sm text-muted-foreground">Peran</dt>
                <dd className="font-medium">{ROLE_LABELS[profile.role]}</dd>
              </div>
            </dl>
            <p className="text-sm text-muted-foreground">
              Nama dan email hanya dapat diubah oleh Admin.
            </p>
            <div className="grid gap-2">
              <h2 className="text-lg font-semibold">Password</h2>
              <p className="text-sm text-muted-foreground">
                Kami akan mengirim tautan untuk mengatur password baru ke email
                akun Anda.
              </p>
              <PasswordResetForm />
            </div>
          </section>
        )}
      </RoleGate>
    </Suspense>
  );
}
