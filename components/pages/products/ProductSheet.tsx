"use client";

import FormSkeleton from "@/components/global/Skeletons/FormSkeleton";
import { Sheet } from "@/components/ui/sheet";
import { useQueryState } from "@/hooks/useQueryState";
import { productSheetParam } from "@/lib/config";
import { fetchProductById } from "@/lib/supabase/actions/client/products";
import { ProductRow } from "@/lib/types/productTypes";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
 CustomSheetContent,
 CustomSheetHeader,
} from "../../global/CustomSheet";
import ProductForm from "./ProductForm";
import ProductReadOnly from "./ProductReadOnly";

const ProductSheet = () => {
 const [open, setOpen] = useQueryState<boolean>(productSheetParam, {
  defaultValue: false,
  removeParam: ["id", "edit"],
 });
 const searchParams = useSearchParams();
 const productSheet = searchParams.get(productSheetParam) === "true";
 const id = searchParams.get("id") || "";
 const edit = searchParams.get("edit") === "true";
 const [product, setProduct] = useState<ProductRow>();
 const [loading, setLoading] = useState(false);

 useEffect(() => {
  if (!!productSheet && !!id) {
   (async () => {
    setLoading(true);
    try {
     const response = await fetchProductById(id);
     setProduct(response);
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
 console.log(product);

 const commonFormProps = {
  type: "sheet" as const,
  className: "flex-1",
 };

 const canEditLoaded = Boolean(id && edit && product && product.id === id);

 // Show the form if: (create mode) OR (edit mode and done loading with a valid product)
 const showForm =
  productSheet && ((!id && !edit) || (id && !loading && canEditLoaded));

 // Final props (add id/product only for the loaded edit case)
 const formProps = canEditLoaded
  ? { ...commonFormProps, id, product }
  : commonFormProps;

 return (
  <Sheet open={open} onOpenChange={setOpen}>
   <CustomSheetContent>
    <CustomSheetHeader
     title={
      id && edit
       ? "Edit product"
       : id && !edit
       ? "Product details"
       : "Add new product"
     }
    />

    {productSheet &&
     (showForm ? (
      <ProductForm {...formProps} />
     ) : id ? (
      loading ? (
       <FormSkeleton />
      ) : (
       product && <ProductReadOnly product={product} />
      )
     ) : null)}
   </CustomSheetContent>
  </Sheet>
 );
};

export default ProductSheet;

// export const EditOrderSheet = ({
//  products,
//  customers,
// }: {
//  products: ProductsType;
//  customers: CustomersType;
// }) => {
//  const [open, setOpen] = useQueryState<boolean>("editOrderSheet", {
//   defaultValue: false,
//   removeParam: ["id"],
//  });
//  return (
//   <Sheet open={open} onOpenChange={setOpen}>
//    <CustomSheetContent>
//     <CustomSheetHeader title="Edit order" description="Edit order details" />
//     <EditOrderForm products={products} customers={customers} />
//    </CustomSheetContent>
//   </Sheet>
//  );
// };
