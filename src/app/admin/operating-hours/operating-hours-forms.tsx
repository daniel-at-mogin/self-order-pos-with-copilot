"use client";

import { useActionState, useState } from "react";
import { FormMessage } from "@/app/(auth)/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  TEMPORARY_CLOSE_REASONS,
  TEMPORARY_CLOSE_REASON_LABELS,
  type TemporaryCloseReason,
} from "@/modules/restaurant/status";
import { TEMPORARY_CLOSE_REASON_OTHER_MAX } from "@/modules/restaurant/schemas";
import {
  reopenAction,
  temporarilyCloseAction,
  updateOperatingHoursAction,
} from "./actions";
import { INITIAL_RESTAURANT_ACTION_STATE } from "./action-state";

export function OperatingHoursForm({
  openingTime,
  closingTime,
}: {
  openingTime: string | null;
  closingTime: string | null;
}) {
  const [state, formAction, pending] = useActionState(
    updateOperatingHoursAction,
    INITIAL_RESTAURANT_ACTION_STATE,
  );

  return (
    <form action={formAction} className="grid gap-3">
      <div className="flex flex-wrap gap-4">
        <div className="grid gap-1">
          <Label htmlFor="opening-time">Jam buka</Label>
          <Input
            id="opening-time"
            name="openingTime"
            type="time"
            required
            defaultValue={openingTime ?? ""}
            className="w-32"
          />
        </div>
        <div className="grid gap-1">
          <Label htmlFor="closing-time">Jam tutup</Label>
          <Input
            id="closing-time"
            name="closingTime"
            type="time"
            required
            defaultValue={closingTime ?? ""}
            className="w-32"
          />
        </div>
      </div>
      <div>
        <Button type="submit" disabled={pending}>
          {pending ? "Menyimpan..." : "Simpan jam operasional"}
        </Button>
      </div>
      <FormMessage
        status={state.status}
        message={state.status === "idle" ? undefined : state.message}
      />
    </form>
  );
}

export function TemporaryCloseForm() {
  const [state, formAction, pending] = useActionState(
    temporarilyCloseAction,
    INITIAL_RESTAURANT_ACTION_STATE,
  );
  const [reason, setReason] = useState<TemporaryCloseReason | "">("");

  return (
    <form action={formAction} className="grid gap-3">
      <div className="grid gap-1">
        <Label htmlFor="close-reason">Alasan</Label>
        <select
          id="close-reason"
          name="reasonCode"
          required
          value={reason}
          onChange={(event) =>
            setReason(event.target.value as TemporaryCloseReason | "")
          }
          className="h-8 w-full max-w-xs rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
        >
          <option value="" disabled>
            Pilih alasan
          </option>
          {TEMPORARY_CLOSE_REASONS.map((code) => (
            <option key={code} value={code}>
              {TEMPORARY_CLOSE_REASON_LABELS[code]}
            </option>
          ))}
        </select>
      </div>
      {reason === "OTHER" ? (
        <div className="grid gap-1">
          <Label htmlFor="close-reason-other">Alasan lainnya</Label>
          <Input
            id="close-reason-other"
            name="reasonOther"
            required
            maxLength={TEMPORARY_CLOSE_REASON_OTHER_MAX}
            className="max-w-md"
          />
        </div>
      ) : null}
      <div>
        <Button type="submit" variant="destructive" disabled={pending}>
          {pending ? "Memproses..." : "Tutup sementara"}
        </Button>
      </div>
      <FormMessage
        status={state.status}
        message={state.status === "idle" ? undefined : state.message}
      />
    </form>
  );
}

export function ReopenControl() {
  const [state, formAction, pending] = useActionState(
    reopenAction,
    INITIAL_RESTAURANT_ACTION_STATE,
  );
  const [confirming, setConfirming] = useState(false);

  return (
    <div className="grid gap-3">
      {confirming ? (
        <form action={formAction} className="grid gap-2">
          <p className="text-sm">
            Buka kembali restoran sekarang? Pesanan baru hanya dapat dibuat
            selama jam operasional.
          </p>
          <div className="flex gap-2">
            <Button type="submit" disabled={pending}>
              {pending ? "Memproses..." : "Ya, buka kembali"}
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={pending}
              onClick={() => setConfirming(false)}
            >
              Batal
            </Button>
          </div>
        </form>
      ) : (
        <div>
          <Button type="button" onClick={() => setConfirming(true)}>
            Buka kembali
          </Button>
        </div>
      )}
      <FormMessage
        status={state.status}
        message={state.status === "idle" ? undefined : state.message}
      />
    </div>
  );
}
