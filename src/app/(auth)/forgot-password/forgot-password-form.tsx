"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { INITIAL_AUTH_ACTION_STATE } from "@/lib/auth/action-state";
import { requestPasswordReset } from "../actions";
import { FormField, FormMessage } from "../form-field";

export function ForgotPasswordForm() {
  const [state, formAction, pending] = useActionState(
    requestPasswordReset,
    INITIAL_AUTH_ACTION_STATE,
  );

  if (state.status === "success") {
    return (
      <div className="grid gap-4">
        <FormMessage status={state.status} message={state.message} />
        <Link
          href="/login"
          className="text-sm text-primary underline-offset-4 hover:underline"
        >
          Kembali ke halaman masuk
        </Link>
      </div>
    );
  }

  return (
    <form action={formAction} className="grid gap-4" noValidate>
      <FormField
        name="email"
        type="email"
        label="Email"
        autoComplete="email"
        defaultValue={state.values?.email}
        error={state.fieldErrors?.email}
        required
      />
      <FormMessage status={state.status} message={state.message} />
      <Button type="submit" disabled={pending}>
        {pending ? "Mengirim..." : "Kirim tautan reset"}
      </Button>
      <Link
        href="/login"
        className="text-center text-sm text-primary underline-offset-4 hover:underline"
      >
        Kembali ke halaman masuk
      </Link>
    </form>
  );
}
