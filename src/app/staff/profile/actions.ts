"use server";

import {
  authorizeStaffRequest,
  ANY_STAFF_ROLE,
} from "@/lib/auth/authorization";
import { passwordResetRedirectUrl } from "@/lib/auth/password-reset";
import { getAuthenticatedUser } from "@/lib/auth/session";
import { logger } from "@/lib/logging/logger";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type OwnPasswordResetState =
  { status: "idle" } | { status: "success" | "error"; message: string };

const FAILED = "Gagal mengirim tautan reset password. Coba lagi.";
const RATE_LIMITED = "Terlalu banyak percobaan. Coba lagi beberapa saat lagi.";

/**
 * Sends a reset link to the signed-in user's own Auth email. The address is
 * never taken from form input, so this cannot target another account.
 */
export async function sendOwnPasswordReset(): Promise<OwnPasswordResetState> {
  const authorization = await authorizeStaffRequest(ANY_STAFF_ROLE);
  if (!authorization.ok) {
    return { status: "error", message: authorization.message };
  }

  const user = await getAuthenticatedUser();
  if (!user?.email) {
    logger.warn("staff_password_reset_missing_email");
    return { status: "error", message: FAILED };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.resetPasswordForEmail(user.email, {
    redirectTo: await passwordResetRedirectUrl(),
  });
  if (error) {
    if (error.status === 429) return { status: "error", message: RATE_LIMITED };
    logger.error("staff_password_reset_failed");
    return { status: "error", message: FAILED };
  }

  return {
    status: "success",
    message: `Tautan reset password telah dikirim ke ${user.email}.`,
  };
}
