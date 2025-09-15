// lib/tz-range.ts
import { formatInTimeZone, fromZonedTime } from "date-fns-tz";

export type UtcIsoRange = { from: string; to: string };

/** Read user's tz from a cookie, with a safe fallback. */
export function resolveUserTz(
 opts: { cookieTz?: string | null; fallback?: string } = {}
): string {
 const { cookieTz, fallback = "UTC" } = opts;
 return (cookieTz && cookieTz.trim()) || fallback;
}

/**
 * Build user-local midnight and end-of-day for the given date in tz,
 * convert to real instants, return UTC ISO ("...Z") strings.
 */
export function utcRangeForLocalDay(date: Date, tz: string): UtcIsoRange {
 const ymd = formatInTimeZone(date, tz, "yyyy-MM-dd");
 const startInstant = fromZonedTime(`${ymd}T00:00:00.000`, tz);
 const endInstant = fromZonedTime(`${ymd}T23:59:59.999`, tz);
 return { from: startInstant.toISOString(), to: endInstant.toISOString() };
}

/** Convenience: today's range in user's tz → UTC ISO */
export function todayUtcRangeForTz(
 tz: string,
 now: Date = new Date()
): UtcIsoRange {
 return utcRangeForLocalDay(now, tz);
}
