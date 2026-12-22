import { logout } from "@/app/(auth)/actions";
import { Button } from "@/components/ui/button";

// Same message for a missing or inactive profile so account state is not revealed.
export function AccessDenied() {
  return (
    <div className="grid gap-4" role="alert">
      <h2 className="text-lg font-semibold">Akses ditolak</h2>
      <p className="text-sm">
        Akun ini tidak memiliki akses staf yang aktif. Hubungi Admin restoran.
      </p>
      <form action={logout}>
        <Button type="submit" variant="outline">
          Keluar
        </Button>
      </form>
    </div>
  );
}
