import "server-only";

import { io } from "next/cache";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type AuthenticatedUser = {
  id: string;
  email: string | null;
};

/**
 * Verifies the session with the Supabase Auth server. Use this, not the
 * proxy's cookie check, before rendering or mutating protected data.
 */
export async function getAuthenticatedUser(): Promise<AuthenticatedUser | null> {
  // supabase-js reads the clock; keep session checks out of every prerender.
  await io();
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getUser();

  if (error || !data.user) return null;
  return { id: data.user.id, email: data.user.email ?? null };
}

export async function requireAuthenticatedUser(
  nextPath: string,
): Promise<AuthenticatedUser> {
  const user = await getAuthenticatedUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(nextPath)}`);
  return user;
}
