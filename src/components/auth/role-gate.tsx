import type { ReactNode } from "react";
import { AccessDenied } from "@/components/auth/access-denied";
import { Forbidden } from "@/components/auth/forbidden";
import { requireRole } from "@/lib/auth/authorization";
import type { StaffProfile, StaffRole } from "@/lib/auth/profile";

type RoleGateProps = {
  roles: readonly StaffRole[];
  /** Return path used for the login redirect when signed out. */
  path: string;
  children: (profile: StaffProfile) => ReactNode;
};

/**
 * Page-level guard. Layouts do not re-run on client navigation, so every
 * protected page renders its content through this gate.
 */
export async function RoleGate({ roles, path, children }: RoleGateProps) {
  const result = await requireRole(roles, path);
  if (result.status === "denied") return <AccessDenied />;
  if (result.status === "forbidden") return <Forbidden />;
  return children(result.profile);
}
