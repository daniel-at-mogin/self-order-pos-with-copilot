export type RestaurantActionState =
  { status: "idle" } | { status: "success" | "error"; message: string };

export const INITIAL_RESTAURANT_ACTION_STATE: RestaurantActionState = {
  status: "idle",
};
