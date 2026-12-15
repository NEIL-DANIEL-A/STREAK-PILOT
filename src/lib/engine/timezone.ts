import { DateTime } from "luxon";
import type { PeriodWindow, WeekStartDay } from "./types";

/**
 * Validates whether a string is a valid IANA timezone identifier.
 */
export function isValidTimezone(tz: string): boolean {
  if (!tz || typeof tz !== "string") return false;
  const dt = DateTime.now().setZone(tz);
  return dt.isValid;
}

/**
 * Normalizes an IANA timezone string, falling back to UTC if invalid.
 */
export function normalizeTimezone(tz?: string | null): string {
  if (tz && isValidTimezone(tz)) return tz;
  return "UTC";
}

/**
 * Parses a UTC ISO timestamp or date string into a Luxon DateTime in the target IANA timezone.
 */
export function toZonedDateTime(isoOrDate: string | Date, timezone: string): DateTime {
  const tz = normalizeTimezone(timezone);
  if (isoOrDate instanceof Date) {
    return DateTime.fromJSDate(isoOrDate, { zone: "utc" }).setZone(tz);
  }
  // If YYYY-MM-DD date-only string, interpret at midnight in the target timezone
  if (/^\d{4}-\d{2}-\d{2}$/.test(isoOrDate)) {
    return DateTime.fromISO(isoOrDate, { zone: tz }).startOf("day");
  }
  return DateTime.fromISO(isoOrDate, { zone: "utc" }).setZone(tz);
}

/**
 * Returns the logical day window (startUtc, endUtc, YYYY-MM-DD key) for a given instant,
 * respecting the configured IANA timezone and dailyResetHour (0-23).
 * Handles DST transitions automatically via Luxon.
 */
export function getDailyPeriodWindow(
  instantUtc: Date | string,
  timezone: string,
  dailyResetHour = 0
): PeriodWindow {
  const tz = normalizeTimezone(timezone);
  const resetHour = Math.max(0, Math.min(23, Math.floor(dailyResetHour)));
  const zoned = toZonedDateTime(instantUtc, tz);

  // If current local hour is before resetHour, this instant belongs to yesterday's logical day
  let logicalStart = zoned.set({ hour: resetHour, minute: 0, second: 0, millisecond: 0 });
  if (zoned < logicalStart) {
    logicalStart = logicalStart.minus({ days: 1 });
  }

  const logicalEnd = logicalStart.plus({ days: 1 });
  const key = logicalStart.toFormat("yyyy-MM-dd");

  return {
    startUtc: logicalStart.toUTC().toISO()!,
    endUtc: logicalEnd.toUTC().toISO()!,
    key,
  };
}

/**
 * Returns the logical week window (startUtc, endUtc, key) for a given instant,
 * respecting the configured IANA timezone, weekStartDay (1=Mon..7=Sun), and dailyResetHour.
 */
export function getWeeklyPeriodWindow(
  instantUtc: Date | string,
  timezone: string,
  weekStartDay: WeekStartDay = 1,
  dailyResetHour = 0
): PeriodWindow {
  const tz = normalizeTimezone(timezone);
  const resetHour = Math.max(0, Math.min(23, Math.floor(dailyResetHour)));
  const zoned = toZonedDateTime(instantUtc, tz);

  // Adjust for resetHour first so 00:30 on Monday with resetHour=4 belongs to previous day
  let effective = zoned;
  const todayReset = zoned.set({ hour: resetHour, minute: 0, second: 0, millisecond: 0 });
  if (zoned < todayReset) {
    effective = zoned.minus({ days: 1 });
  }

  // Luxon weekday: 1 (Mon) .. 7 (Sun)
  const diffDays = (effective.weekday - weekStartDay + 7) % 7;
  const weekStart = effective
    .minus({ days: diffDays })
    .set({ hour: resetHour, minute: 0, second: 0, millisecond: 0 });
  const weekEnd = weekStart.plus({ weeks: 1 });

  // Stable key using the weekStart local date: e.g. "WEEK:2026-12-14"
  const key = `WEEK:${weekStart.toFormat("yyyy-MM-dd")}`;

  return {
    startUtc: weekStart.toUTC().toISO()!,
    endUtc: weekEnd.toUTC().toISO()!,
    key,
  };
}

/**
 * Steps to the next daily period key from a given YYYY-MM-DD key.
 */
export function nextDailyKey(key: string, timezone: string): string {
  const dt = DateTime.fromISO(key, { zone: normalizeTimezone(timezone) }).plus({ days: 1 });
  return dt.toFormat("yyyy-MM-dd");
}

/**
 * Steps to the next weekly period key from a given WEEK:YYYY-MM-DD key.
 */
export function nextWeeklyKey(key: string, timezone: string): string {
  const datePart = key.replace(/^WEEK:/, "");
  const dt = DateTime.fromISO(datePart, { zone: normalizeTimezone(timezone) }).plus({ weeks: 1 });
  return `WEEK:${dt.toFormat("yyyy-MM-dd")}`;
}
