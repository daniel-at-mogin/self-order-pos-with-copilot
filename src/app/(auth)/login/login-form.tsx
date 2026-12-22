"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { INITIAL_AUTH_ACTION_STATE } from "@/lib/auth/action-state";
import { login } from "../actions";
import { FormField, FormMessage } from "../form-field";

export function LoginForm({ next }: { next: string }) {
  const [state, formAction, pending] = useActionState(
    login,
    INITIAL_AUTH_ACTION_STATE,
  );

  return (
    <form action={formAction} className="grid gap-4" noValidate>
      <input type="hidden" name="next" value={next} />
      <FormField
        name="email"
        type="email"
        label="Email"
        autoComplete="email"
        defaultValue={state.values?.email}
        error={state.fieldErrors?.email}
        required
      />
      <FormField
        name="password"
        type="password"
        label="Password"
        autoComplete="current-password"
        error={state.fieldErrors?.password}
        required
      />
      <FormMessage status={state.status} message={state.message} />
      <Button type="submit" disabled={pending}>
        {pending ? "Memproses..." : "Masuk"}
      </Button>
      <Link
        href="/forgot-password"
        className="text-center text-sm text-primary underline-offset-4 hover:underline"
      >
        Lupa password?
      </Link>
    </form>
  );
}
