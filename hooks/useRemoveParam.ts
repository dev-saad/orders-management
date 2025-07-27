import { useRouter, useSearchParams } from "next/navigation";
import { useCallback } from "react";
export function useRemoveParam() {
 const searchParams = useSearchParams();
 const router = useRouter();

 return useCallback(
  (param: string | string[]) => {
   const params = new URLSearchParams(searchParams.toString());
   if (typeof param === "string") {
    params.delete(param); // change "status" to your param key
   } else if (Array.isArray(param)) {
    param.forEach((p) => {
     params.delete(p);
    });
   }

   router.replace(`?${params.toString()}`, { scroll: false });
  },
  [searchParams, router]
 );
}
