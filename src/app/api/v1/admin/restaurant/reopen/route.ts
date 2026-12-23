import {
  ADMIN_ONLY,
  authorizationErrorResponse,
  authorizeStaffRequest,
} from "@/lib/auth/authorization";
import { jsonSuccess } from "@/lib/http/api-response";
import {
  createRestaurantServiceContext,
  restaurantErrorResponse,
} from "@/modules/restaurant/http";
import { reopenRestaurant } from "@/modules/restaurant/service";

export async function POST() {
  const authorization = await authorizeStaffRequest(ADMIN_ONLY);
  if (!authorization.ok) return authorizationErrorResponse(authorization);

  try {
    const settings = await reopenRestaurant(
      await createRestaurantServiceContext(),
    );
    return jsonSuccess("Restoran dibuka kembali.", settings);
  } catch (error) {
    return restaurantErrorResponse(error);
  }
}
