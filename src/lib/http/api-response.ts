import { createErrorEnvelope } from "@/lib/http/error-envelope";

export const NO_STORE_HEADERS = { "Cache-Control": "private, no-store" };

export function jsonSuccess(message: string, data: unknown, status = 200) {
  return Response.json(
    { status: "success", message, data },
    { status, headers: NO_STORE_HEADERS },
  );
}

export function validationErrorResponse(message: string) {
  return Response.json(createErrorEnvelope("VALIDATION_ERROR", message), {
    status: 422,
    headers: NO_STORE_HEADERS,
  });
}

export async function readJsonBody(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return undefined;
  }
}
