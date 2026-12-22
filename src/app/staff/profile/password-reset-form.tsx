"use client";

import { useActionState } from "react";
import { FormMessage } from "@/app/(auth)/form-field";
import { Button } from "@/components/ui/button";
import { sendOwnPasswordReset, type OwnPasswordResetState } from "./actions";

const INITIAL_STATE: OwnPasswordResetState = { status: "idle" };

export function PasswordResetForm() {
  const [state, formAction, pending] = useActionState(
    sendOwnPasswordReset,
    INITIAL_STATE,
  );

  return (
    <form action={formAction} className="grid gap-3">
      <FormMessage
        status={state.status}
        message={state.status === "idle" ? undefined : state.message}
      />
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? "Mengirim..." : "Kirim tautan reset password"}
      </Button>
    </form>
  );
}
