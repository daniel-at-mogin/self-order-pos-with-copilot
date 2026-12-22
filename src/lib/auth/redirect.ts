export const DEFAULT_SIGNED_IN_PATH = "/account";

const BASE = "http://internal.invalid";

/**
 * Accepts only same-origin, absolute paths so `next` parameters cannot send
 * users to another site after authentication.
 */
export function safeNextPath(
  value: unknown,
  fallback: string = DEFAULT_SIGNED_IN_PATH,
): string {
  if (typeof value !== "string" || !value.startsWith("/")) return fallback;
  if (value.startsWith("//") || value.includes("\\")) return fallback;

  try {
    const url = new URL(value, BASE);
    if (url.origin !== BASE) return fallback;
    return `${url.pathname}${url.search}`;
  } catch {
    return fallback;
  }
}
