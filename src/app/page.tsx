import { Button } from "@/components/ui/button";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-5xl items-center px-4 py-16 sm:px-6">
      <section className="rounded-xl border border-border bg-card p-8 shadow-sm">
        <p className="text-sm font-medium text-primary">Foundation ready</p>
        <h1 className="mt-2 text-3xl font-bold text-foreground">
          QR Restaurant Ordering System
        </h1>
        <p className="mt-3 max-w-xl text-muted-foreground">
          Next.js App Router, TypeScript, Tailwind CSS, and shadcn/ui
          foundation.
        </p>
        <Button className="mt-6" type="button">
          Continue
        </Button>
      </section>
    </main>
  );
}
