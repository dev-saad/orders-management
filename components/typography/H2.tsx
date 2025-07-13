import { cn } from "@/lib/utils";
import { ReactNode } from "react";

const H2 = ({
 children,
 className,
 ...props
}: {
 children: ReactNode;
 className?: string;
}) => {
 return (
  <h2
   className={cn(
    "scroll-m-20 border-b pb-2 text-3xl font-semibold tracking-tight first:mt-0",
    className
   )}
   {...props}>
   {children}s
  </h2>
 );
};

export default H2;
