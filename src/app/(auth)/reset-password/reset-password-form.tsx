"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { INITIAL_AUTH_ACTION_STATE } from "@/lib/auth/action-state";
import { PASSWORD_RULE_MESSAGE } from "@/lib/auth/schemas";
import { updatePassword } from "../actions";
import { FormField, FormMessage } from "../form-field";

export function ResetPasswordForm() {
  const [state, formAction, pending] = useActionState(
    updatePassword,
    INITIAL_AUTH_ACTION_STATE,
  );

  return (
    <form action={formAction} className="grid gap-4" noValidate>
      <FormField
        name="password"
        type="password"
        label="Password baru"
        autoComplete="new-password"
        hint={PASSWORD_RULE_MESSAGE}
        error={state.fieldErrors?.password}
        required
      />
      <FormField
        name="confirmPassword"
        type="password"
        label="Konfirmasi password baru"
        autoComplete="new-password"
        error={state.fieldErrors?.confirmPassword}
        required
      />
      <FormMessage status={state.status} message={state.message} />
      <Button type="submit" disabled={pending}>
        {pending ? "Menyimpan..." : "Simpan password"}
      </Button>
    </form>
  );
}
