import { cn, copyToClipboard } from "@/lib/utils";
import { CopyIcon } from "lucide-react";
import { ReactNode } from "react";

const CopyElement = ({
 children,
 copy,
 className,
}: {
 children: ReactNode;
 copy: string;
 className?: string;
}) => {
 return (
  <div className={cn("flex items-center gap-2 group", className)}>
   {children}
   {copy && (
    <button
     onClick={() => copyToClipboard(copy)}
     className="opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer">
     <span className="sr-only">Copy</span>
     <CopyIcon className="w-4 h-4 text-muted-foreground hover:text-primary" />
    </button>
   )}
  </div>
 );
};

export default CopyElement;
