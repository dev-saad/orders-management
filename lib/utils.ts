import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
 return twMerge(clsx(inputs));
}

// export const formatPrice = new Intl.NumberFormat("bn-BD", {
//  style: "currency",
//  currency: "BDT",
// });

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
