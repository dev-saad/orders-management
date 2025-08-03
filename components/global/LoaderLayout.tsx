"use client";

import { Loader } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useTransition } from "react";

export default function LoaderLayout({
 children,
}: {
 children: React.ReactNode;
}) {
 const searchParams = useSearchParams();
 const [isPending, startTransition] = useTransition();
 const prevParamsRef = useRef<string>("");

 useEffect(() => {
  const current = new URLSearchParams(searchParams.toString());
  const prev = new URLSearchParams(prevParamsRef.current);

  let shouldShowLoader = false;

  // Check if a param was added or changed (not removed)
  for (const [key, value] of current.entries()) {
   if (!prev.has(key) || prev.get(key) !== value) {
    shouldShowLoader = true;
    break;
   }
  }

  // Update ref after check
  prevParamsRef.current = searchParams.toString();

  if (shouldShowLoader) {
   const timeout = setTimeout(() => {
    startTransition(() => {});
   }, 300);
   return () => clearTimeout(timeout);
  }
 }, [searchParams]);

 return (
  <>
   {isPending && (
    <div className="fixed top-0 left-0 w-full h-dvh bg-black/80 flex justify-center items-center z-50">
     <Loader className="animate-spin size-20 text-secondary" />
    </div>
   )}
   {children}
  </>
 );
}
