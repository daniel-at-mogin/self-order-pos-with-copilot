import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getPublicEnv } from "@/lib/env";
import { getServerEnv } from "@/lib/env.server";

vi.mock("server-only", () => ({}));

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://127.0.0.1:54321");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "synthetic-public-key");
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", undefined);
  vi.stubEnv("RESEND_API_KEY", undefined);
  vi.stubEnv("RESEND_FROM_EMAIL", undefined);
  vi.stubEnv("MIDTRANS_SERVER_KEY", undefined);
  vi.stubEnv("MIDTRANS_SIGNATURE_SECRET_KEY", undefined);
  vi.stubEnv("MIDTRANS_IS_PRODUCTION", undefined);
});

afterEach(() => vi.unstubAllEnvs());

describe("environment validation", () => {
  it("reads public configuration without requiring server credentials", () => {
    expect(getPublicEnv()).toEqual({
      NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:54321",
      NEXT_PUBLIC_SUPABASE_ANON_KEY: "synthetic-public-key",
    });
    expect(getServerEnv).toThrow(
      /^Invalid server environment: SUPABASE_SERVICE_ROLE_KEY$/,
    );
  });

  it("reports invalid public configuration without the raw value", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "synthetic-invalid-url");

    expect(getPublicEnv).toThrow(
      /^Invalid public environment: NEXT_PUBLIC_SUPABASE_URL$/,
    );
  });

  it("accepts server configuration without provider credentials", () => {
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "synthetic-service-role-key");

    expect(getServerEnv()).toEqual({
      ...getPublicEnv(),
      SUPABASE_SERVICE_ROLE_KEY: "synthetic-service-role-key",
    });
    expect(getPublicEnv()).not.toHaveProperty("SUPABASE_SERVICE_ROLE_KEY");
  });

  it("reports invalid optional server configuration without the raw value", () => {
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "synthetic-service-role-key");
    vi.stubEnv("MIDTRANS_IS_PRODUCTION", "synthetic-invalid-flag");

    expect(getServerEnv).toThrow(
      /^Invalid server environment: MIDTRANS_IS_PRODUCTION$/,
    );
  });
});
