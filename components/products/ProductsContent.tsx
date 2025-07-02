"use client";

import { deleteProducts } from "@/lib/supabase/actions/products";
import { productColumns } from "@/lib/tables/productTableCols";
import { IdType } from "@/lib/types";
import { ProductType } from "@/lib/types/productTypes";
import { useGlobalStore } from "@/store/globalStore";
import { PlusCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { DataTable, DataTableHeader } from "../global/DataTable";
import DeleteAlertDialog from "../global/DeleteAlertDialog";
import Filters from "../global/Filters";
import { Button } from "../ui/button";

const ProductsContent = ({ data }: { data: ProductType[] }) => {
 const router = useRouter();
 const [selectedRows, setSelectedRows] = useState<IdType[]>([]);
 const setIsNewProductSheetOpen = useGlobalStore(
  (state) => state.setIsNewProductSheetOpen
 );
 return (
  <div className="flex flex-col items-center w-full">
   <div className="flex flex-col gap-2 w-full">
    <DataTableHeader>
     <Filters className="w-full" searchPlaceholder="Search by product name" />
     <div className="flex items-center gap-2 ml-auto">
      <Button onClick={() => setIsNewProductSheetOpen(true)}>
       New product
       <PlusCircle />
      </Button>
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
     </div>
    </DataTableHeader>
    <DataTable
     columns={productColumns}
     data={data}
     setSelectedRows={setSelectedRows}
    />
   </div>
  </div>
 );
};

export default ProductsContent;
