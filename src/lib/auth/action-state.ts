export type AuthActionState = {
  status: "idle" | "error" | "success";
  message?: string;
  fieldErrors?: Partial<Record<string, string>>;
  // Non-secret values echoed back so a failed submission keeps user input.
  values?: { email?: string };
};

export const INITIAL_AUTH_ACTION_STATE: AuthActionState = { status: "idle" };

export const RESET_REQUESTED_MESSAGE =
  "Jika email terdaftar, kami telah mengirim tautan untuk mengatur ulang password.";
