import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getAuthenticatedUser } from "@/lib/auth/session";
import { ResetPasswordForm } from "./reset-password-form";

export const metadata: Metadata = { title: "Atur Password Baru" };

async function ResetPasswordContent() {
  const user = await getAuthenticatedUser();

  if (!user) {
    return (
      <div className="grid gap-4">
        <p role="alert" className="text-sm text-destructive">
          Tautan reset tidak valid atau sudah kedaluwarsa.
        </p>
        <Link
          href="/forgot-password"
          className="text-sm text-primary underline-offset-4 hover:underline"
        >
          Minta tautan baru
        </Link>
      </div>
    );
  }

  return <ResetPasswordForm />;
}

export default function ResetPasswordPage() {
  return (
    <div className="grid gap-6">
      <header className="grid gap-1">
        <h1 className="text-2xl font-semibold">Atur Password Baru</h1>
        <p className="text-sm text-muted-foreground">
          Buat password baru untuk akun Anda.
        </p>
      </header>
      <Suspense fallback={<p className="text-sm">Memuat...</p>}>
        <ResetPasswordContent />
      </Suspense>
    </div>
  );
}
