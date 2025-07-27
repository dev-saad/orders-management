// Helper to build href with updated page param

import { useSearchParams } from "next/navigation";
import { useCallback } from "react";
export function useBuildHref() {
 const searchParams = useSearchParams();

 return useCallback(
  (
   param: string,
   value: string | number | boolean,
   hash?: string | number
  ): string => {
   const params = new URLSearchParams(searchParams.toString());
   params.set(param, value.toString());
   if (value === "" || value === false) {
    params.delete(param);
   }
   let url = `?${params.toString()}`;
   if (hash) {
    url += `#${hash}`;
   }
   return url;
  },
  [searchParams]
 );
}
