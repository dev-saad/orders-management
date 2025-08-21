import CustomCombobox from "@/components/global/CustomCombobox";
import InputWithLabel from "@/components/global/InputWithLabel";
import { Button } from "@/components/ui/button";
import {
 Card,
 CardAction,
 CardContent,
 CardFooter,
} from "@/components/ui/card";
import { FormField } from "@/components/ui/form";
// Import the unified OrderSchema rather than only the new order schema.
import { OrderSchema } from "@/lib/schemas/orderSchemas";
import { ProductsType } from "@/lib/types/productTypes";
import { cn, formatPrice } from "@/lib/utils";
import { randomUUID } from "crypto";
import { Trash2 } from "lucide-react";
import { UseFormReturn } from "react-hook-form";
import { z } from "zod";
import { useOrderLine } from "./hooks";

export default function OrderItem({
 form,
 products,
 index,
 fieldId,
 onRemove,
 disableRemove,
 productList,
}: {
 form: UseFormReturn<z.infer<typeof OrderSchema>>;
 products: ProductsType;
 index: number;
 fieldId: string;
 onRemove: () => void;
 disableRemove: boolean;
 productList: {
  label: string;
  value: string;
  disabled?: boolean;
  disabledText?: string;
 }[];
}) {
 const { product, unitPrice, total, maxQty } = useOrderLine(
  form,
  products,
  index
 );
 const productVariants = product?.variants ?? [];
 const gridCols = Math.min(productVariants.length, 2);

 return (
  <Card key={fieldId} className="@md:col-span-2">
   <CardContent
    className={cn(
     `grid grid-cols-1 @md:grid-cols-2 @lg:grid-cols-${2 + gridCols} gap-5`
    )}>
    <FormField
     control={form.control}
     name={`products.${index}.productId`}
     render={({ field }) => (
      <div>
       <CustomCombobox
        items={productList}
        placeholder="Select a product"
        searchPlaceholder="Search products"
        label="Product"
        formType="form"
        field={field}
        onSelect={(value) => {
         form.trigger("products");
         const selected = products.find((p) => p.id === value);
         // If the new product has no variants, clear previous variant selections for this row
         if (!selected?.variants?.length) {
          form.setValue(`products.${index}.variants`, undefined);
         }
        }}
        required
        modal
       />
       {form.formState.errors.products?.message && (
        <div className="text-red-500 text-sm mt-2">
         {form.formState.errors.products.message}
        </div>
       )}
      </div>
     )}
    />

    {/* Quantity with clamp to max */}
    <div className="relative">
     <FormField
      control={form.control}
      name={`products.${index}.quantity`}
      render={({ field }) => (
       <InputWithLabel
        label="Quantity"
        id={`quantity-${index}`}
        type="number"
        placeholder="Enter quantity"
        min={1}
        max={maxQty}
        formType="form"
        field={{
         ...field,
         onChange: (e) => {
          const raw = e.target.value;
          if (raw === "") {
           field.onChange("");
           return;
          }
          const n = Number(raw);
          const clamped = !Number.isFinite(n)
           ? 1
           : Math.max(1, Math.min(n, maxQty));
          field.onChange(clamped);
         },
        }}
        required
       />
      )}
     />
     <span className="text-xs text-primary/60 absolute right-0 top-0">
      in Stock: {maxQty}
     </span>
    </div>

    {/* Variant group selects */}
    {productVariants.map((variant, variantIndex) => (
     <FormField
      key={variant.name}
      control={form.control}
      name={`products.${index}.variants.${variantIndex}.option_value`}
      render={({ field: variantField }) => (
       <InputWithLabel
        id={`variant${variant.name}`}
        label={variant.name}
        type="select"
        field={variantField}
        options={variant.options.map((opt) => ({
         label: opt.option_name,
         value: opt.id ?? randomUUID(),
         disabled: (Number(opt.in_stock) ?? 0) <= 0,
         disabledText: "(Out of stock)",
        }))}
        onSelectChange={(val) => {
         // keep name + option_name alongside option_value (useful for your payload)
         form.setValue(
          `products.${index}.variants.${variantIndex}.name`,
          variant.name
         );
         form.setValue(
          `products.${index}.variants.${variantIndex}.option_name`,
          variant.options.find((o) => o.id === val)?.option_name || ""
         );
        }}
        required
       />
      )}
     />
    ))}
   </CardContent>

   <CardFooter className="flex items-center justify-between">
    <CardAction>
     <Button
      className="text-destructive hover:bg-destructive/10 hover:text-destructive border-destructive/10"
      variant="destructiveOutline"
      type="button"
      onClick={onRemove}
      disabled={disableRemove}>
      <Trash2 />
      Remove
     </Button>
    </CardAction>

    <div className="flex flex-col">
     <div className="flex items-center gap-2">
      <span className="text-xs text-muted-foreground">Unit:</span>
      <span className="text-sm font-medium">{formatPrice(unitPrice)}</span>
     </div>
     <div className="flex items-center gap-2">
      <span className="text-xs text-muted-foreground">Total:</span>
      <span className="text-sm font-medium">{formatPrice(total)}</span>
     </div>
    </div>
   </CardFooter>
  </Card>
 );
}
