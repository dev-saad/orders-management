import { cn } from "@/lib/utils";
import { ReactNode } from "react";

const H1 = ({
 children,
 className,
 ...props
}: {
 children: ReactNode;
 className?: string;
}) => {
 return (
  <h1
   className={cn(
    "scroll-m-20 text-center text-4xl font-extrabold tracking-tight text-balance",
    className
   )}
   {...props}>
   {children}
  </h1>
 );
};

export default H1;
