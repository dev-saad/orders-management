import { cn } from "@/lib/utils";
import { FormHTMLAttributes, ReactNode } from "react";
import { Button } from "../ui/button";
import { CustomSheetFooter } from "./CustomSheet";

const CustomForm = ({
 children,
 className,
 loading,
 closeBtnAction,
 type = "default",
 submitBtnName,
 footerClass,
 footer,
 ...props
}: {
 children: ReactNode;
 className?: string;
 loading?: boolean;
 closeBtnAction?: () => void;
 type?: "sheet" | "default";
 submitBtnName?: string;
 footer?: ReactNode;
 footerClass?: string;
} & FormHTMLAttributes<HTMLFormElement>) => {
 return (
  <form
   className={cn(
    "flex flex-col @container",
    type === "sheet" && "gap-5 h-full w-full",
    className
   )}
   {...props}>
   <div className="p-4 grid grid-cols-1 @md:grid-cols-2 gap-5">{children}</div>
   {type === "sheet" ? (
    <CustomSheetFooter
     closeBtnAction={closeBtnAction}
     loading={loading}
     submitBtnName={submitBtnName}
     className={footerClass}>
     {footer}
    </CustomSheetFooter>
   ) : (
    <Button type="submit" loading={loading}>
     {submitBtnName || "Create"}
    </Button>
   )}
  </form>
 );
};

export default CustomForm;
