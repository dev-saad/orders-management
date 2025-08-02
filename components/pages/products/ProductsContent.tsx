"use client";

import { useBuildHref } from "@/hooks/useBuildHref";
import { deleteProducts } from "@/lib/supabase/actions/client/products";
import { productColumns } from "@/lib/tables/productTableCols";
import { IdType } from "@/lib/types";
import { ProductType } from "@/lib/types/productTypes";
import { cn } from "@/lib/utils";
import { PlusCircle } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { DataTable, DataTableHeader } from "../../global/DataTable";
import DeleteAlertDialog from "../../global/DeleteAlertDialog";
import Filters from "../../global/Filters";
import { buttonVariants } from "../../ui/button";

const ProductsContent = ({ data }: { data: ProductType[] }) => {
 const router = useRouter();
 const [selectedRows, setSelectedRows] = useState<IdType[]>([]);
 const buildHref = useBuildHref();
 return (
  <div>
   <DataTableHeader>
    <Filters className="w-full" searchPlaceholder="Search by product name" />
    <div className="flex items-center gap-2 ml-auto">
     <Link
      href={buildHref("newProductSheet", "true")}
      shallow
      className={cn(buttonVariants({}))}>
      <PlusCircle />
      New product
     </Link>
     {selectedRows.length > 0 && (
      <DeleteAlertDialog
       title="Are absolutely sure?"
       subtitle="This action cannot be undone. Deleting the products will delete the orders related to the product"
       onClick={async () => {
        toast.loading("Deleting selected products", { id: "delete-products" });
        try {
         await deleteProducts(selectedRows);
         toast.success("Products deleted successfully", {
          id: "delete-products",
         });
         setSelectedRows([]);
        } catch (error) {
         toast.error(error instanceof Error && error.message, {
          id: "delete-products",
         });
        } finally {
         router.refresh();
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
      href: {
       link: (row) =>
        buildHref("editProductSheet", "true") + `&id=${row.getValue("id")}`,
       shallow: true,
       prefetch: true,
       scroll: false,
      },
     },
     {
      name: "Delete",
      action: async (row) => {
       try {
        toast.loading("Deleting product", { id: "delete-product" });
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
