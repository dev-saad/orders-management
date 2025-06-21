"use client";

import { deleteProducts } from "@/lib/supabase/actions/products";
import { productColumns } from "@/lib/tables/productTableCols";
import { IdType } from "@/lib/types";
import { ProductType } from "@/lib/types/productTypes";
import { cn } from "@/lib/utils";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { DataTable } from "../global/DataTable";
import DeleteAlertDialog from "../global/DeleteAlertDialog";
import Filters from "../global/Filters";
import H4 from "../typography/H4";

const ProductsTable = ({ data }: { data: ProductType[] }) => {
 const router = useRouter();
 const [selectedRows, setSelectedRows] = useState<IdType[]>([]);
 return (
  <div className="flex flex-col items-center w-full">
   <H4>Products</H4>
   <div className="flex flex-col gap-2 w-full">
    <Filters
     className={cn(
      "w-full md:w-fit max-sm:grid max-sm:grid-cols-6 [&>div]:first:col-span-6 ml-auto",
      selectedRows.length > 0
       ? "[&>div]:nth-[2]:col-span-5"
       : "[&>div]:nth-[2]:col-span-6"
     )}
     searchPlaceholder="Search by product name">
     {selectedRows.length > 0 && (
      <DeleteAlertDialog
       title="Are absolutely sure?"
       subtitle="This action cannot be undone. Deleting the products will delete the orders related to the product"
       onClick={async () => {
        toast.loading("Deleting selected products", { id: "delete-products" });
        try {
         await deleteProducts(selectedRows);
         router.refresh();
         toast.success("Products deleted successfully");
        } catch (error) {
         toast.error(error instanceof Error && error.message);
        } finally {
         toast.dismiss("delete-products");
        }
       }}
      />
     )}
    </Filters>
    <DataTable
     columns={productColumns}
     data={data}
     setSelectedRows={setSelectedRows}
    />
   </div>
  </div>
 );
};

export default ProductsTable;
