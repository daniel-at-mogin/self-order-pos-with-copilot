import type { Metadata } from "next";
import { Suspense } from "react";
import { Button } from "@/components/ui/button";
import { requireAuthenticatedUser } from "@/lib/auth/session";
import { logout } from "../(auth)/actions";

export const metadata: Metadata = { title: "Akun" };

async function AccountDetails() {
  const user = await requireAuthenticatedUser("/account");

  return (
    <div className="grid gap-4">
      <p className="text-sm">
        Masuk sebagai <span className="font-medium">{user.email}</span>
      </p>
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
