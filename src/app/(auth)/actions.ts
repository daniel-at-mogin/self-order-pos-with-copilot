"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type { AuthActionState } from "@/lib/auth/action-state";
import { RESET_REQUESTED_MESSAGE } from "@/lib/auth/action-state";
import { safeNextPath } from "@/lib/auth/redirect";
import {
  forgotPasswordSchema,
  loginSchema,
  resetPasswordSchema,
} from "@/lib/auth/schemas";
import { logger } from "@/lib/logging/logger";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const INVALID_CREDENTIALS = "Email atau password salah.";
const RATE_LIMITED = "Terlalu banyak percobaan. Coba lagi beberapa saat lagi.";
const UNEXPECTED = "Terjadi kesalahan. Coba lagi.";

function fieldErrorsFrom(issues: { path: PropertyKey[]; message: string }[]) {
  const fieldErrors: Record<string, string> = {};
  for (const issue of issues) {
    const field = String(issue.path[0]);
    fieldErrors[field] ??= issue.message;
  }
  return fieldErrors;
}

export async function login(
  _previous: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const values = { email: String(formData.get("email") ?? "") };
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return {
      status: "error",
      fieldErrors: fieldErrorsFrom(parsed.error.issues),
      values,
    };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);

  if (error) {
    // Every failure shares one public message; rate limiting is visible only in server logs.
    logger.warn(
      error.status === 429 ? "auth_login_rate_limited" : "auth_login_failed",
    );
    return { status: "error", message: INVALID_CREDENTIALS, values };
  }

  redirect(safeNextPath(formData.get("next")));
}

export async function requestPasswordReset(
  _previous: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const parsed = forgotPasswordSchema.safeParse({
    email: formData.get("email"),
  });
  if (!parsed.success) {
    return {
      status: "error",
      fieldErrors: fieldErrorsFrom(parsed.error.issues),
      values: { email: String(formData.get("email") ?? "") },
    };
  }

  const requestHeaders = await headers();
  const origin =
    requestHeaders.get("origin") ??
    `${requestHeaders.get("x-forwarded-proto") ?? "http"}://${requestHeaders.get("host")}`;

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.resetPasswordForEmail(
    parsed.data.email,
    { redirectTo: `${origin}/auth/callback?next=/reset-password` },
  );

  // Responses never reveal whether the email belongs to an account.
  if (error) logger.warn("auth_password_reset_request_failed");
  return { status: "success", message: RESET_REQUESTED_MESSAGE };
}

export async function updatePassword(
  _previous: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const parsed = resetPasswordSchema.safeParse({
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });
  if (!parsed.success) {
    return {
      status: "error",
      fieldErrors: fieldErrorsFrom(parsed.error.issues),
    };
  }

  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) {
    return {
      status: "error",
      message:
        "Sesi reset password tidak valid atau sudah kedaluwarsa. Minta tautan baru.",
    };
  }

  const { error } = await supabase.auth.updateUser({
    password: parsed.data.password,
  });
  if (error) {
    if (error.code === "same_password") {
      return {
        status: "error",
        fieldErrors: {
          password: "Password baru harus berbeda dari password sebelumnya.",
        },
      };
    }
    if (error.status === 429) return { status: "error", message: RATE_LIMITED };
    logger.error("auth_password_update_failed");
    return { status: "error", message: UNEXPECTED };
  }

  redirect("/account");
}

export async function logout(): Promise<void> {
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signOut({ scope: "local" });
  if (error) logger.warn("auth_logout_failed");
  redirect("/login");
}
