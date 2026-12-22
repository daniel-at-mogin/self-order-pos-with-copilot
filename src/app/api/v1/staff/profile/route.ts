import {
  ANY_STAFF_ROLE,
  authorizationErrorResponse,
  authorizeStaffRequest,
} from "@/lib/auth/authorization";

export async function GET() {
  const authorization = await authorizeStaffRequest(ANY_STAFF_ROLE);
  if (!authorization.ok) return authorizationErrorResponse(authorization);

  const { id, name, email, role } = authorization.profile;
  return Response.json(
    {
      status: "success",
      message: "Profil staf berhasil dimuat.",
      data: { id, name, email, role },
    },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
