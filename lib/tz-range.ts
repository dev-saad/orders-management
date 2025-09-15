// lib/tz-range.ts
import { formatInTimeZone, fromZonedTime } from "date-fns-tz";

/** The "Z" UTC ISO strings you want for Supabase filtering */
export type UtcIsoRange = { from: string; to: string };

/** Where to read the user's timezone on the server */
export function resolveUserTz(
 opts: {
  headerTz?: string | null;
  cookieTz?: string | null;
  fallback?: string;
 } = {}
): string {
 // Prefer explicit cookie (e.g. set it once from client), then edge header, then fallback
 const { headerTz, cookieTz, fallback = "UTC" } = opts;
 return (
  (cookieTz && cookieTz.trim()) || (headerTz && headerTz.trim()) || fallback
 );
}

/**
 * Build *user-local midnight* and *end-of-day* for the given day in a specific IANA tz,
 * then convert to real instants and return UTC ISO strings ("...Z").
 *
 * Example for Asia/Dhaka on 2025-09-15 local:
 *   => { from: "2025-09-14T18:00:00.000Z", to: "2025-09-15T17:59:59.999Z" }
 */
export function utcRangeForLocalDay(date: Date, tz: string): UtcIsoRange {
 const ymd = formatInTimeZone(date, tz, "yyyy-MM-dd");
 const startInstant = fromZonedTime(`${ymd}T00:00:00.000`, tz);
 const endInstant = fromZonedTime(`${ymd}T23:59:59.999`, tz);
 return { from: startInstant.toISOString(), to: endInstant.toISOString() };
}

/** Convenience: today's range (user-local) as UTC ISO strings */
export function todayUtcRangeForTz(
 tz: string,
 now: Date = new Date()
): UtcIsoRange {
 return utcRangeForLocalDay(now, tz);
}
