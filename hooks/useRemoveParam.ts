import { useRouter, useSearchParams } from "next/navigation";
import { useCallback } from "react";

export function useRemoveParam() {
 const router = useRouter();
 const searchParams = useSearchParams();

 return useCallback(
  (param: string | string[]) => {
   const params = new URLSearchParams(searchParams.toString());

   if (typeof param === "string") {
    params.delete(param);
   } else {
    param.forEach((p) => params.delete(p));
   }

   // Avoid prefetch, just replace
   router.replace(`?${params.toString()}`, { scroll: false });
  },
  [searchParams, router]
 );
}
