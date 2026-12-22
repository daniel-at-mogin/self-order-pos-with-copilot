import type { ReactNode } from "react";
import { logout } from "@/app/(auth)/actions";
import { Button } from "@/components/ui/button";
import type { StaffProfile } from "@/lib/auth/profile";
import { ROLE_LABELS } from "@/lib/navigation/staff-navigation";

export function ShellUser({ profile }: { profile: StaffProfile }) {
  return (
    <div className="flex items-center gap-3">
      <div className="hidden text-right sm:block">
        <p className="text-sm font-medium">{profile.name}</p>
        <p className="text-xs text-muted-foreground">
          {ROLE_LABELS[profile.role]}
        </p>
      </div>
      <form action={logout}>
        <Button type="submit" variant="outline">
          Keluar
        </Button>
      </form>
    </div>
  );
}

// Used while the session is checked and when the user may not see the shell navigation.
export function PlainFrame({ children }: { children: ReactNode }) {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center px-4 py-12">
      {children}
    </main>
  );
}

export function ShellLoading() {
  return (
    <PlainFrame>
      <p role="status" className="text-sm">
        Memuat...
      </p>
    </PlainFrame>
  );
}
