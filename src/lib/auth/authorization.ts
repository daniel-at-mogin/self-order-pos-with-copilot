import "server-only";

import {
  getStaffAccess,
  requireStaffAccess,
  type StaffProfile,
  type StaffRole,
} from "@/lib/auth/profile";
import { createErrorEnvelope } from "@/lib/http/error-envelope";
import { logger } from "@/lib/logging/logger";

export const ANY_STAFF_ROLE = [
  "ADMIN",
  "STAFF",
] as const satisfies readonly StaffRole[];
export const ADMIN_ONLY = ["ADMIN"] as const satisfies readonly StaffRole[];

export type PageAuthorization =
  | { status: "authorized"; profile: StaffProfile }
  | { status: "denied" }
  | { status: "forbidden" };

/**
 * Page/layout guard. Redirects signed-out users to login; returns `denied`
 * for a missing or inactive profile and `forbidden` for a role mismatch so
 * the caller renders a no-data view.
 */
export async function requireRole(
  allowedRoles: readonly StaffRole[],
  nextPath: string,
): Promise<PageAuthorization> {
  const access = await requireStaffAccess(nextPath);
  if (access.status === "denied") return { status: "denied" };

  if (!allowedRoles.includes(access.profile.role)) {
    logger.warn("staff_role_forbidden");
    return { status: "forbidden" };
  }
  return { status: "authorized", profile: access.profile };
}

export type AuthorizationErrorCode = "UNAUTHENTICATED" | "FORBIDDEN";

export type StaffAuthorization =
  | { ok: true; profile: StaffProfile }
  | {
      ok: false;
      httpStatus: 401 | 403;
      code: AuthorizationErrorCode;
      message: string;
    };

const UNAUTHENTICATED = {
  ok: false,
  httpStatus: 401,
  code: "UNAUTHENTICATED",
  message: "Silakan masuk terlebih dahulu.",
} as const;

// Inactive profiles and role mismatches share one response so account state is not revealed.
const FORBIDDEN = {
  ok: false,
  httpStatus: 403,
  code: "FORBIDDEN",
  message: "Anda tidak memiliki akses.",
} as const;

/**
 * Guard for Route Handlers and Server Actions. Re-reads the active profile
 * from the database on every call; JWT role claims are never trusted.
 */
export async function authorizeStaffRequest(
  allowedRoles: readonly StaffRole[],
): Promise<StaffAuthorization> {
  const access = await getStaffAccess();
  if (access.status === "unauthenticated") return UNAUTHENTICATED;
  if (access.status === "denied") return FORBIDDEN;

  if (!allowedRoles.includes(access.profile.role)) {
    logger.warn("staff_role_forbidden");
    return FORBIDDEN;
  }
  return { ok: true, profile: access.profile };
}

export function authorizationErrorResponse(
  failure: Extract<StaffAuthorization, { ok: false }>,
  requestId?: string,
): Response {
  return Response.json(
    createErrorEnvelope(failure.code, failure.message, requestId),
    {
      status: failure.httpStatus,
      headers: { "Cache-Control": "private, no-store" },
    },
  );
}
