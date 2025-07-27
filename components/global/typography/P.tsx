import { cn } from "@/lib/utils";
import { ReactNode } from "react";

export function P({
 children,
 className,
 ...props
}: {
 children: ReactNode;
 className?: string;
}) {
 return (
  <p
   className={cn("leading-7 [&:not(:first-child)]:mt-6", className)}
   {...props}>
   {children}
  </p>
 );
}
