"use client";

import { City } from "@/app/api/cities/route";
import FormSkeleton from "@/components/global/Skeletons/FormSkeleton";
import { Sheet } from "@/components/ui/sheet";
import { useQueryState } from "@/hooks/useQueryState";
import { customerSheetParam } from "@/lib/config";
import { fetchCustomerById } from "@/lib/supabase/actions/client/customers";
import { CustomerRow } from "@/lib/types/customerTypes";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { toast } from "sonner";
import {
 CustomSheetContent,
 CustomSheetHeader,
} from "../../global/CustomSheet";
import CustomerForm from "./CustomerForm";
import CustomerReadOnly from "./CustomerReadOnly";

const CustomerSheet = ({ cities }: { cities: City[] }) => {
 const [open, setOpen] = useQueryState<boolean>(customerSheetParam, {
  defaultValue: false,
  removeParam: ["id", "edit"],
 });
 const searchParams = useSearchParams();
 const customerSheet = searchParams.get(customerSheetParam) === "true";
 const id = searchParams.get("id") || "";
 const edit = searchParams.get("edit") === "true";
 const [customer, setCustomer] = useState<CustomerRow>();
 const [loading, setLoading] = useState(false);

 useEffect(() => {
  if (!!customerSheet && !!id) {
   (async () => {
    setLoading(true);
    try {
     const response = await fetchCustomerById(id);
     console.log(response);
     setCustomer(response);
    } catch (error) {
     setOpen(false);
     toast.error(
      error instanceof Error ? error.message : "Failed to fetch customer data"
     );
    } finally {
     setLoading(false);
    }
   })();
  }
  // eslint-disable-next-line react-hooks/exhaustive-deps
 }, [open]);

 const commonFormProps = {
  type: "sheet" as const,
  className: "flex-1",
  cities,
 };

 const canEditLoaded = Boolean(id && edit && customer && customer.id === id);

 // Show the form if: (create mode) OR (edit mode and done loading with a valid customer)
 const showForm =
  customerSheet && ((!id && !edit) || (id && !loading && canEditLoaded));

 // Final props (add id/customer only for the loaded edit case)
 const formProps = canEditLoaded
  ? { ...commonFormProps, id, customer }
  : commonFormProps;

 return (
  <Suspense>
   <Sheet open={open} onOpenChange={setOpen}>
    <CustomSheetContent>
     <CustomSheetHeader
      title={
       id && edit
        ? "Edit customer"
        : id && !edit
        ? "Customer details"
        : "Add new customer"
      }
     />

     {customerSheet &&
      (showForm ? (
       <CustomerForm {...formProps} />
      ) : id ? (
       loading ? (
        <FormSkeleton />
       ) : customer ? (
        <CustomerReadOnly customer={customer} />
       ) : (
        "No customer found"
       )
      ) : null)}
    </CustomSheetContent>
   </Sheet>
  </Suspense>
 );
};

export default CustomerSheet;
