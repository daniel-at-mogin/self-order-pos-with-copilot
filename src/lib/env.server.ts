import "server-only";

import { z } from "zod";
import { getPublicEnv } from "./env";

const serverEnvSchema = z.object({
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
  RESEND_API_KEY: z.string().min(1).optional(),
  RESEND_FROM_EMAIL: z.email().optional(),
  MIDTRANS_SERVER_KEY: z.string().min(1).optional(),
  MIDTRANS_SIGNATURE_SECRET_KEY: z.string().min(1).optional(),
  MIDTRANS_IS_PRODUCTION: z.enum(["true", "false"]).optional(),
});

export function getServerEnv() {
  const publicEnv = getPublicEnv();
  const result = serverEnvSchema.safeParse(process.env);

  if (!result.success) {
    const invalidFields = result.error.issues.map((issue) => issue.path[0]);
    throw new Error(`Invalid server environment: ${invalidFields.join(", ")}`);
  }

  return { ...publicEnv, ...result.data };
}

const appBaseUrlSchema = z.url({ protocol: /^https?$/ });

/**
 * Public origin used in printed table QR codes. Kept separate from
 * getServerEnv so QR features do not require provider credentials.
 */
export function getAppBaseUrl(): string {
  const result = appBaseUrlSchema.safeParse(process.env.APP_BASE_URL);
  if (!result.success) {
    throw new Error("Invalid server environment: APP_BASE_URL");
  }
  return result.data.replace(/\/+$/, "");
}
