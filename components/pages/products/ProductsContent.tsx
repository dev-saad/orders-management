// components/pages/products/ProductsContent.tsx
"use client";

import CustomPagination from "@/components/global/CustomPagination";
import InputWithLabel from "@/components/global/InputWithLabel";
import LoadingOverlay from "@/components/global/LoadingOverlay";
import { Button, buttonVariants } from "@/components/ui/button"; // 👈 use Button
import {
 Dialog,
 DialogContent,
 DialogHeader,
 DialogTitle,
} from "@/components/ui/dialog";
import { useIsMobile } from "@/hooks/use-mobile";
import { useBuildHref } from "@/hooks/useBuildHref";
import {
 addStockForProducts,
 deleteProducts,
} from "@/lib/supabase/actions/server/products"; // 👈 new
import { productColumns } from "@/lib/tables/productTableCols";
import {
 CategoryType,
 ProductRow,
 ProductsType,
} from "@/lib/types/productTypes";
import { cn } from "@/lib/utils";
import { PackagePlus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import DeleteAlertDialog from "../../global/CustomAlertDialog";
import { DataTable, DataTableHeader } from "../../global/DataTable";
import Filters from "../../global/Filters";

const ProductsContent = ({
 data,
 totalPages,
 categories,
 totalItems,
}: {
 data: ProductsType;
 categories: CategoryType[];
 totalPages: number;
 totalItems: number;
}) => {
 const router = useRouter();
 const buildHref = useBuildHref();
 const isMobile = useIsMobile();
 const [isPending, startTransition] = useTransition();

 // selected rows from DataTable (bulk actions)
 const [selectedRows, setSelectedRows] = useState<string[]>([]);

 // context-menu flows
 const [selectedProductIds, setSelectedProductIds] = useState<string[]>([]);
 const [openDeleteDialog, setOpenDeleteDialog] = useState(false);
 const [openStockDialog, setOpenStockDialog] = useState(false);

 // add-stock dialog state
 const [addQty, setAddQty] = useState<number>(0);

 const categoryOptions = categories.map((category) => ({
  label: category.name,
  value: category.id,
 }));

 async function handleAddStock() {
  const ids = selectedProductIds.length ? selectedProductIds : selectedRows;
  if (!ids.length) {
   toast.error("Select at least one product.");
   return;
  }
  const qty = Number(addQty);
  if (!Number.isFinite(qty) || qty === 0) {
   toast.error("Enter a non-zero quantity to add.");
   return;
  }

  toast.loading("Updating stock…", { id: "add-stock" });
  try {
   await addStockForProducts(ids, qty);
   toast.success("Stock updated.", { id: "add-stock" });
   setOpenStockDialog(false);
   setAddQty(0);
   setSelectedProductIds([]);
   startTransition(() => router.refresh());
  } catch (e) {
   toast.error(e instanceof Error ? e.message : "Failed to update stock.", {
    id: "add-stock",
   });
  }
 }

 return (
  <div>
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
        options: [{ label: "All", value: "all" }, ...categoryOptions],
       },
      ],
     }}
    />
    <Link
     href={buildHref("productSheet", "true")}
     prefetch
     shallow
     className={cn(buttonVariants({ size: isMobile ? "icon" : "default" }))}>
     <PackagePlus />
     <span className="hidden sm:block">New product</span>
    </Link>
   </DataTableHeader>

   {/* Delete confirm */}
   <DeleteAlertDialog
    title="Are you sure?"
    subtitle="Once you delete, you can't recover the product(s)."
    noBtn
    customOpen={openDeleteDialog}
    setCustomOpen={setOpenDeleteDialog}
    onClick={async () => {
     try {
      if (selectedProductIds.length) {
       toast.loading(
        `Deleting ${selectedProductIds.length > 1 ? "products" : "product"}`,
        { id: "delete-product" }
       );
       await deleteProducts(selectedProductIds);
       toast.success(
        `${
         selectedProductIds.length > 1 ? "Products" : "Product"
        } deleted successfully`,
        { id: "delete-product" }
       );
      }
     } catch (error) {
      toast.error(error instanceof Error && error.message);
     } finally {
      setSelectedProductIds([]);
      router.refresh();
     }
    }}
   />

   {/* Add stock dialog */}
   <Dialog open={openStockDialog} onOpenChange={setOpenStockDialog}>
    <DialogContent>
     <DialogHeader>
      <DialogTitle>
       Add stock to selected product
       {(selectedProductIds.length ?? selectedRows.length) > 1 ? "s" : ""}
      </DialogTitle>
     </DialogHeader>

     <div className="space-y-4">
      <div>
       <label className="text-sm font-medium">Quantity to add</label>
       <InputWithLabel
        id="stock-update-change"
        type="number"
        inputMode="numeric"
        min={-999999}
        step={1}
        value={addQty}
        defaultValue={0}
        onChange={(e) => setAddQty(Number(e.target.value))}
        placeholder="e.g. 20"
       />
       <p className="text-xs text-muted-foreground mt-1">
        Positive to add, negative to subtract. Result never goes below 0.
       </p>
      </div>

      <div className="flex justify-end gap-2">
       <Button variant="outline" onClick={() => setOpenStockDialog(false)}>
        Cancel
       </Button>
       <Button onClick={handleAddStock} disabled={isPending}>
        {isPending ? "Updating…" : "Add stock"}
       </Button>
      </div>
     </div>
    </DialogContent>
   </Dialog>

   <LoadingOverlay name="filter" activeClass="max-h-[90dvh]">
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
       name: "Add stock", // 👈 fixed label
       action: async ({ rowIds }) => {
        setSelectedProductIds(rowIds);
        setOpenStockDialog(true);
       },
      },
      {
       name: "Delete",
       variant: "destructive",
       action: async ({ rowIds }) => {
        setSelectedProductIds(rowIds);
        setOpenDeleteDialog(true);
       },
      },
     ]}
    />
   </LoadingOverlay>

   <CustomPagination totalPages={totalPages} totalItems={totalItems} />
  </div>
 );
};

export default ProductsContent;
