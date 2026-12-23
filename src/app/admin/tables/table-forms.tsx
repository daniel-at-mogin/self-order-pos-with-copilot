"use client";

import { useActionState } from "react";
import { FormMessage } from "@/app/(auth)/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createTableAction, updateTableAction } from "./actions";
import { INITIAL_TABLE_ACTION_STATE } from "./action-state";

export function CreateTableForm() {
  const [state, formAction, pending] = useActionState(
    createTableAction,
    INITIAL_TABLE_ACTION_STATE,
  );

  return (
    <form action={formAction} className="grid gap-2">
      <Label htmlFor="new-table-number">Nomor meja baru</Label>
      <div className="flex gap-2">
        <Input
          id="new-table-number"
          name="tableNumber"
          type="number"
          inputMode="numeric"
          min={1}
          max={999}
          step={1}
          required
          className="w-32"
        />
        <Button type="submit" disabled={pending}>
          {pending ? "Menyimpan..." : "Tambah meja"}
        </Button>
      </div>
      <FormMessage
        status={state.status}
        message={state.status === "idle" ? undefined : state.message}
      />
    </form>
  );
}

type TableRowControlsProps = {
  id: string;
  label: string;
  tableNumber: number;
  isActive: boolean;
};

export function TableRowControls({
  id,
  label,
  tableNumber,
  isActive,
}: TableRowControlsProps) {
  const [numberState, numberAction, numberPending] = useActionState(
    updateTableAction,
    INITIAL_TABLE_ACTION_STATE,
  );
  const [statusState, statusAction, statusPending] = useActionState(
    updateTableAction,
    INITIAL_TABLE_ACTION_STATE,
  );

  return (
    <div className="grid gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <form action={numberAction} className="flex items-center gap-2">
          <input type="hidden" name="id" value={id} />
          <Input
            name="tableNumber"
            type="number"
            inputMode="numeric"
            min={1}
            max={999}
            step={1}
            required
            defaultValue={tableNumber}
            aria-label={`Nomor baru untuk ${label}`}
            className="w-24"
          />
          <Button
            type="submit"
            variant="outline"
            size="sm"
            disabled={numberPending}
          >
            Ubah nomor
          </Button>
        </form>
        <form action={statusAction}>
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="isActive" value={String(!isActive)} />
          <Button
            type="submit"
            variant={isActive ? "destructive" : "secondary"}
            size="sm"
            disabled={statusPending}
          >
            {isActive ? "Nonaktifkan" : "Aktifkan"}
          </Button>
        </form>
        {isActive ? (
          <a
            href={`/api/v1/admin/tables/${id}/qr`}
            download
            className="text-sm font-medium text-primary underline-offset-4 hover:underline"
          >
            Unduh QR
          </a>
        ) : null}
      </div>
      {[numberState, statusState].map((state, index) =>
        state.status === "idle" ? null : (
          <FormMessage
            key={index}
            status={state.status}
            message={state.message}
          />
        ),
      )}
    </div>
  );
}
