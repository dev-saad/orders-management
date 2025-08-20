import { clsx, type ClassValue } from "clsx";
import {
 endOfMonth,
 endOfWeek,
 endOfYear,
 format,
 isSameDay,
 isSameMonth,
 isSameYear,
 isToday,
 isValid,
 isYesterday,
 startOfMonth,
 startOfWeek,
 startOfYear,
} from "date-fns";
import { toast } from "sonner";
import { twMerge } from "tailwind-merge";

type DateLike = Date | string | undefined;
type DateRange = { from?: DateLike; to?: DateLike };

export function cn(...inputs: ClassValue[]) {
 return twMerge(clsx(inputs));
}

// export const formatPrice = new Intl.NumberFormat("bn-BD", {
//  style: "currency",
//  currency: "BDT",
// });

export const returnBoolean = (val: string | null | undefined) => {
 return val === "true" ? true : val === "false" ? false : false;
};

export const isOnlyNumbers = (str: string) => {
 return /^\d+$/.test(str);
};

export const formatPrice = (price: string | number | unknown) => {
 const parsedPrice = parseFloat(String(price));
 const formattedPrice = new Intl.NumberFormat("bn-BD", {
  style: "currency",
  currency: "BDT",
 }).format(parsedPrice);

 return formattedPrice;
};

export const capitalize = (val: string) => {
 return String(val).charAt(0).toUpperCase() + String(val).slice(1);
};

export const copyToClipboard = async (text: string) => {
 try {
  await navigator.clipboard.writeText(text);
  toast.success(`Copied to clipboard`);
 } catch (err) {
  toast.error(`Failed to copy! ${err}`);
 }
};

export function makeSmartDateFormatter(dateRange?: DateRange) {
 const toDate = (v?: Date | string) => (v ? new Date(v) : undefined);
 const from = toDate(dateRange?.from);
 const to = toDate(dateRange?.to) ?? from;
 const singleDay = !!(from && to && isSameDay(from, to));
 const now = new Date();

 return (v: string | number | Date) => {
  const d = v instanceof Date ? v : new Date(v);

  // If Today/Yesterday (i.e., single-day selection) → show hours
  if (singleDay) {
   return format(d, "HH:mm"); // use "ha" if you prefer 12h, e.g. "1PM"
  }

  // If not current month → "MM dd"
  if (!isSameMonth(d, now)) {
   return format(d, "MM dd");
  }

  // Otherwise (current month range) → "dd"
  return format(d, "dd");
 };
}

// ** Date title maker

// utils/dateTitle.ts

const toDate = (v?: DateLike): Date | undefined => {
 if (!v) return undefined;
 if (v instanceof Date) return isValid(v) ? v : undefined;
 const d = new Date(v);
 return isValid(d) ? d : undefined;
};

// tiny helper to compare exact match
const sameInstant = (a: Date, b: Date) => a.getTime() === b.getTime();

export function DateTitleMaker(range?: DateRange, now = new Date()): string {
 // Default to current month if missing/invalid
 let from = toDate(range?.from) ?? startOfMonth(now);
 let to = toDate(range?.to) ?? endOfMonth(now);

 // Normalize order
 if (from > to) [from, to] = [to, from];

 // If the selection covers the **entire current month**, show "This month overview"
 const curMonthStart = startOfMonth(now);
 const curMonthEnd = endOfMonth(now);
 const coversThisMonth =
  from.getTime() <= curMonthStart.getTime() &&
  to.getTime() >= curMonthEnd.getTime();

 if (coversThisMonth) return "This month overview";

 // Single day selections
 if (isSameDay(from, to)) {
  if (isToday(from)) return "Today overview";
  if (isYesterday(from)) return "Yesterday overview";
  return isSameYear(from, now)
   ? `${format(from, "MMM d")} overview`
   : `${format(from, "MMM d, yyyy")} overview`;
 }

 // Whole standard periods
 const thisWeekStart = startOfWeek(now);
 const thisWeekEnd = endOfWeek(now);
 if (
  from.getTime() <= thisWeekStart.getTime() &&
  to.getTime() >= thisWeekEnd.getTime()
 ) {
  return "This week overview";
 }

 const thisMonthStart = curMonthStart;
 const thisMonthEnd = curMonthEnd;
 if (sameInstant(from, thisMonthStart) && sameInstant(to, thisMonthEnd)) {
  // (Already handled by coversThisMonth, but keep for clarity)
  return "This month overview";
 }

 const thisYearStart = startOfYear(now);
 const thisYearEnd = endOfYear(now);
 if (sameInstant(from, thisYearStart) && sameInstant(to, thisYearEnd)) {
  return `${format(now, "yyyy")} overview`;
 }

 // Spans multiple years
 if (!isSameYear(from, to)) {
  const fullYears =
   sameInstant(from, startOfYear(from)) && sameInstant(to, endOfYear(to));
  if (fullYears) {
   return `${format(from, "yyyy")} – ${format(to, "yyyy")} overview`;
  }
  return `${format(from, "MMM d, yyyy")} – ${format(
   to,
   "MMM d, yyyy"
  )} overview`;
 }

 // Same year
 if (isSameMonth(from, to)) {
  const fullThatMonth =
   sameInstant(from, startOfMonth(from)) && sameInstant(to, endOfMonth(to));
  if (fullThatMonth) {
   return `${format(from, "MMMM yyyy")} overview`;
  }
  // Partial same-month
  return `${format(from, "MMM d")} – ${format(to, "d, yyyy")} overview`;
 }

 // Generic same-year range
 return `${format(from, "MMM d")} – ${format(to, "MMM d, yyyy")} overview`;
}
