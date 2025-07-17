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
 ...props
}: {
 children: ReactNode;
 className?: string;
 loading?: boolean;
 closeBtnAction?: () => void;
 type?: "sheet" | "default";
 submitBtnName?: string;
} & FormHTMLAttributes<HTMLFormElement>) => {
 return (
  <form className={cn("flex flex-col @container", className)} {...props}>
   <div className="p-4">{children}</div>
   {type === "sheet" ? (
    <CustomSheetFooter
     closeBtnAction={closeBtnAction}
     loading={loading}
     submitBtnName={submitBtnName}
    />
   ) : (
    <Button type="submit" loading={loading}>
     {submitBtnName || "Create"}
    </Button>
   )}
  </form>
 );
};

export default CustomForm;
