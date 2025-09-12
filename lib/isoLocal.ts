// lib/isoLocal.ts
import { format } from "date-fns";
import type { DateRange } from "react-day-picker";

/** Local ISO with offset, e.g. 2025-09-12T00:00:00.000+06:00 (no trailing Z) */
export function toLocalOffsetISO(d: Date) {
 // date-fns: xxx => +06:00, XX => +0600, X => +06
 return format(d, "yyyy-MM-dd'T'HH:mm:ss.SSSxxx");
}

/** Turn a DateRange (Date objects) into local-offset ISO strings */
export function rangeToLocalISO(range: DateRange) {
 const from = range.from ? new Date(range.from) : undefined;
 const to = range.to ? new Date(range.to) : undefined;
 return {
  from: from ? toLocalOffsetISO(from) : undefined,
  to: to ? toLocalOffsetISO(to) : undefined,
 };
}

/** Parse a value that may already be ISO; returns Date or undefined */
export function toDate(v?: Date | string) {
 if (!v) return undefined;
 return v instanceof Date ? v : new Date(v);
}

/** If the incoming string already has offset (…Z or …±HH:MM), keep it as-is */
export function isIsoWithZone(s?: string | null) {
 if (!s) return false;
 return /Z$|[+-]\d{2}:\d{2}$/.test(s);
}
