import { describe, expect, it } from "vitest";

import {
  getCurrentPeriod,
  getNextOpeningAt,
  getOperationalDate,
  isOpenAt,
  isOvernightSchedule,
  operatingScheduleSchema,
  timeOfDaySchema,
} from "@/lib/time/operating-hours";
import {
  RESTAURANT_TIMEZONE,
  addCalendarDays,
  formatJakartaDate,
  formatJakartaDateTime,
  formatJakartaTime,
  fromJakartaDateTime,
  toJakartaDateTime,
} from "@/lib/time/jakarta";

const at = (jakartaIso: string) => new Date(`${jakartaIso}+07:00`);

describe("Jakarta time utilities", () => {
  it("converts instants to the Jakarta date and minute of day", () => {
    expect(toJakartaDateTime(new Date("2026-12-31T17:30:59Z"))).toEqual({
      date: "2027-01-01",
      minuteOfDay: 30,
    });
  });

  it("round-trips a Jakarta wall-clock minute to the UTC instant", () => {
    expect(fromJakartaDateTime("2027-01-01", 30).toISOString()).toBe(
      "2026-12-31T17:30:00.000Z",
    );
  });

  it("agrees with the platform Asia/Jakarta zone", () => {
    const format = new Intl.DateTimeFormat("en-CA", {
      timeZone: RESTAURANT_TIMEZONE,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    });
    for (const iso of [
      "2026-01-01T00:00:00Z",
      "2026-06-30T16:59:00Z",
      "2026-12-31T17:00:00Z",
      "2028-02-28T20:15:00Z",
    ]) {
      const instant = new Date(iso);
      const parts = Object.fromEntries(
        format.formatToParts(instant).map((p) => [p.type, p.value]),
      );
      const { date, minuteOfDay } = toJakartaDateTime(instant);
      expect(date).toBe(`${parts.year}-${parts.month}-${parts.day}`);
      expect(minuteOfDay).toBe(Number(parts.hour) * 60 + Number(parts.minute));
    }
  });

  it("adds calendar days across month, leap-day, and year boundaries", () => {
    expect(addCalendarDays("2028-02-28", 1)).toBe("2028-02-29");
    expect(addCalendarDays("2026-03-01", -1)).toBe("2026-02-28");
    expect(addCalendarDays("2026-12-31", 1)).toBe("2027-01-01");
  });

  it("formats dates as DD/MM/YYYY and times as 24-hour HH:MM", () => {
    const instant = new Date("2026-12-23T15:05:00Z");
    expect(formatJakartaDate(instant)).toBe("23/12/2026");
    expect(formatJakartaTime(instant)).toBe("22:05");
    expect(formatJakartaDateTime(instant)).toBe("23/12/2026 22:05");
  });

  it("rejects invalid dates, minutes, and instants", () => {
    expect(() => addCalendarDays("2026-02-30", 1)).toThrow(RangeError);
    expect(() => fromJakartaDateTime("2026-01-01", 1440)).toThrow(RangeError);
    expect(() => toJakartaDateTime(new Date("invalid"))).toThrow(RangeError);
  });
});

describe("operating schedule validation", () => {
  it("accepts 24-hour HH:MM times only", () => {
    expect(timeOfDaySchema.safeParse("00:00").success).toBe(true);
    expect(timeOfDaySchema.safeParse("23:59").success).toBe(true);
    for (const invalid of ["24:00", "9:00", "10:60", "10.00", " 10:00"]) {
      expect(timeOfDaySchema.safeParse(invalid).success).toBe(false);
    }
  });

  it("rejects an opening time equal to the closing time", () => {
    const result = operatingScheduleSchema.safeParse({
      openingTime: "10:00",
      closingTime: "10:00",
    });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.path).toEqual(["closingTime"]);
  });

  it("detects overnight schedules", () => {
    expect(
      isOvernightSchedule({ openingTime: "10:00", closingTime: "02:00" }),
    ).toBe(true);
    expect(
      isOvernightSchedule({ openingTime: "10:00", closingTime: "22:00" }),
    ).toBe(false);
  });

  it("throws when helpers receive an invalid schedule", () => {
    expect(() =>
      isOpenAt(
        { openingTime: "10:00", closingTime: "10:00" },
        at("2026-12-23T10:00"),
      ),
    ).toThrow(RangeError);
  });
});

describe("same-day schedule 10:00–22:00", () => {
  const schedule = { openingTime: "10:00", closingTime: "22:00" };

  it.each([
    ["2026-12-23T09:59:59", false],
    ["2026-12-23T10:00:00", true],
    ["2026-12-23T21:59:59", true],
    ["2026-12-23T22:00:00", false],
    ["2026-12-23T23:30:00", false],
  ])(
    "isOpenAt(%s) is %s (opening inclusive, closing exclusive)",
    (time, open) => {
      expect(isOpenAt(schedule, at(time))).toBe(open);
    },
  );

  it("assigns instants before today's opening to the previous operational date", () => {
    expect(getOperationalDate(schedule, at("2026-12-23T08:00"))).toBe(
      "2026-12-22",
    );
    expect(getOperationalDate(schedule, at("2026-12-23T10:00"))).toBe(
      "2026-12-23",
    );
    expect(getOperationalDate(schedule, at("2026-12-23T23:00"))).toBe(
      "2026-12-23",
    );
  });

  it("returns the next opening strictly after the instant", () => {
    expect(getNextOpeningAt(schedule, at("2026-12-23T08:00"))).toEqual(
      at("2026-12-23T10:00"),
    );
    expect(getNextOpeningAt(schedule, at("2026-12-23T10:00"))).toEqual(
      at("2026-12-24T10:00"),
    );
    expect(getNextOpeningAt(schedule, at("2026-12-23T23:00"))).toEqual(
      at("2026-12-24T10:00"),
    );
  });

  it("returns the running period with its closing instant", () => {
    expect(getCurrentPeriod(schedule, at("2026-12-23T15:00"))).toEqual({
      operationalDate: "2026-12-23",
      opensAt: at("2026-12-23T10:00"),
      closesAt: at("2026-12-23T22:00"),
    });
  });
});

describe("overnight schedule 10:00–02:00", () => {
  const schedule = { openingTime: "10:00", closingTime: "02:00" };

  it.each([
    ["2026-12-23T09:59", false],
    ["2026-12-23T10:00", true],
    ["2026-12-23T23:59", true],
    ["2026-12-24T00:00", true],
    ["2026-12-24T01:59:59", true],
    ["2026-12-24T02:00", false],
    ["2026-12-24T05:00", false],
  ])("isOpenAt(%s) is %s", (time, open) => {
    expect(isOpenAt(schedule, at(time))).toBe(open);
  });

  it("keeps after-midnight instants on the previous operational date", () => {
    expect(getOperationalDate(schedule, at("2026-12-24T00:30"))).toBe(
      "2026-12-23",
    );
    expect(getOperationalDate(schedule, at("2026-12-24T05:00"))).toBe(
      "2026-12-23",
    );
    expect(getOperationalDate(schedule, at("2026-12-24T10:00"))).toBe(
      "2026-12-24",
    );
  });

  it("spans the closing instant into the next calendar day and year", () => {
    expect(getCurrentPeriod(schedule, at("2027-01-01T01:00"))).toEqual({
      operationalDate: "2026-12-31",
      opensAt: at("2026-12-31T10:00"),
      closesAt: at("2027-01-01T02:00"),
    });
  });

  it("finds the next opening during and after an overnight period", () => {
    expect(getNextOpeningAt(schedule, at("2026-12-24T01:00"))).toEqual(
      at("2026-12-24T10:00"),
    );
    expect(getNextOpeningAt(schedule, at("2026-12-24T03:00"))).toEqual(
      at("2026-12-24T10:00"),
    );
  });
});

describe("schedule opening at midnight 00:00–08:00", () => {
  const schedule = { openingTime: "00:00", closingTime: "08:00" };

  it("opens at midnight and uses that calendar date", () => {
    expect(isOpenAt(schedule, at("2026-12-23T00:00"))).toBe(true);
    expect(isOpenAt(schedule, at("2026-12-22T23:59"))).toBe(false);
    expect(getOperationalDate(schedule, at("2026-12-23T00:00"))).toBe(
      "2026-12-23",
    );
    expect(getNextOpeningAt(schedule, at("2026-12-23T09:00"))).toEqual(
      at("2026-12-24T00:00"),
    );
  });
});
