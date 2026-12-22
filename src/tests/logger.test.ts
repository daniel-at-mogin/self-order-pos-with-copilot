import { afterEach, expect, it, vi } from "vitest";
import { logger } from "@/lib/logging/logger";

afterEach(() => vi.restoreAllMocks());

it("writes structured error events with correlation and excludes extra context", () => {
  const write = vi.spyOn(console, "error").mockImplementation(() => {});
  const context = {
    requestId: "test-request",
    providerPayload: "synthetic-private-payload",
  };

  logger.error("operation_failed", context);

  expect(write).toHaveBeenCalledExactlyOnceWith(
    JSON.stringify({
      level: "error",
      event: "operation_failed",
      requestId: "test-request",
    }),
  );
});
