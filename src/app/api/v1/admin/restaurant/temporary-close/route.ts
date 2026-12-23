import {
  ADMIN_ONLY,
  authorizationErrorResponse,
  authorizeStaffRequest,
} from "@/lib/auth/authorization";
import {
  jsonSuccess,
  readJsonBody,
  validationErrorResponse,
} from "@/lib/http/api-response";
import {
  createRestaurantServiceContext,
  restaurantErrorResponse,
} from "@/modules/restaurant/http";
import { temporaryCloseSchema } from "@/modules/restaurant/schemas";
import { temporarilyCloseRestaurant } from "@/modules/restaurant/service";

export async function POST(request: Request) {
  const authorization = await authorizeStaffRequest(ADMIN_ONLY);
  if (!authorization.ok) return authorizationErrorResponse(authorization);

  const parsed = temporaryCloseSchema.safeParse(await readJsonBody(request));
  if (!parsed.success) {
    return validationErrorResponse(
      parsed.error.issues[0]?.message ?? "Alasan tutup sementara tidak valid.",
    );
  }

  try {
    const settings = await temporarilyCloseRestaurant(
      await createRestaurantServiceContext(),
      parsed.data,
    );
    return jsonSuccess("Restoran ditutup sementara.", settings);
  } catch (error) {
    return restaurantErrorResponse(error);
  }
}
