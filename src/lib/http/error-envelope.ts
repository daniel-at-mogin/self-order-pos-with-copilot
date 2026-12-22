export type ErrorEnvelope = {
  error: {
    code: string;
    message: string;
    requestId?: string;
  };
};

export function createErrorEnvelope(
  code: string,
  publicMessage: string,
  requestId?: string,
): ErrorEnvelope {
  return {
    error: {
      code,
      message: publicMessage,
      ...(requestId ? { requestId } : {}),
    },
  };
}
