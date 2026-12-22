import type { Metadata } from "next";
import { Suspense } from "react";
import { ForgotPasswordForm } from "./forgot-password-form";

export const metadata: Metadata = { title: "Lupa Password" };

async function InvalidLinkNotice({
  searchParams,
}: Pick<PageProps<"/forgot-password">, "searchParams">) {
  const { error } = await searchParams;
  if (error !== "invalid_link") return null;
  return (
    <p role="alert" className="text-sm text-destructive">
      Tautan reset tidak valid atau sudah kedaluwarsa. Minta tautan baru di
      bawah ini.
    </p>
  );
}

export default function ForgotPasswordPage({
  searchParams,
}: PageProps<"/forgot-password">) {
  return (
    <div className="grid gap-6">
      <header className="grid gap-1">
        <h1 className="text-2xl font-semibold">Lupa Password</h1>
        <p className="text-sm text-muted-foreground">
          Masukkan email akun Anda. Kami akan mengirim tautan untuk mengatur
          ulang password.
        </p>
      </header>
      <Suspense fallback={null}>
        <InvalidLinkNotice searchParams={searchParams} />
      </Suspense>
      <ForgotPasswordForm />
    </div>
  );
}
