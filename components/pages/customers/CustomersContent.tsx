"use client";

import DeleteAlertDialog from "@/components/global/CustomAlertDialog";
import CustomPagination from "@/components/global/CustomPagination";
import { DataTable, DataTableHeader } from "@/components/global/DataTable";
import Filters from "@/components/global/Filters";
import LoadingOverlay from "@/components/global/LoadingOverlay";
import { buttonVariants } from "@/components/ui/button";
import { useIsMobile } from "@/hooks/use-mobile";
import { useBuildHref } from "@/hooks/useBuildHref";
import { customerSheetParam } from "@/lib/config";
import { deleteCustomers } from "@/lib/supabase/actions/server/customers";
import { customerColumns } from "@/lib/tables/customerTableCols";
import { CustomersType } from "@/lib/types/customerTypes";
import { cn } from "@/lib/utils";
import { UserPlus2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

const CustomersContent = ({
 data,
 totalPages,
 totalItems,
}: {
 data: CustomersType;
 totalPages: number;
 totalItems: number;
}) => {
 const [selectedRows, setSelectedRows] = useState<string[]>([]);
 const router = useRouter();
 const buildHref = useBuildHref();
 const isMobile = useIsMobile();
 return (
  <div>
   <DataTableHeader>
    <Filters
     className="w-full"
     searchPlaceholder="Search by customer details or id"
    />
    <div className="flex items-center gap-2 ml-auto">
     <Link
      href={buildHref("customerSheet", "true")}
      shallow
      prefetch
      scroll={false}
      className={cn(buttonVariants({ size: isMobile ? "icon" : "default" }))}>
      <UserPlus2 />
      <span className="hidden sm:block">New customer</span>
     </Link>
     {selectedRows.length > 0 && (
      <DeleteAlertDialog
       title="Are absolutely sure?"
       subtitle="This action cannot be undone. This will permanently delete the selected customers."
       onClick={async () => {
        toast.loading("Deleting selected customers", {
         id: "delete-customers",
        });
        try {
         await deleteCustomers(selectedRows);
         toast.success("Customers deleted successfully", {
          id: "delete-customers",
         });
         setSelectedRows([]);
        } catch (error) {
         toast.error(error instanceof Error && error.message);
        } finally {
         router.refresh();
        }
       }}
      />
     )}
    </div>
   </DataTableHeader>
   <LoadingOverlay name="filter" activeClass="max-h-[90dvh]">
    <DataTable
     columns={customerColumns}
     data={data}
     setSelectedRows={setSelectedRows}
     contextMenuItems={[
      {
       name: "View",
       href: {
        link: (row) =>
         buildHref(customerSheetParam, "true") + `&id=${row.original.id}`,
        shallow: true,
        prefetch: true,
        scroll: false,
       },
      },
      {
       name: "Edit",
       href: {
        link: (row) =>
         buildHref(customerSheetParam, "true") +
         `&id=${row.original.id}&edit=true`,
        shallow: true,
        prefetch: true,
        scroll: false,
       },
      },
      {
       name: "Delete",
       action: async ({ rowIds }) => {
        try {
         toast.loading("Deleting customer", { id: "delete-customer" });
         await deleteCustomers(rowIds);
         toast.success("Customer deleted successfully", {
          id: "delete-customer",
         });
        } catch (error) {
         toast.error(error instanceof Error && error.message, {
          id: "delete-customer",
         });
        } finally {
         router.refresh();
        }
       },
       variant: "destructive",
      },
     ]}
    />
   </LoadingOverlay>
   <CustomPagination totalPages={totalPages} totalItems={totalItems} />
  </div>
 );
};

export default CustomersContent;
