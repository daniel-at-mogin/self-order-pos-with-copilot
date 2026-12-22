import "server-only";

import { headers } from "next/headers";

/** Supabase redirects the emailed reset link here; the callback then opens the reset form. */
export async function passwordResetRedirectUrl(): Promise<string> {
  const requestHeaders = await headers();
  const origin =
    requestHeaders.get("origin") ??
    `${requestHeaders.get("x-forwarded-proto") ?? "http"}://${requestHeaders.get("host")}`;
  return `${origin}/auth/callback?next=/reset-password`;
}
