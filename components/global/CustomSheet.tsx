import { cn } from "@/lib/utils";
import { XIcon } from "lucide-react";
import { ReactNode } from "react";
import { Button, buttonVariants } from "../ui/button";
import {
 SheetClose,
 SheetContent,
 SheetDescription,
 SheetFooter,
 SheetHeader,
 SheetTitle,
} from "../ui/sheet";
import H4 from "./typography/H4";

export const CustomSheetContent = ({ children }: { children: ReactNode }) => {
 return (
  <SheetContent className="overflow-y-auto w-full max-w-[350px] sm:max-w-[400px] md:max-w-[600px] lg:max-w-[1000px] [&_.sheet-body]:p-4">
   {children}
  </SheetContent>
 );
};

export const CustomSheetHeader = ({
 title,
 description,
}: {
 children?: ReactNode;
 title: string;
 description?: string;
}) => {
 return (
  <SheetHeader className="border-b border-b-border sticky top-0 bg-background z-10">
   <SheetTitle asChild>
    <H4 className="mb-0">{title}</H4>
   </SheetTitle>
   {description && <SheetDescription>{description}</SheetDescription>}
   <SheetClose
    className={cn(
     buttonVariants({ variant: "ghost", size: "icon" }),
     "absolute right-2 top-2"
    )}>
    <XIcon />
   </SheetClose>
  </SheetHeader>
 );
};

export const CustomSheetFooter = ({
 children,
 loading,
 closeBtnAction,
 className,
 submitBtnName,
}: {
 children?: ReactNode;
 loading?: boolean;
 closeBtnAction?: () => void;
 className?: string;
 submitBtnName?: string;
}) => {
 return (
  <SheetFooter
   className={cn(
    "sticky bottom-0 bg-background border-t border-t-border",
    className
   )}>
   {children || (
    <div className="flex gap-2">
     <Button type="submit" loading={loading} className="flex-1">
      {submitBtnName || "Create"}
     </Button>
     <SheetClose asChild className="flex-1">
      <Button
       variant="destructiveOutline"
       onClick={closeBtnAction}
       disabled={loading}>
       Cancel
      </Button>
     </SheetClose>
    </div>
   )}
  </SheetFooter>
 );
};
