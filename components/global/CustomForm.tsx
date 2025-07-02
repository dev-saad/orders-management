import { cn } from "@/lib/utils";
import { FormHTMLAttributes, ReactNode } from "react";
import { Button } from "../ui/button";
import { CustomSheetFooter } from "./CustomSheet";

const CustomForm = ({
 children,
 className,
 loading,
 closeBtnAction,
 type,
 ...props
}: {
 children: ReactNode;
 className?: string;
 loading: boolean;
 closeBtnAction: () => void;
 type: "sheet" | "default";
} & FormHTMLAttributes<HTMLFormElement>) => {
 return (
  <form className={cn(className)} {...props}>
   {children}
   {type === "sheet" ? (
    <CustomSheetFooter closeBtnAction={closeBtnAction} loading={loading} />
   ) : (
    <Button type="submit" loading={loading}>
     Create
    </Button>
   )}
  </form>
 );
};

export default CustomForm;
