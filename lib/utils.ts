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

const toDate = (v?: DateLike) =>
 v instanceof Date ? v : v ? new Date(v) : undefined;
const same = (a: Date, b: Date) => a.getTime() === b.getTime();

export function DateTitleMaker(range?: DateRange, now = new Date()): string {
 // Default to the current month if no range passed
 let from = toDate(range?.from) ?? startOfMonth(now);
 let to = toDate(range?.to) ?? endOfMonth(now);

 // Normalize order
 if (from > to) [from, to] = [to, from];

 const singleDay = isSameDay(from, to);

 // Common periods for "this …"
 const thisWeekStart = startOfWeek(now);
 const thisWeekEnd = endOfWeek(now);
 const thisMonthStart = startOfMonth(now);
 const thisMonthEnd = endOfMonth(now);
 const thisYearStart = startOfYear(now);
 const thisYearEnd = endOfYear(now);

 // Exact matches to common periods
 const isFullThisWeek = same(from, thisWeekStart) && same(to, thisWeekEnd);
 const isFullThisMonth = same(from, thisMonthStart) && same(to, thisMonthEnd);
 const isFullThisYear = same(from, thisYearStart) && same(to, thisYearEnd);

 // 1) Single day selections
 if (singleDay) {
  if (isToday(from)) return "Today overview";
  if (isYesterday(from)) return "Yesterday overview";

  // Same month/year as now? keep it compact
  if (isSameYear(from, now) && isSameMonth(from, now)) {
   return `${format(from, "MMM d")} overview`;
  }
  // Otherwise include year
  return `${format(from, "MMM d, yyyy")} overview`;
 }

 // 2) Whole standard periods
 if (isFullThisWeek) return "This week overview";
 if (isFullThisMonth) return "This month overview";
 if (isFullThisYear) return `${format(now, "yyyy")} overview`;

 // 3) Spans multiple years
 if (!isSameYear(from, to)) {
  // If it’s an exact multi-year range (full years), show years only
  const isFullYearSpan =
   same(from, startOfYear(from)) && same(to, endOfYear(to));
  if (isFullYearSpan) {
   return `${format(from, "yyyy")} – ${format(to, "yyyy")} overview`;
  }
  // Otherwise show full dates with years
  return `${format(from, "MMM d, yyyy")} – ${format(
   to,
   "MMM d, yyyy"
  )} overview`;
 }

 // 4) Same year
 // a) Full single month (but not current month)
 if (isSameMonth(from, to)) {
  const isFullThatMonth =
   same(from, startOfMonth(from)) && same(to, endOfMonth(to));
  if (isFullThatMonth) {
   // e.g. "July 2025 overview"
   return `${format(from, "MMMM yyyy")} overview`;
  }
  // Partial month range, same month
  // If it's the current year, you can omit the year for brevity
  const fmt = isSameYear(from, now) ? "MMM d" : "MMM d, yyyy";
  const endFmt =
   isSameYear(to, now) && isSameMonth(from, to) ? "d" : "MMM d, yyyy";
  return `${format(from, fmt)} – ${format(to, endFmt)} overview`;
 }

 // b) Multiple whole months inside the same year (e.g., prev month to this month)
 const isFullMonthSpan =
  same(from, startOfMonth(from)) && same(to, endOfMonth(to));
 if (isFullMonthSpan) {
  // e.g. "Aug – Sep 2025 overview"
  const sameYr = isSameYear(from, to);
  if (sameYr) {
   return `${format(from, "MMM")} – ${format(to, "MMM yyyy")} overview`;
  }
 }

 // c) Generic same-year range
 // If the end date is in current month, you can keep it compact; otherwise include months
 const includeYear = !isSameYear(from, now); // outside current year → always include year
 const leftFmt = includeYear ? "MMM d, yyyy" : "MMM d";
 const rightFmt = includeYear ? "MMM d, yyyy" : "MMM d";
 return `${format(from, leftFmt)} – ${format(to, rightFmt)} overview`;
}
