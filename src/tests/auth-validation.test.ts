import { describe, expect, it } from "vitest";
import { safeNextPath } from "@/lib/auth/redirect";
import {
  loginSchema,
  passwordSchema,
  resetPasswordSchema,
} from "@/lib/auth/schemas";

describe("password policy", () => {
  it.each(["abcdefg1", "Rahasia123", "kata sandi 9"])("accepts %s", (value) => {
    expect(passwordSchema.safeParse(value).success).toBe(true);
  });

  it.each(["abcdefgh", "12345678", "abc1234", "a1".repeat(37)])(
    "rejects %s",
    (value) => {
      expect(passwordSchema.safeParse(value).success).toBe(false);
    },
  );

  it("requires matching confirmation", () => {
    const result = resetPasswordSchema.safeParse({
      password: "abcdefg1",
      confirmPassword: "abcdefg2",
    });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.path).toEqual(["confirmPassword"]);
  });
});

it("normalizes login email", () => {
  expect(
    loginSchema.parse({ email: "  Admin@Example.COM ", password: "x" }).email,
  ).toBe("admin@example.com");
});

describe("safeNextPath", () => {
  it.each([
    ["/account", "/account"],
    ["/account?tab=1", "/account?tab=1"],
    ["/reset-password", "/reset-password"],
  ])("keeps same-origin path %s", (value, expected) => {
    expect(safeNextPath(value)).toBe(expected);
  });

  it.each([
    undefined,
    null,
    "",
    "account",
    "https://evil.example/account",
    "//evil.example/account",
    "/\\evil.example",
    "javascript:alert(1)",
  ])("falls back for %s", (value) => {
    expect(safeNextPath(value)).toBe("/account");
  });
});
