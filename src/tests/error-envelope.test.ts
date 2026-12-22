import { expect, it } from "vitest";
import { createErrorEnvelope } from "@/lib/http/error-envelope";

it("preserves the error contract with or without a request ID", () => {
  const error = {
    code: "VALIDATION_FAILED",
    message: "Check the submitted fields.",
  };

  expect(createErrorEnvelope(error.code, error.message)).toEqual({ error });
  expect(
    createErrorEnvelope(error.code, error.message, "test-request"),
  ).toEqual({ error: { ...error, requestId: "test-request" } });
});
