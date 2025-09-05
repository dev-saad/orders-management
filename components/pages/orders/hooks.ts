import { Status } from "@/lib/enums/orderEnums";
import { OrderSchema } from "@/lib/schemas/orderSchemas";
import { OrderFormInput } from "@/lib/types/orderTypes";
import {
 ProductOptionType,
 ProductRow,
 ProductsType,
} from "@/lib/types/productTypes";
import { isEqual } from "lodash";
import { Dispatch, SetStateAction, useEffect, useMemo, useRef } from "react";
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
 productsList: ProductsType & ProductOptionType[], // live UI list
 products: ProductsType, // raw catalog for stock math
 index: number,
 opts?: {
  setProductList?: Dispatch<SetStateAction<ProductsType & ProductOptionType[]>>;
  restoreLines?: OrderFormInput["products"]; // edit snapshot
 }
) {
 // ---- watch this row ----
 const productId = useWatch({
  control: form.control,
  name: `products.${index}.productId`,
 });
 const quantity = Number(
  useWatch({ control: form.control, name: `products.${index}.quantity` })
 );
 const variantsForRow = useWatch({
  control: form.control,
  name: `products.${index}.variants`,
 }) as Array<{ option_value?: string }> | undefined;

 // ✅ watch order status
 const orderStatus = useWatch({ control: form.control, name: "orderStatus" });
 const isReturnedOrCanceled =
  orderStatus === Status.Returned || orderStatus === Status.Canceled;

 // ---- watch all rows ----
 const rawLines = useWatch({ control: form.control, name: "products" });
 const allLines = useMemo(() => rawLines ?? [], [rawLines]);

 // quick lookup
 const byId = useMemo(() => {
  const m = new Map<string, ProductsType[number]>();
  for (const p of products) m.set(p.id, p);
  return m;
 }, [products]);

 // UI + RAW product
 const product = useMemo(
  () => productsList.find((p) => p.id === productId),
  [productsList, productId]
 );
 const productRaw = useMemo(
  () => (productId ? byId.get(productId) : undefined),
  [byId, productId]
 );

 // price
 const unitPrice = useMemo(() => {
  if (!product) return 0;
  const base = Number(product.selling_price ?? 0);
  const delta =
   product.variants?.reduce((acc, group, i) => {
    const sel = variantsForRow?.[i]?.option_value ?? "";
    const opt = group.options.find((o) => o.id === sel);
    return acc + Number(opt?.selling_price_delta ?? 0);
   }, 0) ?? 0;
  return base + delta;
 }, [product, variantsForRow]);

 const total = useMemo(
  () => unitPrice * (Number.isFinite(quantity) ? quantity : 0),
  [unitPrice, quantity]
 );

 // stock (from RAW)
 const selectedOptionId =
  variantsForRow?.[0]?.option_value && variantsForRow[0].option_value !== ""
   ? variantsForRow[0].option_value
   : undefined;

 const baseStock = useMemo(() => {
  if (!productRaw) return 0;
  if (!productRaw.variants?.length) return Number(productRaw.in_stock ?? 0);
  const opt = productRaw.variants[0].options.find(
   (o) => o.id === selectedOptionId
  );
  return Number(opt?.in_stock ?? 0);
 }, [productRaw, selectedOptionId]);

 // allocations (same product/option)
 const { otherAllocated, allAllocated } = useMemo(() => {
  let other = 0,
   all = 0;
  for (let i = 0; i < allLines.length; i++) {
   const line = allLines[i];
   if (!line?.productId || line.productId !== productId) continue;

   if (productRaw?.variants?.length) {
    const lineOpt = line.variants?.[0]?.option_value ?? undefined;
    if (!selectedOptionId || !lineOpt || lineOpt !== selectedOptionId) continue;
   }

   const q = Number(line.quantity ?? 0);
   all += q;
   if (i !== index) other += q;
  }
  return { otherAllocated: other, allAllocated: all };
 }, [
  allLines,
  index,
  productId,
  productRaw?.variants?.length,
  selectedOptionId,
 ]);

 // --- restored amount for THIS key (edit only) ---
 const restoredForKey = useMemo(() => {
  const lines = opts?.restoreLines ?? [];
  let sum = 0;
  for (const l of lines) {
   if (l?.productId !== productId) continue;
   if (productRaw?.variants?.length) {
    const optId = l?.variants?.[0]?.option_value ?? undefined;
    if (!selectedOptionId || optId !== selectedOptionId) continue;
    sum += Number(l?.quantity ?? 0);
   } else {
    sum += Number(l?.quantity ?? 0);
   }
  }
  return sum;
 }, [
  opts?.restoreLines,
  productId,
  productRaw?.variants?.length,
  selectedOptionId,
 ]);

 // effective base (DB + restored for this key)
 const effectiveBase = useMemo(
  () => baseStock + restoredForKey,
  [baseStock, restoredForKey]
 );

 console.log(baseStock, restoredForKey);

 // caps/labels
 const maxQty = useMemo(
  () => Math.max(0, effectiveBase - otherAllocated),
  [effectiveBase, otherAllocated]
 );

 // ✅ if Returned/Canceled, freeze remaining = maxQty (won’t change on this line’s qty)
 const remaining = useMemo(
  () =>
   isReturnedOrCanceled ? maxQty : Math.max(0, effectiveBase - allAllocated),
  [isReturnedOrCanceled, maxQty, effectiveBase, allAllocated]
 );

 // ---- Effect: rebuild productList (index 0 only) with refund then subtract ----
 const prevSigRef = useRef<Array<{ p: string; q: number; o: string }>>([]);
 useEffect(() => {
  const setList = opts?.setProductList;
  if (index !== 0 || !setList) return;

  // In edit mode, wait until restoreLines arrives once
  const isEdit = Array.isArray(opts?.restoreLines);
  const restoreLines = (opts?.restoreLines ?? []) as Array<{
   productId?: string;
   quantity?: number;
   variants?: Array<{ option_value?: string }> | null;
  }>;
  if (isEdit && restoreLines.length === 0) return;

  const restore = restoreLines.map((l) => ({
   p: l.productId ?? "",
   q: Number(l.quantity ?? 0),
   o: l.variants?.[0]?.option_value ?? "",
  }));
  const current = allLines.map((l) => ({
   p: l.productId ?? "",
   q: Number(l.quantity ?? 0),
   o: l.variants?.[0]?.option_value ?? "",
  }));

  // change detection
  const sig = [...restore, ...current];
  if (isEqual(sig, prevSigRef.current)) return;
  prevSigRef.current = sig;

  // 1) seed
  const productAvail = new Map<string, number>();
  const variantAvail = new Map<string, number>();
  for (const p of products) {
   productAvail.set(p.id, Number(p.in_stock ?? 0));
   if (p.variants?.length) {
    for (const opt of p.variants[0].options) {
     if (opt.id) variantAvail.set(opt.id, Number(opt.in_stock ?? 0));
    }
   }
  }

  // 2) refund originals (edit)
  for (const r of restore) {
   const prod = byId.get(r.p);
   const qty = Number(r.q) || 0;
   if (!prod || qty <= 0) continue;

   if (!prod.variants?.length) {
    productAvail.set(r.p, (productAvail.get(r.p) ?? 0) + qty);
   } else if (r.o) {
    variantAvail.set(r.o, (variantAvail.get(r.o) ?? 0) + qty);
   }
  }

  // 3) subtract current
  for (const c of current) {
   const prod = byId.get(c.p);
   const qty = Number(c.q) || 0;
   if (!prod || qty <= 0) continue;

   if (!prod.variants?.length) {
    productAvail.set(c.p, Math.max(0, (productAvail.get(c.p) ?? 0) - qty));
   } else if (c.o) {
    variantAvail.set(c.o, Math.max(0, (variantAvail.get(c.o) ?? 0) - qty));
   }
  }

  // 4) rebuild list (label/value + updated in_stock + per-option in_stock)
  const updated = products.map((p) => ({
   ...p,
   label: `${p.name}${!!p.alternative_name ? " / " + p.alternative_name : ""}`,
   value: String(p.id),
   disabled: !p.variants?.length
    ? (productAvail.get(p.id) ?? 0) <= 0
    : !p.variants[0].options.some(
       (o) => (variantAvail.get(o.id ?? "") ?? Number(o.in_stock ?? 0)) > 0
      ),
   disabledText: "(Out of stock)",
   in_stock: String(productAvail.get(p.id) ?? Number(p.in_stock ?? 0)),
   variants: p.variants?.map((group, gIdx) =>
    gIdx === 0
     ? {
        ...group,
        options: group.options.map((opt) => ({
         ...opt,
         in_stock: String(
          variantAvail.get(opt.id ?? "") ?? Number(opt.in_stock ?? 0)
         ),
        })),
       }
     : group
   ),
  })) as unknown as ProductsType & ProductOptionType[];

  setList(updated);
 }, [
  index,
  opts?.setProductList,
  opts?.restoreLines, // rerun when restore arrives/changes
  products,
  allLines,
  byId,
 ]);

 // ---- Effect: quantity > max (only when selection is complete) ----
 useEffect(() => {
  const hasProduct = Boolean(productId);
  const needsOption = Boolean(productRaw?.variants?.length);
  const hasOption = Boolean(selectedOptionId);

  if (!hasProduct || (needsOption && !hasOption)) {
   form.clearErrors(`products.${index}.quantity` as const);
   return;
  }

  const qty = Number(form.getValues(`products.${index}.quantity`)) || 0;
  if (qty > maxQty) {
   form.setError(`products.${index}.quantity` as const, {
    type: "validate",
    message: `Only ${maxQty} in stock`,
   });
  } else {
   form.clearErrors(`products.${index}.quantity` as const);
  }
 }, [
  form,
  index,
  maxQty,
  productId,
  productRaw?.variants?.length,
  selectedOptionId,
 ]);

 // ✅ Add this near the bottom of useOrderLine (keep your other code as-is)

 // ---- Effect: compute grand total and store in form.totalAmount (row 0 only) ----
 useEffect(() => {
  if (index !== 0) return;

  let sum = 0;

  for (const line of allLines) {
   if (!line?.productId) continue;

   // look up raw product for pricing
   const p = products.find((x) => x.id === line.productId);
   if (!p) continue;

   const base = Number(p.selling_price ?? 0);
   const delta =
    p.variants?.reduce((acc, group, gIdx) => {
     const sel = line.variants?.[gIdx]?.option_value ?? "";
     const opt = group.options.find((o) => o.id === sel);
     return acc + Number(opt?.selling_price_delta ?? 0);
    }, 0) ?? 0;

   const unit = base + delta;
   const qty = Number(line.quantity ?? 0);
   if (!Number.isFinite(qty) || qty <= 0) continue;

   sum += unit * qty;
  }

  // write once to the form
  form.setValue("subtotal", sum, {
   shouldDirty: true,
   shouldValidate: false,
  });
 }, [index, allLines, products, form]);

 return { product, unitPrice, total, maxQty, remaining, productId };
}

export function useOrderCaps(form: UseFormReturn<z.infer<typeof OrderSchema>>) {
 const subtotal = useWatch({ control: form.control, name: "subtotal" }) ?? 0;
 const deliveryCharge =
  useWatch({ control: form.control, name: "deliveryCharge" }) ?? 0;
 const discount = useWatch({ control: form.control, name: "discount" }) ?? 0;

 const maxDiscount = Math.max(0, Number(subtotal));
 const maxPaid = Math.max(
  0,
  Number(subtotal) +
   Number(deliveryCharge) -
   Math.min(Number(discount), maxDiscount)
 );

 return { maxDiscount, maxPaid };
}
