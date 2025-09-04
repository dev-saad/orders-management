"use client";

import CustomForm from "@/components/global/CustomForm";
import InputWithLabel from "@/components/global/InputWithLabel";
import { Form, FormField } from "@/components/ui/form";
import { Separator } from "@/components/ui/separator";
import { useRemoveParam } from "@/hooks/useRemoveParam";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { cn } from "@/lib/utils";
import { Banknote, Boxes, Trash2, XIcon } from "lucide-react";

import { ProductSchema } from "@/lib/schemas/productSchemas";
import { upsertProduct } from "@/lib/supabase/actions/server/products";
import type { ProductRow } from "@/lib/types/productTypes";

// If your Button is actually at "../../ui/button", use this:
import { Button as UIButton } from "../../ui/button";
const ButtonActual = UIButton; // alias so we can paste the rest unchanged

import {
 Card,
 CardAction,
 CardContent,
 CardFooter,
 CardHeader,
 CardTitle,
} from "../../ui/card";

type Props = {
 id?: string; // edit mode if present
 product?: ProductRow; // pre-fetched product for edit
 type?: "sheet" | "default";
 className?: string;
};

type FormValues = z.infer<typeof ProductSchema>;

const ProductForm = ({ id, product, type = "default", className }: Props) => {
 const router = useRouter();
 const removeParam = useRemoveParam();

 const form = useForm<FormValues>({
  resolver: zodResolver(ProductSchema),
  defaultValues: {
   // when editing, we use provided product values; otherwise, keep your original defaults
   id: product?.id ?? undefined,
   name: product?.name ?? "",
   alternative_name: product?.alternative_name ?? "",
   buying_price: product?.buying_price ?? 0,
   selling_price: product?.selling_price ?? 0,
   packaging_cost: product?.packaging_cost ?? 0,
   extra_cost: product?.extra_cost ?? 0,
   in_stock: product?.in_stock ?? 0,
   variants: product?.variants ?? [],
  },
 });

 // ----- keep your auto-propagation behavior for option prices -----
 const prevBuyingPrice = useRef(form.getValues().buying_price);
 const prevSellingPrice = useRef(form.getValues().selling_price);

 useEffect(() => {
  const productBuyingPrice = form.getValues().buying_price;
  const productSellingPrice = form.getValues().selling_price;
  const variants = form.getValues().variants ?? [];

  variants.forEach((variant, variantIndex) => {
   const updatedOptions = (variant?.options ?? []).map((option) => ({
    ...option,
    buying_price:
     option.buying_price === 0 ||
     option.buying_price === prevBuyingPrice.current
      ? productBuyingPrice
      : option.buying_price,
    selling_price:
     option.selling_price === 0 ||
     option.selling_price === prevSellingPrice.current
      ? productSellingPrice
      : option.selling_price,
   }));
   form.setValue(`variants.${variantIndex}.options`, updatedOptions);
  });

  prevBuyingPrice.current = productBuyingPrice;
  prevSellingPrice.current = productSellingPrice;
  // eslint-disable-next-line react-hooks/exhaustive-deps
 }, [form.watch("buying_price"), form.watch("selling_price")]);

 // ----- variants / options arrays (unchanged behavior) -----
 const {
  fields: variantFields,
  append: appendVariant,
  remove: removeVariant,
  update: updateVariant,
 } = useFieldArray({
  control: form.control,
  name: "variants",
 });

 const onSubmit = async (values: FormValues) => {
  const hasVariants = variantFields.length > 0;

  toast.loading(id ? "Updating Product" : `Adding product "${values.name}"`, {
   id: "product",
  });

  try {
   console.log(values);
   await upsertProduct({
    id: values.id,
    product: {
     ...values,
     in_stock: hasVariants ? 0 : values.in_stock,
    },
   });

   toast.success(
    id ? "Updated product successfully" : "Product added successfully",
    {
     id: "product",
    }
   );

   if (!id) {
    form.reset();
   }
   if (id) {
    removeParam(["productSheet", "id", "edit"]);
   }

   router.refresh();
  } catch (error) {
   toast.error(error instanceof Error ? error.message : "Failed", {
    id: "product",
   });
  }
 };

 // Use your original Button component + classNames and markup below.
 // (Only change: we're inside one unified form now.)
 return (
  <Form {...form}>
   <CustomForm
    submitBtnName={id ? "Update product" : "Add product"}
    onSubmit={form.handleSubmit(onSubmit)}
    closeBtnAction={() => {
     form.reset();
     removeParam(["productSheet", "id", "edit"]);
    }}
    loading={form.formState.isSubmitting}
    type={type}
    className={className}>
    <FormField
     control={form.control}
     name="name"
     render={({ field }) => (
      <InputWithLabel
       id="productName"
       label="Product name (Wordpress)"
       placeholder="What is your product name?"
       field={field}
       mainClass=""
       required
      />
     )}
    />
    <FormField
     control={form.control}
     name="alternative_name"
     render={({ field }) => (
      <InputWithLabel
       id="alternativeProductName"
       label="Alternative Product name"
       placeholder="What is your product alternative name?"
       field={field}
       mainClass=""
      />
     )}
    />
    <FormField
     control={form.control}
     name="buying_price"
     render={({ field }) => (
      <InputWithLabel
       id="buyingPrice"
       label="Buying price"
       placeholder="Purchasing cost"
       field={field}
       Icon={Banknote}
       type="number"
       required
      />
     )}
    />
    <FormField
     control={form.control}
     name="selling_price"
     render={({ field }) => (
      <InputWithLabel
       id="sellingPrice"
       label="Selling price"
       placeholder="Selling price"
       field={field}
       Icon={Banknote}
       type="number"
       required
      />
     )}
    />
    <FormField
     control={form.control}
     name="packaging_cost"
     render={({ field }) => (
      <InputWithLabel
       id="packagingCost"
       label="Packaging cost"
       placeholder="Product packaging cost"
       field={field}
       Icon={Banknote}
       type="number"
       required
      />
     )}
    />
    <FormField
     control={form.control}
     name="extra_cost"
     render={({ field }) => (
      <InputWithLabel
       id="extraCost"
       label="Extra cost"
       placeholder="Any other extra cost you might have"
       field={field}
       Icon={Banknote}
       type="number"
      />
     )}
    />

    {/* Only show in_stock when no variants, same as your current behavior */}
    {variantFields.length <= 0 && (
     <>
      <FormField
       control={form.control}
       name="in_stock"
       render={({ field }) => (
        <InputWithLabel
         id="inStock"
         label="In stock"
         placeholder="How much do you have on stock?"
         field={field}
         Icon={Boxes}
         type="number"
        />
       )}
      />
      <div></div>
     </>
    )}

    {/* Variants list (unchanged UI) */}
    {variantFields.map((variant, variantIndex) => (
     <Card key={variant.id} className="@lg:col-span-2 @4xl:col-span-1">
      <CardHeader>
       <CardTitle>Variant {variantIndex + 1}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
       <FormField
        control={form.control}
        name={`variants.${variantIndex}.name`}
        render={({ field }) => (
         <div>
          <InputWithLabel
           id="variantName"
           label="Variant name"
           placeholder="Name (Size, Color, etc)"
           field={field}
           onChange={() => {
            form.trigger("variants");
           }}
           aria-invalid={!!form.formState.errors.variants?.message}
          />
          {form.formState.errors.variants?.message && (
           <div className="text-red-500 text-sm mt-2">
            {form.formState.errors.variants.message}
           </div>
          )}
         </div>
        )}
       />

       <span className="flex items-center text-sm leading-none font-medium select-none group-data-[disabled=true]:pointer-events-none group-data-[disabled=true]:opacity-50 peer-disabled:cursor-not-allowed peer-disabled:opacity-50 data-[error=true]:text-destructive w-fit gap-1">
        Options
       </span>

       {(variant.options ?? []).map((option, optionIndex) => (
        <div
         key={option.id ?? `${variantIndex}-${optionIndex}`} // stable key
         className="flex items-baseline gap-2">
         <div className="flex items-baseline gap-2 flex-1">
          <span className="aspect-square min-w-6 p-1 bg-accent text-primary rounded-full flex justify-center items-center text-xs font-semibold">
           {optionIndex + 1}
          </span>

          <div className="grid grid-cols-1 @lg:grid-cols-3 gap-2 w-full">
           <FormField
            control={form.control}
            name={`variants.${variantIndex}.options.${optionIndex}.option_name`}
            render={({ field }) => (
             <InputWithLabel
              id={`variantOption-${variantIndex}-${optionIndex}.name`}
              placeholder={`Option ${optionIndex + 1}`}
              field={field}
              onChange={() => form.trigger("variants")}
              mainClass="@lg:col-span-3"
             />
            )}
           />
           <FormField
            control={form.control}
            name={`variants.${variantIndex}.options.${optionIndex}.buying_price`}
            render={({ field }) => (
             <InputWithLabel
              id={`variantOption-${variantIndex}-${optionIndex}.buying_price`}
              placeholder="Buying price"
              field={field}
              Icon={Banknote}
              type="number"
             />
            )}
           />
           <FormField
            control={form.control}
            name={`variants.${variantIndex}.options.${optionIndex}.selling_price`}
            render={({ field }) => (
             <InputWithLabel
              id={`variantOption-${variantIndex}-${optionIndex}.selling_price`}
              placeholder="Selling price"
              field={field}
              Icon={Banknote}
              type="number"
             />
            )}
           />
           <FormField
            control={form.control}
            name={`variants.${variantIndex}.options.${optionIndex}.in_stock`}
            render={({ field }) => (
             <InputWithLabel
              id={`variantOption-${variantIndex}-${optionIndex}.in_stock`}
              placeholder="In stock"
              field={field}
              Icon={Boxes}
              type="number"
             />
            )}
           />
          </div>
         </div>

         <ButtonActual
          size="icon"
          variant="secondary"
          type="button"
          className={cn((variant.options?.length ?? 0) - 1 <= 0 && "hidden")}
          onClick={() => {
           const variantName = form.getValues()?.variants?.[variantIndex].name;
           const variantOptions =
            form.getValues()?.variants?.[variantIndex].options;

           const nextOptions =
            (variantOptions?.length ?? 0) > 1
             ? (variantOptions ?? []).filter((_, idx) => idx !== optionIndex)
             : variantOptions ?? [
                {
                 id: "",
                 option_name: "",
                 buying_price: 0,
                 selling_price: 0,
                 in_stock: 0,
                },
               ];

           updateVariant(variantIndex, {
            name: variantName || "",
            options: nextOptions,
           });
          }}>
          <XIcon />
         </ButtonActual>
        </div>
       ))}
       <Separator />

       <ButtonActual
        variant="shine"
        type="button"
        onClick={() => {
         const productBuyingPrice = form.getValues().buying_price || 0;
         const productSellingPrice = form.getValues().selling_price || 0;
         const variantName = form.getValues()?.variants?.[variantIndex].name;
         const variantOptions =
          form.getValues()?.variants?.[variantIndex].options;

         updateVariant(variantIndex, {
          name: variantName || "",
          options: [
           ...(variantOptions || []),
           {
            id: crypto.randomUUID(),
            option_name: "",
            buying_price: productBuyingPrice,
            selling_price: productSellingPrice,
            in_stock: 0,
           },
          ],
         });
        }}>
        Add option
       </ButtonActual>
      </CardContent>

      <CardFooter className="mt-auto">
       <CardAction>
        <ButtonActual
         variant="destructiveOutline"
         type="button"
         onClick={() => removeVariant(variantIndex)}>
         <Trash2 />
         Delete variant
        </ButtonActual>
       </CardAction>
      </CardFooter>
     </Card>
    ))}

    {/* Add first variant */}
    {variantFields.length <= 0 && (
     <ButtonActual
      className="mr-auto mt-auto"
      type="button"
      onClick={() => {
       const productBuyingPrice = form.getValues().buying_price || 0;
       const productSellingPrice = form.getValues().selling_price || 0;

       appendVariant({
        name: "",
        options: [
         {
          id: crypto.randomUUID(),
          option_name: "",
          buying_price: productBuyingPrice,
          selling_price: productSellingPrice,
          in_stock: 0,
         },
        ],
       });
      }}>
      {(form.getValues()?.variants?.length ?? 0) > 0
       ? "Add another variant"
       : "Add a variant"}
     </ButtonActual>
    )}
   </CustomForm>
  </Form>
 );
};

export default ProductForm;
