import type { Metadata } from "next";
import { Suspense } from "react";
import { RoleRouter } from "@/components/auth/role-router";

export const metadata: Metadata = { title: "Akun" };

// Default post-login destination; routes each user to their role's home page.
export default function AccountPage() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center gap-6 px-4 py-12">
      <Suspense fallback={<p role="status">Mengalihkan...</p>}>
        <RoleRouter />
      </Suspense>
    </main>
  );
}
