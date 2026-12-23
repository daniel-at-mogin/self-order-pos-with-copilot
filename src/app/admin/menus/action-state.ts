export type CatalogActionState =
  { status: "idle" } | { status: "success" | "error"; message: string };

export const INITIAL_CATALOG_ACTION_STATE: CatalogActionState = {
  status: "idle",
};
