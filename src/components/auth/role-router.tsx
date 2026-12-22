import { redirect } from "next/navigation";
import { AccessDenied } from "@/components/auth/access-denied";
import { requireStaffAccess } from "@/lib/auth/profile";
import { ROLE_HOME_PATHS } from "@/lib/navigation/staff-navigation";

/** Sends an active user to their role's home page; signed-out users go to login. */
export async function RoleRouter() {
  const access = await requireStaffAccess("/account");
  if (access.status === "denied") return <AccessDenied />;
  redirect(ROLE_HOME_PATHS[access.profile.role]);
}
