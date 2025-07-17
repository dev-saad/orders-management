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
 const setIsEditProductSheetOpen = useGlobalStore(
  (state) => state.setIsEditProductSheetOpen
 );
 const setEditProductId = useGlobalStore((state) => state.setEditProductId);
 return (
  <div className="flex flex-col items-center w-full">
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
    contextMenuItems={[
     {
      name: "Edit",
      action: (row) => {
       setIsEditProductSheetOpen(true);
       setEditProductId(row.getValue("id"));
      },
     },
     {
      name: "Delete",
      action: async (row) => {
       try {
        toast.loading("Deleting product...", { id: "delete-product" });
        await deleteProducts([row.getValue("id")]);
        toast.success("Product deleted successfully", { id: "delete-product" });
       } catch (error) {
        toast.error(error instanceof Error && error.message, {
         id: "delete-product",
        });
       } finally {
        router.refresh();
       }
      },
      variant: "destructive",
     },
    ]}
   />
  </div>
 );
};

export default ProductsContent;
