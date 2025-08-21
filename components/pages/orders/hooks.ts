import { OrderSchema } from "@/lib/schemas/orderSchemas";
import { ProductRow, ProductsType } from "@/lib/types/productTypes";
import { useMemo } from "react";
import { UseFormReturn, useWatch } from "react-hook-form";
import { z } from "zod";

export function productDisabledInfo(p: ProductRow) {
 if (!p.variants?.length) {
  const stock = Number(p.in_stock ?? 0);
  return {
   disabled: stock <= 0,
   disabledText: stock <= 0 ? "(Out of stock)" : undefined,
  };
 }
 const group = p.variants[0];
 const anyInStock = group.options.some((opt) => Number(opt.in_stock ?? 0) > 0);
 return {
  disabled: !anyInStock,
  disabledText: !anyInStock ? "(All opt out of stock)" : undefined,
 };
}

/* ------------------------------------------
   Custom hook for one order line (hook-safe)
   - Reads only what it needs via useWatch
   - Computes unitPrice, total, maxQty
-------------------------------------------*/
export function useOrderLine(
 form: UseFormReturn<z.infer<typeof OrderSchema>>,
 products: ProductsType,
 index: number
) {
 const productId = useWatch({
  control: form.control,
  name: `products.${index}.productId`,
 });
 const quantity = Number(
  useWatch({ control: form.control, name: `products.${index}.quantity` }) ?? 1
 );

 // Watch all selected variant IDs for this row (0..N)
 const variantsForRow = useWatch({
  control: form.control,
  name: `products.${index}.variants`,
 }) as Array<{ option_value?: string }> | undefined;

 const product = useMemo(
  () => products.find((p) => p.id === productId),
  [products, productId]
 );

 const unitPrice = useMemo(() => {
  if (!product) return 0;
  const base = Number(product.selling_price ?? 0);

  // sum selling_price_delta of each selected variant option (across groups)
  const delta =
   product.variants?.reduce((acc, group, groupIndex) => {
    const selectedId = variantsForRow?.[groupIndex]?.option_value ?? "";
    const opt = group.options.find((o) => o.id === selectedId);
    return acc + Number(opt?.selling_price_delta ?? 0);
   }, 0) ?? 0;

  return base + delta;
 }, [product, variantsForRow]);

 const total = useMemo(
  () => unitPrice * (Number.isFinite(quantity) ? quantity : 0),
  [unitPrice, quantity]
 );

 const maxQty = useMemo(() => {
  if (!product) return 0;
  if (!product.variants?.length) return Number(product.in_stock ?? 0);

  // single-group selection stock; if you later support multiple groups,
  // replace logic accordingly (e.g., min across selected combo).
  const firstGroup = product.variants[0];
  const selectedId = variantsForRow?.[0]?.option_value ?? "";
  const opt = firstGroup.options.find((o) => o.id === selectedId);
  return Number(opt?.in_stock ?? 0);
 }, [product, variantsForRow]);

 return { product, unitPrice, total, maxQty };
}
