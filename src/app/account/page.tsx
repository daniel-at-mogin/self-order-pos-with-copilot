import type { Metadata } from "next";
import { Suspense } from "react";
import { AccessDenied } from "@/components/auth/access-denied";
import { Button } from "@/components/ui/button";
import { requireStaffAccess } from "@/lib/auth/profile";
import { logout } from "../(auth)/actions";

export const metadata: Metadata = { title: "Akun" };

const ROLE_LABELS = { ADMIN: "Admin", STAFF: "Staff" } as const;

async function AccountDetails() {
  const access = await requireStaffAccess("/account");
  if (access.status === "denied") return <AccessDenied />;

  const { profile } = access;

  return (
    <div className="grid gap-4">
      <dl className="grid gap-2 text-sm">
        <div>
          <dt className="text-muted-foreground">Nama</dt>
          <dd className="font-medium">{profile.name}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Email</dt>
          <dd className="font-medium">{profile.email}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Peran</dt>
          <dd className="font-medium">{ROLE_LABELS[profile.role]}</dd>
        </div>
      </dl>
      <form action={logout}>
        <Button type="submit" variant="outline">
          Keluar
        </Button>
      </form>
    </div>
  );
}

// Temporary signed-in landing page until role-based navigation is added.
export default function AccountPage() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center gap-6 px-4 py-12">
      <h1 className="text-2xl font-semibold">Akun</h1>
      <Suspense fallback={<p className="text-sm">Memuat...</p>}>
        <AccountDetails />
      </Suspense>
    </main>
  );
}
