import { clsx, type ClassValue } from "clsx";
import { toast } from "sonner";
import { twMerge } from "tailwind-merge";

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
 const formattedPrice = new Intl.NumberFormat("bd-BD", {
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
