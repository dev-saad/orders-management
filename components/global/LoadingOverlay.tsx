"use client";

import { useIsLoading } from "@/lib/loading";
import { cn } from "@/lib/utils";
import { PropsWithChildren } from "react";

type Props = PropsWithChildren<{
 name?: string;
 loading?: boolean;
 blur?: boolean;
 className?: string;
 overlayClassName?: string;
 label?: string;
 activeClass?: string;
}>;

export default function LoadingOverlay({
 name,
 loading,
 blur = true,
 className,
 overlayClassName,
 label = "Loading…",
 children,
 activeClass,
}: Props) {
 const isChannelOn = useIsLoading(name);
 const isOn = typeof loading === "boolean" ? loading : isChannelOn;

 return (
  <div className={cn("relative", className, isOn && activeClass)}>
   <div
    className={cn(
     isOn && blur ? "pointer-events-none opacity-60" : "",
     "transition-opacity"
    )}>
    {children}
   </div>
   {isOn && (
    <div
     aria-live="polite"
     aria-busy="true"
     className={cn(
      "absolute inset-0 z-10 grid place-items-center bg-background/40 backdrop-blur-sm",
      overlayClassName
     )}>
     <div className="flex items-center gap-3">
      <div className="h-5 w-5 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      <span className="text-sm text-muted-foreground">{label}</span>
     </div>
    </div>
   )}
  </div>
 );
}
