import { cn } from "@/lib/utils";
import { ReactNode } from "react";

const H4 = ({
 children,
 className,
 ...props
}: {
 children: ReactNode;
 className?: string;
}) => {
 return (
  <h4
   className={cn(
    "scroll-m-20 text-xl font-semibold tracking-tight mb-8",
    className
   )}
   {...props}>
   {children}
  </h4>
 );
};

export default H4;
