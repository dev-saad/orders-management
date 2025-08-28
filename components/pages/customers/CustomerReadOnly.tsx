"use client";

import CopyElement from "@/components/global/CopyElement";
import { CustomSheetFooter } from "@/components/global/CustomSheet";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { useBuildHref } from "@/hooks/useBuildHref";
import { CustomerRow } from "@/lib/types/customerTypes";
import { cn, normalizePhone } from "@/lib/utils";
import { format } from "date-fns";
import Link from "next/link";

const CustomerReadOnly = ({ customer }: { customer: CustomerRow }) => {
 const buildHref = useBuildHref();

 return (
  <>
   <div className="sheet-body">
    <Card className="w-full">
     <CardHeader>
      <CardTitle className="text-lg font-semibold">{customer.name}</CardTitle>
      <p className="text-sm text-muted-foreground">
       Created at: {format(new Date(customer.created_at), "PPpp")}
      </p>
     </CardHeader>
     <CardContent className="space-y-4">
      <div className="flex flex-col items-start">
       <span className="text-xs text-muted-foreground">Phone</span>
       <CopyElement copy={normalizePhone(customer.phone)}>
        <Link
         href={`tel:${customer.phone}`}
         className={cn(
          buttonVariants({ variant: "link" }),
          "p-0 h-fit text-base"
         )}>
         {customer.phone}
        </Link>
       </CopyElement>
      </div>
      <Separator />

      <div>
       <span className="text-xs text-muted-foreground">Address</span>
       <p className="font-medium">{customer.address}</p>
      </div>
      <Separator />

      <div>
       <p className="text-xs text-muted-foreground">City</p>
       <p className="font-medium">{customer.city}</p>
      </div>
      {customer.area && (
       <>
        <Separator />
        <div>
         <p className="text-xs text-muted-foreground">Area</p>
         <p className="font-medium">{customer.area}</p>
        </div>
       </>
      )}
     </CardContent>
    </Card>
   </div>
   <CustomSheetFooter
    closeBtnName="Close"
    submitBtn={
     <Link href={buildHref("edit", true)} className={cn(buttonVariants({}))}>
      Edit
     </Link>
    }
   />
  </>
 );
};

export default CustomerReadOnly;
