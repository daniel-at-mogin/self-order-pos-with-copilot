import type { Enums } from "@/lib/supabase/database.types";
import {
  getNextOpeningAt,
  isOpenAt,
  type OperatingSchedule,
} from "@/lib/time/operating-hours";

export const TEMPORARY_CLOSE_REASONS = [
  "OUT_OF_STOCK",
  "OPERATIONAL_ISSUE",
  "EMERGENCY",
  "OTHER",
] as const satisfies readonly Enums<"temporary_close_reason">[];

export type TemporaryCloseReason = (typeof TEMPORARY_CLOSE_REASONS)[number];

export const TEMPORARY_CLOSE_REASON_LABELS = {
  OUT_OF_STOCK: "Stok habis",
  OPERATIONAL_ISSUE: "Gangguan operasional",
  EMERGENCY: "Darurat",
  OTHER: "Lainnya",
} as const satisfies Record<TemporaryCloseReason, string>;

export type RestaurantStatusCode =
  "OPEN" | "TEMPORARILY_CLOSED" | "OUTSIDE_HOURS";

export const RESTAURANT_STATUS_LABELS = {
  OPEN: "Buka",
  TEMPORARILY_CLOSED: "Tutup Sementara",
  OUTSIDE_HOURS: "Di luar Jam Operasional",
} as const satisfies Record<RestaurantStatusCode, string>;

export type TemporaryClose = {
  reasonCode: TemporaryCloseReason;
  reasonOther: string | null;
  until: Date;
};

export type RestaurantStatusSource = {
  schedule: OperatingSchedule | null;
  temporaryClose: TemporaryClose | null;
};

export type RestaurantStatus = {
  code: RestaurantStatusCode;
  canOrder: boolean;
  /** Present only while the temporary close is still in effect. */
  temporaryClose: TemporaryClose | null;
  /** When ordering becomes possible again; null while open or when hours are not configured. */
  nextOpeningAt: Date | null;
};

/** Columns shared by `restaurant_settings` and `restaurant_public_status`. */
export type RestaurantStatusRow = {
  opening_time: string | null;
  closing_time: string | null;
  temporary_close_reason: TemporaryCloseReason | null;
  temporary_close_reason_other: string | null;
  temporary_close_until: string | null;
};

/** Postgres `time` is returned as `HH:MM:SS`; schedules use `HH:MM`. */
export function toTimeOfDay(value: string): string {
  return value.slice(0, 5);
}

export function toRestaurantStatusSource(
  row: RestaurantStatusRow,
): RestaurantStatusSource {
  return {
    schedule:
      row.opening_time !== null && row.closing_time !== null
        ? {
            openingTime: toTimeOfDay(row.opening_time),
            closingTime: toTimeOfDay(row.closing_time),
          }
        : null,
    temporaryClose:
      row.temporary_close_reason !== null && row.temporary_close_until !== null
        ? {
            reasonCode: row.temporary_close_reason,
            reasonOther: row.temporary_close_reason_other,
            until: new Date(row.temporary_close_until),
          }
        : null,
  };
}

/**
 * Customer-facing restaurant state at `now`. A temporary close lapses on its
 * own at `until` (the next opening time), so expired closes are ignored.
 */
export function resolveRestaurantStatus(
  { schedule, temporaryClose }: RestaurantStatusSource,
  now: Date,
): RestaurantStatus {
  if (temporaryClose && now < temporaryClose.until) {
    return {
      code: "TEMPORARILY_CLOSED",
      canOrder: false,
      temporaryClose,
      nextOpeningAt: temporaryClose.until,
    };
  }
  if (!schedule) {
    return {
      code: "OUTSIDE_HOURS",
      canOrder: false,
      temporaryClose: null,
      nextOpeningAt: null,
    };
  }
  if (isOpenAt(schedule, now)) {
    return {
      code: "OPEN",
      canOrder: true,
      temporaryClose: null,
      nextOpeningAt: null,
    };
  }
  return {
    code: "OUTSIDE_HOURS",
    canOrder: false,
    temporaryClose: null,
    nextOpeningAt: getNextOpeningAt(schedule, now),
  };
}

/** The reason shown to Admin and customers; `OTHER` shows the Admin's text. */
export function describeTemporaryCloseReason(
  reasonCode: TemporaryCloseReason,
  reasonOther: string | null,
): string {
  return reasonCode === "OTHER" && reasonOther
    ? reasonOther
    : TEMPORARY_CLOSE_REASON_LABELS[reasonCode];
}
