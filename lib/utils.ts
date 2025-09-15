// lib/utils.ts
import { clsx, type ClassValue } from "clsx";
import { format, isSameDay, isSameMonth } from "date-fns";
import { cache } from "react";
import { DateRange } from "react-day-picker";
import { toast } from "sonner";
import { twMerge } from "tailwind-merge";

type DateLike = Date | string | undefined;
type Range = { from?: DateLike; to?: DateLike };

export function cn(...inputs: ClassValue[]) {
 return twMerge(clsx(inputs));
}

export const returnBoolean = (val: string | null | undefined) => {
 return val === "true" ? true : val === "false" ? false : false;
};

export const isOnlyNumbers = (str: string) => /^\d+$/.test(str);

const priceFormatter = new Intl.NumberFormat("bn-BD", {
 style: "currency",
 currency: "BDT",
});

export const formatPrice = (price: string | number | unknown) => {
 const parsed = Number(price);
 const value = Number.isFinite(parsed) ? parsed : 0;
 return priceFormatter.format(value);
};

export const capitalize = (val: string) =>
 String(val).charAt(0).toUpperCase() + String(val).slice(1);

export const copyToClipboard = async (text: string) => {
 try {
  await navigator.clipboard.writeText(text);
  toast.success(`Copied to clipboard`);
 } catch (err) {
  toast.error(`Failed to copy! ${err}`);
 }
};

export const ORDER_INVOICE_RE = /^PB\d{4}$/;
export const PRODUCT_CODE_RE = /^PBP\d{4}$/;

export function customFormatChecker(format: RegExp, value: string): boolean {
 const v = value.trim().toUpperCase();
 return format.test(v);
}

export function isPBCode(input: string): boolean {
 const PB_CODE_RE = /^PB\d{4}$/;
 const v = input.trim().toUpperCase();
 return PB_CODE_RE.test(v);
}

export function makeSmartDateFormatter(dateRange: Range) {
 const toDate = (v?: DateLike) =>
  v ? (v instanceof Date ? v : new Date(v)) : undefined;
 const from = toDate(dateRange?.from);
 const to = toDate(dateRange?.to) ?? from;
 const singleDay = !!(from && to && isSameDay(from, to));
 const now = new Date();

 return (v: string | number | Date) => {
  const d = v instanceof Date ? v : new Date(v);

  if (singleDay) {
   // hour label when a single day is selected
   return format(d, "ha");
  }
  if (!isSameMonth(d, now)) {
   return format(d, "MMM dd");
  }
  return format(d, "MMM dd");
 };
}

export const discountPercent = (total: number, discount: number) =>
 total > 0 ? ((discount / total) * 100).toFixed(2) : 0;

export const salePrice = (original: number, percent: number) =>
 original * (1 - percent / 100);

export function normalizePhone(phone: string): string {
 return phone.replace(/^\+88/, "");
}

export type UuidString = string & { readonly __brand: "uuid" };
export const UUID_REGEX =
 /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export function isUuid(value: unknown): value is UuidString {
 return typeof value === "string" && UUID_REGEX.test(value);
}

export function clampText(
 input: string,
 limit = 380,
 suffix = "… more"
): string {
 if (input.length <= limit) return input;
 const keep = Math.max(0, limit - suffix.length);
 return input.slice(0, keep).trimEnd() + suffix;
}

export function sleep(ms: number) {
 return new Promise((r) => setTimeout(r, ms));
}

// lib/utils/getBaseUrl.ts
export function getBaseUrl() {
 if (typeof window !== "undefined") {
  return window.location.origin;
 }
 if (process.env.NEXT_PUBLIC_SITE_URL) {
  return process.env.NEXT_PUBLIC_SITE_URL;
 }
 if (!!process.env.NEXT_PUBLIC_VERCEL_URL) {
  return `https://${process.env.NEXT_PUBLIC_VERCEL_URL}`;
 }
 const port = process.env.PORT ?? 3000;
 return `http://localhost:${port}`;
}

export function formatDate(date: Date | undefined) {
 if (!date) return "";
 return date.toLocaleDateString("en-US", {
  day: "2-digit",
  month: "long",
  year: "numeric",
 });
}
export function isValidDate(date: Date | undefined) {
 if (!date) return false;
 return !isNaN(date.getTime());
}

export function tryParseDateRange(val: string | null): DateRange | null {
 if (!val) return null;
 try {
  const parsed = JSON.parse(val) as DateRange;
  if (parsed && ("from" in parsed || "to" in parsed)) return parsed;
 } catch {}
 return null;
}

/** Coerce parsed values (string/Date) into Dates so format() & Calendar are happy */
export function coerceToDateRange(r: DateRange | null): DateRange | undefined {
 if (!r) return undefined;
 const from = r.from ? new Date(r.from as unknown as string) : undefined;
 const to = r.to ? new Date(r.to as unknown as string) : undefined;
 return { from, to };
}

// The first component that calls `getNow()` will
// trigger the creation of the `Date` instance.
export const getNow = cache(() => new Date());
