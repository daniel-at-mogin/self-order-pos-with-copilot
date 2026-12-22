import "server-only";

import { redirect } from "next/navigation";
import { cache } from "react";
import { getAuthenticatedUser } from "@/lib/auth/session";
import { logger } from "@/lib/logging/logger";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Enums } from "@/lib/supabase/database.types";

export type StaffRole = Enums<"staff_role">;

export type StaffProfile = {
  id: string;
  authUserId: string;
  name: string;
  email: string;
  role: StaffRole;
  isActive: boolean;
};

export type StaffAccess =
  | { status: "unauthenticated" }
  | { status: "denied" }
  | { status: "active"; profile: StaffProfile };

/**
 * Resolves the signed-in user's staff profile on every request so a
 * deactivated account loses access immediately, regardless of existing JWT
 * claims. Memoized per server request so a layout and its page share one
 * lookup.
 */
export const getStaffAccess = cache(async (): Promise<StaffAccess> => {
  const user = await getAuthenticatedUser();
  if (!user) return { status: "unauthenticated" };

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("staff_profiles")
    .select("id, auth_user_id, name, email, role, is_active")
    .eq("auth_user_id", user.id)
    .maybeSingle();

  if (error) {
    logger.error("staff_profile_lookup_failed");
    throw new Error("Staff profile lookup failed");
  }

  if (!data || !data.is_active) {
    logger.warn("staff_access_denied");
    return { status: "denied" };
  }

  return {
    status: "active",
    profile: {
      id: data.id,
      authUserId: data.auth_user_id,
      name: data.name,
      email: data.email,
      role: data.role,
      isActive: data.is_active,
    },
  };
});

export async function requireStaffAccess(
  nextPath: string,
): Promise<Exclude<StaffAccess, { status: "unauthenticated" }>> {
  const access = await getStaffAccess();
  if (access.status === "unauthenticated") {
    redirect(`/login?next=${encodeURIComponent(nextPath)}`);
  }
  return access;
}
