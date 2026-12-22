import type { Metadata } from "next";
import { Suspense } from "react";
import { safeNextPath } from "@/lib/auth/redirect";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Masuk" };

async function LoginFormWithNext({
  searchParams,
}: Pick<PageProps<"/login">, "searchParams">) {
  const { next } = await searchParams;
  return <LoginForm next={safeNextPath(next)} />;
}

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <div className="grid gap-6">
      <header className="grid gap-1">
        <h1 className="text-2xl font-semibold">Masuk</h1>
        <p className="text-sm text-muted-foreground">
          Masuk dengan akun Admin atau Staff.
        </p>
      </header>
      <Suspense fallback={<p className="text-sm">Memuat...</p>}>
        <LoginFormWithNext searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
