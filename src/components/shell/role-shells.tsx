import type { ReactNode } from "react";
import {
  AdminMobileNav,
  AdminPageTitle,
  AdminSidebarNav,
} from "@/components/shell/admin-nav";
import { PlainFrame, ShellUser } from "@/components/shell/shell-parts";
import { StaffNav } from "@/components/shell/staff-nav";
import { ADMIN_ONLY, ANY_STAFF_ROLE } from "@/lib/auth/authorization";
import { getStaffAccess, type StaffRole } from "@/lib/auth/profile";

async function allowedProfile(roles: readonly StaffRole[]) {
  const access = await getStaffAccess();
  if (access.status !== "active") return null;
  return roles.includes(access.profile.role) ? access.profile : null;
}

/**
 * The shell only decides whether navigation is shown. Each page still
 * enforces access through `RoleGate`, which renders the denied/forbidden view.
 */
export async function AdminShell({ children }: { children: ReactNode }) {
  const profile = await allowedProfile(ADMIN_ONLY);
  if (!profile) return <PlainFrame>{children}</PlainFrame>;

  return (
    <div className="flex min-h-screen w-full">
      <aside className="hidden w-64 shrink-0 border-r bg-background lg:block">
        <div className="sticky top-0 flex h-screen flex-col gap-6 overflow-y-auto p-4">
          <p className="px-3 text-lg font-semibold">Admin Restoran</p>
          <AdminSidebarNav />
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 flex h-16 items-center gap-3 border-b bg-background px-4 lg:px-6">
          <AdminMobileNav />
          <AdminPageTitle />
          <div className="ml-auto">
            <ShellUser profile={profile} />
          </div>
        </header>
        <main className="flex-1 p-4 lg:p-6">{children}</main>
      </div>
    </div>
  );
}

export async function StaffShell({ children }: { children: ReactNode }) {
  const profile = await allowedProfile(ANY_STAFF_ROLE);
  if (!profile) return <PlainFrame>{children}</PlainFrame>;

  return (
    <div className="flex min-h-screen w-full flex-col">
      <header className="sticky top-0 z-10 border-b bg-background">
        <div className="flex h-16 items-center gap-3 px-4">
          <p className="text-lg font-semibold">Dapur</p>
          <div className="ml-auto">
            <ShellUser profile={profile} />
          </div>
        </div>
        <div className="px-2 pb-2">
          <StaffNav />
        </div>
      </header>
      <main className="flex-1 p-4">{children}</main>
    </div>
  );
}
