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
import { operatingHoursSchema } from "@/modules/restaurant/schemas";
import {
  getRestaurantSettings,
  updateOperatingHours,
} from "@/modules/restaurant/service";

export async function GET() {
  const authorization = await authorizeStaffRequest(ADMIN_ONLY);
  if (!authorization.ok) return authorizationErrorResponse(authorization);

  try {
    const settings = await getRestaurantSettings(
      await createRestaurantServiceContext(),
    );
    return jsonSuccess("Jam operasional berhasil dimuat.", settings);
  } catch (error) {
    return restaurantErrorResponse(error);
  }
}

export async function PUT(request: Request) {
  const authorization = await authorizeStaffRequest(ADMIN_ONLY);
  if (!authorization.ok) return authorizationErrorResponse(authorization);

  const parsed = operatingHoursSchema.safeParse(await readJsonBody(request));
  if (!parsed.success) {
    return validationErrorResponse(
      parsed.error.issues[0]?.message ?? "Jam operasional tidak valid.",
    );
  }

  try {
    const settings = await updateOperatingHours(
      await createRestaurantServiceContext(),
      parsed.data,
    );
    return jsonSuccess("Jam operasional berhasil disimpan.", settings);
  } catch (error) {
    return restaurantErrorResponse(error);
  }
}
