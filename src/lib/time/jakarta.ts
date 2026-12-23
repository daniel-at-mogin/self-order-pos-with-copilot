export const RESTAURANT_TIMEZONE = "Asia/Jakarta";
export const MINUTES_PER_DAY = 24 * 60;

// Asia/Jakarta has been a fixed UTC+7 without daylight saving since 1964, so a
// constant offset is exact for every date this application handles.
const JAKARTA_OFFSET_MS = 7 * 60 * 60_000;
const MINUTE_MS = 60_000;
const DAY_MS = MINUTES_PER_DAY * MINUTE_MS;
const CALENDAR_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

/** A Jakarta wall-clock position: calendar date `YYYY-MM-DD` and minute of that day (seconds truncated). */
export type JakartaDateTime = {
  date: string;
  minuteOfDay: number;
};

function assertValidInstant(instant: Date): void {
  if (Number.isNaN(instant.getTime())) {
    throw new RangeError("Invalid instant");
  }
}

function calendarDateToUtcMs(date: string): number {
  const match = CALENDAR_DATE_PATTERN.exec(date);
  if (!match) {
    throw new RangeError(`Invalid calendar date: ${date}`);
  }
  const [, year, month, day] = match;
  const ms = Date.UTC(Number(year), Number(month) - 1, Number(day));
  if (new Date(ms).toISOString().slice(0, 10) !== date) {
    throw new RangeError(`Invalid calendar date: ${date}`);
  }
  return ms;
}

export function toJakartaDateTime(instant: Date): JakartaDateTime {
  assertValidInstant(instant);
  const shifted = new Date(instant.getTime() + JAKARTA_OFFSET_MS);
  return {
    date: shifted.toISOString().slice(0, 10),
    minuteOfDay: shifted.getUTCHours() * 60 + shifted.getUTCMinutes(),
  };
}

/** The UTC instant of a Jakarta wall-clock minute. */
export function fromJakartaDateTime(date: string, minuteOfDay: number): Date {
  if (
    !Number.isInteger(minuteOfDay) ||
    minuteOfDay < 0 ||
    minuteOfDay >= MINUTES_PER_DAY
  ) {
    throw new RangeError(`Invalid minute of day: ${minuteOfDay}`);
  }
  return new Date(
    calendarDateToUtcMs(date) + minuteOfDay * MINUTE_MS - JAKARTA_OFFSET_MS,
  );
}

export function addCalendarDays(date: string, days: number): string {
  return new Date(calendarDateToUtcMs(date) + days * DAY_MS)
    .toISOString()
    .slice(0, 10);
}

/** `HH:MM` (24-hour) for a minute of day. */
export function formatMinuteOfDay(minuteOfDay: number): string {
  const hours = Math.floor(minuteOfDay / 60);
  const minutes = minuteOfDay % 60;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

/** `DD/MM/YYYY` for a calendar date `YYYY-MM-DD`. */
export function formatCalendarDate(date: string): string {
  calendarDateToUtcMs(date);
  const [year, month, day] = date.split("-");
  return `${day}/${month}/${year}`;
}

/** Jakarta time of an instant as `HH:MM` (24-hour). */
export function formatJakartaTime(instant: Date): string {
  return formatMinuteOfDay(toJakartaDateTime(instant).minuteOfDay);
}

/** Jakarta date of an instant as `DD/MM/YYYY`. */
export function formatJakartaDate(instant: Date): string {
  return formatCalendarDate(toJakartaDateTime(instant).date);
}

/** Jakarta date and time of an instant as `DD/MM/YYYY HH:MM`. */
export function formatJakartaDateTime(instant: Date): string {
  return `${formatJakartaDate(instant)} ${formatJakartaTime(instant)}`;
}
