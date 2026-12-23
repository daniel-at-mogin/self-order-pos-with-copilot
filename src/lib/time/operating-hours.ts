import { z } from "zod";

import {
  addCalendarDays,
  fromJakartaDateTime,
  toJakartaDateTime,
} from "@/lib/time/jakarta";

const TIME_OF_DAY_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;

export const timeOfDaySchema = z
  .string()
  .regex(TIME_OF_DAY_PATTERN, "Gunakan format jam JJ:MM (00:00–23:59).");

/**
 * One opening/closing time used every day in Asia/Jakarta. A closing time
 * earlier than the opening time means the restaurant closes after midnight.
 */
export const operatingScheduleSchema = z
  .object({
    openingTime: timeOfDaySchema,
    closingTime: timeOfDaySchema,
  })
  .refine((schedule) => schedule.openingTime !== schedule.closingTime, {
    message: "Jam buka dan jam tutup tidak boleh sama.",
    path: ["closingTime"],
  });

export type OperatingSchedule = z.infer<typeof operatingScheduleSchema>;

/**
 * One opening of the restaurant. `opensAt` is inclusive and `closesAt` is
 * exclusive. `operationalDate` is the Jakarta calendar date of `opensAt`.
 */
export type OperatingPeriod = {
  operationalDate: string;
  opensAt: Date;
  closesAt: Date;
};

function toMinuteOfDay(time: string): number {
  const match = TIME_OF_DAY_PATTERN.exec(time);
  if (!match) {
    throw new RangeError(`Invalid time of day: ${time}`);
  }
  return Number(match[1]) * 60 + Number(match[2]);
}

function parseSchedule(schedule: OperatingSchedule) {
  const parsed = operatingScheduleSchema.safeParse(schedule);
  if (!parsed.success) {
    throw new RangeError("Invalid operating schedule");
  }
  return {
    opening: toMinuteOfDay(parsed.data.openingTime),
    closing: toMinuteOfDay(parsed.data.closingTime),
  };
}

export function isOvernightSchedule(schedule: OperatingSchedule): boolean {
  const { opening, closing } = parseSchedule(schedule);
  return closing < opening;
}

function periodOpeningOn(
  opening: number,
  closing: number,
  operationalDate: string,
): OperatingPeriod {
  const closingDate =
    closing > opening ? operationalDate : addCalendarDays(operationalDate, 1);
  return {
    operationalDate,
    opensAt: fromJakartaDateTime(operationalDate, opening),
    closesAt: fromJakartaDateTime(closingDate, closing),
  };
}

/**
 * The most recent period that opened at or before `instant`. While open it is
 * the running period; outside hours it is the period that already closed.
 */
export function getCurrentPeriod(
  schedule: OperatingSchedule,
  instant: Date,
): OperatingPeriod {
  const { opening, closing } = parseSchedule(schedule);
  const { date, minuteOfDay } = toJakartaDateTime(instant);
  const operationalDate =
    minuteOfDay >= opening ? date : addCalendarDays(date, -1);
  return periodOpeningOn(opening, closing, operationalDate);
}

export function isOpenAt(schedule: OperatingSchedule, instant: Date): boolean {
  return instant < getCurrentPeriod(schedule, instant).closesAt;
}

/**
 * Operational date (`YYYY-MM-DD`) of `instant`: the Jakarta date of the most
 * recent opening. After-midnight orders in an overnight period, and instants
 * before today's opening, belong to the previous date.
 */
export function getOperationalDate(
  schedule: OperatingSchedule,
  instant: Date,
): string {
  return getCurrentPeriod(schedule, instant).operationalDate;
}

/** The first opening strictly after `instant`. */
export function getNextOpeningAt(
  schedule: OperatingSchedule,
  instant: Date,
): Date {
  const { opening, closing } = parseSchedule(schedule);
  const current = getCurrentPeriod(schedule, instant);
  return periodOpeningOn(
    opening,
    closing,
    addCalendarDays(current.operationalDate, 1),
  ).opensAt;
}
