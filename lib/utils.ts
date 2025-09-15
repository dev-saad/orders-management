import { clsx, type ClassValue } from "clsx";
import { format, isSameDay, isSameMonth } from "date-fns";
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

// Reuse a single formatter to avoid repeatedly constructing Intl.NumberFormat
const priceFormatter = new Intl.NumberFormat("bn-BD", {
 style: "currency",
 currency: "BDT",
});

export const formatPrice = (price: string | number | unknown) => {
 const parsed = Number(price);
 const value = Number.isFinite(parsed) ? parsed : 0;
 return priceFormatter.format(value);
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

export function makeSmartDateFormatter(dateRange: DateRange) {
 const from = format(dateRange?.from as string, "yyyy-MM-dd HH:mm");
 const to = format(dateRange?.to as string, "yyyy-MM-dd HH:mm");
 const singleDay = !!(from && to && isSameDay(from, to));
 const now = new Date();

 console.log("single day", singleDay);

 return (v: string | number | Date) => {
  const d = v instanceof Date ? v : new Date(v);

  // If Today/Yesterday (i.e., single-day selection) → show hours
  if (singleDay) {
   return format(d, "ha"); // use "ha" if you prefer 12h, e.g. "1PM"
  }

  // If not current month → "MM dd"
  if (!isSameMonth(d, now)) {
   return format(d, "MMM dd");
  }

  // Otherwise (current month range) → "dd"
  return format(d, "MMM dd");
 };
}

export const discountPercent = (total: number, discount: number) =>
 total > 0 ? ((discount / total) * 100).toFixed(2) : 0;

export const salePrice = (original: number, percent: number) =>
 original * (1 - percent / 100);

export function normalizePhone(phone: string): string {
 // Remove +88 from the start if present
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
 // 1) Client: use the real browser origin
 if (typeof window !== "undefined") {
  return window.location.origin;
 }

 // 2) Server: prefer an explicit public site URL if you have one
 if (process.env.NEXT_PUBLIC_SITE_URL) {
  // should include protocol, e.g. https://my-site.com
  return process.env.NEXT_PUBLIC_SITE_URL;
 }

 // 3) Vercel: preview/prod exposes VERCEL_URL (no protocol)
 if (!!process.env.NEXT_PUBLIC_VERCEL_URL) {
  return `https://${process.env.NEXT_PUBLIC_VERCEL_URL}`;
 }

 // 4) Local dev fallback
 const port = process.env.PORT ?? 3000;
 return `http://localhost:${port}`;
}

export function formatDate(date: Date | undefined) {
 if (!date) {
  return "";
 }
 return date.toLocaleDateString("en-US", {
  day: "2-digit",
  month: "long",
  year: "numeric",
 });
}
export function isValidDate(date: Date | undefined) {
 if (!date) {
  return false;
 }
 return !isNaN(date.getTime());
}
