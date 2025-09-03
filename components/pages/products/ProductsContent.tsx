"use client";

import CustomPagination from "@/components/global/CustomPagination";
import { useBuildHref } from "@/hooks/useBuildHref";
import { deleteProducts } from "@/lib/supabase/actions/server/products";
import { productColumns } from "@/lib/tables/productTableCols";
import {
 CategoriesType,
 ProductRow,
 ProductsType,
} from "@/lib/types/productTypes";
import { cn } from "@/lib/utils";
import { PackagePlus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import DeleteAlertDialog from "../../global/CustomAlertDialog";
import { DataTable, DataTableHeader } from "../../global/DataTable";
import Filters from "../../global/Filters";
import { buttonVariants } from "../../ui/button";

const ProductsContent = ({
 data,
 totalPages,
 categories,
}: {
 data: ProductsType;
 categories: CategoriesType;
 totalPages: number;
}) => {
 const router = useRouter();
 const buildHref = useBuildHref();

 // selected rows from DataTable (bulk actions)
 const [selectedRows, setSelectedRows] = useState<string[]>([]);

 // context-menu delete flow (single or multi)
 const [selectedOrderIds, setSelectedOrderIds] = useState<string[]>([]);
 const [openDeleteDialog, setOpenDeleteDialog] = useState(false);
 const categoryOptions = categories.map((category) => ({
  label: category.name,
  value: category.id,
 }));

 return (
  <div>
   {/* <Button
    type="submit"
    onClick={async () =>
     await syncWooNow({ setPrimaryCategory: true, onlyUnsetPrimary: true })
    }>
    Sync Woo → Supabase
   </Button> */}
   <DataTableHeader>
    <Filters
     className="w-full"
     searchPlaceholder="Search by product name"
     filters={{
      groups: [
       {
        kind: "select",
        name: "category",
        label: "Category",
        options: [
         {
          label: "All",
          value: "all",
         },
         ...categoryOptions,
        ],
       },
      ],
     }}
    />
    <Link
     href={buildHref("productSheet", "true")}
     prefetch
     shallow
     className={cn(buttonVariants({}))}>
     <PackagePlus />
     <span className="hidden sm:block">New product</span>
    </Link>
   </DataTableHeader>

   {/* Context-menu Delete: confirm then run */}
   <DeleteAlertDialog
    title="Are you sure?"
    subtitle="Once you delete, you can't recover the product(s)."
    noBtn
    customOpen={openDeleteDialog}
    setCustomOpen={setOpenDeleteDialog}
    onClick={async () => {
     try {
      if (selectedOrderIds.length) {
       toast.loading(
        `Deleting ${selectedOrderIds.length > 1 ? "products" : "product"}`,
        { id: "delete-product" }
       );
       await deleteProducts(selectedOrderIds);
       toast.success(
        `${
         selectedOrderIds.length > 1 ? "Products" : "Product"
        } deleted successfully`,
        { id: "delete-product" }
       );
      }
     } catch (error) {
      toast.error(error instanceof Error && error.message);
     } finally {
      setSelectedOrderIds([]);
      router.refresh();
     }
    }}
   />

   <DataTable<ProductRow, unknown>
    columns={productColumns}
    data={data}
    setSelectedRows={setSelectedRows}
    variant="cards"
    maxCardHeight="max-h-[400px]"
    cardHeaderAccessor="product_code"
    hiddenColumns={["product_code"]}
    contextMenuItems={[
     {
      header: "Actions",
      name: "View",
      href: {
       link: (row) =>
        buildHref("productSheet", "true") + `&id=${row.getValue("id")}`,
       shallow: true,
       prefetch: true,
       scroll: false,
      },
      hidden: selectedRows.length > 1,
     },
     {
      name: "Edit",
      href: {
       link: (row) =>
        buildHref("productSheet", "true") +
        `&id=${row.getValue("id")}&edit=true`,
       shallow: true,
       prefetch: true,
       scroll: false,
      },
      hidden: selectedRows.length > 1,
     },
     {
      name: "Delete",
      variant: "destructive",
      // IMPORTANT: match the new DataTable signature -> action({ rowIds })
      action: async ({ rowIds }) => {
       // open confirm dialog; deletion is executed in the dialog's onClick
       setSelectedOrderIds(rowIds);
       setOpenDeleteDialog(true);
      },
     },
    ]}
   />

   <CustomPagination totalPages={totalPages} />
  </div>
 );
};

export default ProductsContent;
