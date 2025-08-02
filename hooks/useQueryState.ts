"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

type QueryValue =
 | string
 | number
 | boolean
 | Record<string, unknown>
 | undefined;

type QueryParamOptions<T extends QueryValue> = {
 defaultValue?: T;
 debounce?: number;
 removeParam?: string[];
};

function encodeValue(val: QueryValue): string | undefined {
 if (val === undefined) return undefined;
 if (typeof val === "object") return encodeURIComponent(JSON.stringify(val));
 return String(val);
}

function decodeValue<T extends QueryValue>(
 val: string | null,
 defaultValue?: T
): T {
 if (val === null) return defaultValue as T;

 try {
  const decoded = decodeURIComponent(val);
  return JSON.parse(decoded) as T;
 } catch {
  if (defaultValue !== undefined) {
   if (typeof defaultValue === "number") return Number(val) as T;
   if (typeof defaultValue === "boolean") return (val === "true") as T;
  }
  if (val === "true") return true as T;
  if (val === "false") return false as T;
  if (!isNaN(Number(val))) return Number(val) as T;
  return val as T;
 }
}

export function useQueryState<T extends QueryValue>(
 key: string,
 options?: QueryParamOptions<T>
) {
 const searchParams = useSearchParams();
 const debounceRef = useRef<NodeJS.Timeout | null>(null);
 const router = useRouter();

 const currentValue: T = useMemo(() => {
  return decodeValue<T>(searchParams.get(key), options?.defaultValue);
 }, [searchParams, key, options?.defaultValue]);

 const [pendingValue, setPendingValue] = useState<T>(currentValue);

 useEffect(() => {
  if (JSON.stringify(currentValue) !== JSON.stringify(pendingValue)) {
   setPendingValue(currentValue);
  }
 }, [currentValue, pendingValue]);

 const setValue = useCallback(
  (val: T) => {
   const updateURL = () => {
    const params = new URLSearchParams(searchParams);
    const encoded = encodeValue(val);
    const encodedDefault = encodeValue(options?.defaultValue);

    if (
     val === undefined ||
     encoded === undefined ||
     encoded === encodedDefault
    ) {
     params.delete(key);
     options?.removeParam?.forEach((p) => params.delete(p));
    } else {
     params.set(key, encoded);
    }

    router.replace(`?${params.toString()}`, { scroll: false });
    // if (options?.debounce) {
    //  setPendingValue(val);
    // } else {
    //  window.history.replaceState(null, "", `?${params.toString()}`);
    // }
   };

   if (options?.debounce) {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(updateURL, options.debounce);
   } else {
    updateURL();
   }
  },
  [key, searchParams, options, router]
 );

 return [pendingValue, setValue] as const;
}
