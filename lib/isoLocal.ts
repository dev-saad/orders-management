// lib/isoLocal.ts
import { formatInTimeZone, fromZonedTime } from "date-fns-tz";

/** Example: "2025-09-14T00:00:00.000+06:00" (ISO 8601 with local offset) */
export type IsoLocal = string;
export type IsoLocalRange = { from?: IsoLocal; to?: IsoLocal };

/** Get the current machine's IANA timezone (e.g. "Asia/Dhaka") */
function getLocalTz(): string {
 return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
}

/** Format a Date into ISO string with the given tz offset (default: user's local tz). */
export function toIsoLocal(date: Date, tz: string = getLocalTz()): IsoLocal {
 return formatInTimeZone(date, tz, "yyyy-MM-dd'T'HH:mm:ss.SSSxxx");
}

/**
 * Build midnight / end-of-day in a given tz (default: user's local tz) as IsoLocal strings.
 * Uses date-fns-tz v3 path: build a "YYYY-MM-DDT00:00:00.000" local time, then map it to an instant.
 */
export function startOfDayIsoLocal(
 at: Date = new Date(),
 tz: string = getLocalTz()
): IsoLocal {
 const ymd = formatInTimeZone(at, tz, "yyyy-MM-dd");
 const localMidnightInstant = fromZonedTime(`${ymd}T00:00:00.000`, tz);
 return formatInTimeZone(
  localMidnightInstant,
  tz,
  "yyyy-MM-dd'T'HH:mm:ss.SSSxxx"
 );
}

export function endOfDayIsoLocal(
 at: Date = new Date(),
 tz: string = getLocalTz()
): IsoLocal {
 const ymd = formatInTimeZone(at, tz, "yyyy-MM-dd");
 const localEodInstant = fromZonedTime(`${ymd}T23:59:59.999`, tz);
 return formatInTimeZone(localEodInstant, tz, "yyyy-MM-dd'T'HH:mm:ss.SSSxxx");
}

/** Build an IsoLocalRange from Date objects (keeps local offset). */
export function toIsoLocalRange(
 r?: { from?: Date; to?: Date } | null,
 tz: string = getLocalTz()
): IsoLocalRange | undefined {
 if (!r) return undefined;
 return {
  from: r.from ? toIsoLocal(r.from, tz) : undefined,
  to: r.to ? toIsoLocal(r.to, tz) : undefined,
 };
}

/** Parse a JSON URL param into an IsoLocalRange (keeps strings as-is). */
export function parseIsoLocalRangeFromUrl(
 maybe: string | null
): IsoLocalRange | undefined {
 if (!maybe) return;
 try {
  const obj = JSON.parse(decodeURIComponent(maybe)) as Record<string, unknown>;
  if (obj && typeof obj === "object" && ("from" in obj || "to" in obj)) {
   const from = typeof obj.from === "string" ? obj.from : undefined;
   const to = typeof obj.to === "string" ? obj.to : undefined;
   return { from, to };
  }
 } catch {
  // ignore
 }
 return;
}

/** Convert IsoLocalRange (or Date range) to real Date objects for UI usage. */
export function coerceRangeToDates(
 r?: IsoLocalRange | { from: Date; to: Date } | null
): { from: Date | undefined; to: Date | undefined } | undefined {
 if (!r) return undefined;
 const from =
  r.from instanceof Date
   ? r.from
   : typeof r.from === "string"
   ? new Date(r.from) // ISO with offset parses safely
   : undefined;
 const to =
  r.to instanceof Date
   ? r.to
   : typeof r.to === "string"
   ? new Date(r.to)
   : undefined;
 return { from, to };
}

/**
 * Server helper: "today" range in a specific IANA tz (e.g., saved in a cookie).
 * Returns ISO strings WITH that tz's offset (not Z).
 */
export function todayIsoRangeForTz(ianaTz: string): IsoLocalRange {
 const ymd = formatInTimeZone(new Date(), ianaTz, "yyyy-MM-dd");
 const startInstant = fromZonedTime(`${ymd}T00:00:00.000`, ianaTz);
 const endInstant = fromZonedTime(`${ymd}T23:59:59.999`, ianaTz);
 return {
  from: formatInTimeZone(startInstant, ianaTz, "yyyy-MM-dd'T'HH:mm:ss.SSSxxx"),
  to: formatInTimeZone(endInstant, ianaTz, "yyyy-MM-dd'T'HH:mm:ss.SSSxxx"),
 };
}

/**
 * If you already have an IsoLocal string with an offset, getting a UTC ISO is trivial.
 * No tz argument required — the offset inside the string is respected.
 */
export function isoLocalToUtcIso(isoLocal: IsoLocal): string {
 return new Date(isoLocal).toISOString();
}
