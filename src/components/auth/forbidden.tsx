import { logout } from "@/app/(auth)/actions";
import { Button } from "@/components/ui/button";

// Shown when an active user opens a page their role cannot access. No page data is rendered.
export function Forbidden() {
  return (
    <div className="grid gap-4" role="alert">
      <h2 className="text-lg font-semibold">Akses ditolak</h2>
      <p className="text-sm">Anda tidak memiliki akses ke halaman ini.</p>
      <form action={logout}>
        <Button type="submit" variant="outline">
          Keluar
        </Button>
      </form>
    </div>
  );
}
