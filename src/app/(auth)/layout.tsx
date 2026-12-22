import type { ReactNode } from "react";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-muted/40 px-4 py-12">
      <section className="w-full max-w-sm rounded-xl border border-border bg-card p-6 shadow-sm">
        {children}
      </section>
    </main>
  );
}
