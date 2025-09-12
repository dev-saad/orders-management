import CustomCombobox from "@/components/global/CustomCombobox";
import InputWithLabel from "@/components/global/InputWithLabel";
import NumberFlowPrice from "@/components/global/NumberFlowPrice";
import { Button } from "@/components/ui/button";
import {
 Card,
 CardAction,
 CardContent,
 CardFooter,
} from "@/components/ui/card";
import { FormField } from "@/components/ui/form";
import { OrderSchema } from "@/lib/schemas/orderSchemas";
import { OrderFormInput } from "@/lib/types/orderTypes";
import { ProductOptionType, ProductsType } from "@/lib/types/productTypes";
import { cn } from "@/lib/utils";
import NumberFlow from "@number-flow/react";
import { randomUUID } from "crypto";
import { Trash2 } from "lucide-react";
import { Dispatch, SetStateAction } from "react";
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
 setProductList,
 restoreLines,
}: {
 form: UseFormReturn<z.infer<typeof OrderSchema>>;
 products: ProductsType;
 index: number;
 fieldId: string;
 onRemove: () => void;
 disableRemove: boolean;
 productList: ProductsType & ProductOptionType[]; // keeping your existing type
 setProductList: Dispatch<SetStateAction<ProductsType & ProductOptionType[]>>;
 restoreLines?: OrderFormInput["products"];
}) {
 const { product, unitPrice, total, maxQty, remaining } = useOrderLine(
  form,
  productList,
  products,
  index,
  { setProductList, restoreLines }
 );

 const productVariants = product?.variants ?? [];
 const gridCols = Math.min(productVariants.length, 2);

 // 👀 Watch all lines (so we can compute allocations across the whole form)
 // 👀 watch all lines so we can subtract allocations
 return (
  <Card key={fieldId} className="@md:col-span-2">
   <CardContent
    className={cn(
     `grid grid-cols-1 @md:grid-cols-2 @lg:grid-cols-${2 + gridCols} gap-5`
    )}>
    {/* Product */}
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
        onSelect={({ value }) => {
         form.trigger("products");
         const selected = products.find((p) => p.id === value);
         // clear previous variants if new product has none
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

    {/* Quantity (set max to cap per line) */}
    <div className="relative">
     <FormField
      control={form.control}
      name={`products.${index}.quantity`}
      rules={{
       validate: (v) => Number(v) <= maxQty || `Only ${maxQty} in stock`,
      }}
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
         onChange: (value) => {
          const clamped = !Number.isFinite(value)
           ? 0
           : Math.max(1, Math.min(value, maxQty));
          field.onChange(clamped);
         },
        }}
        required
        numberButtons
       />
      )}
     />
     <span className="text-xs text-primary/60 absolute right-0 top-0">
      In stock: <NumberFlow value={remaining} />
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
      <span className="text-sm font-medium">
       <NumberFlowPrice value={unitPrice} />
      </span>
     </div>
     <div className="flex items-center gap-2">
      <span className="text-xs text-muted-foreground">Total:</span>
      <span className="text-sm font-medium">
       <NumberFlowPrice value={total} />
      </span>
     </div>
    </div>
   </CardFooter>
  </Card>
 );
}
