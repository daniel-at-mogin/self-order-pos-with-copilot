export type TableActionState =
  { status: "idle" } | { status: "success" | "error"; message: string };

export const INITIAL_TABLE_ACTION_STATE: TableActionState = { status: "idle" };
