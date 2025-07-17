"use client";

import { NewProductSchema } from "@/lib/schemas/productSchemas";
import { getProductById, updateProduct } from "@/lib/supabase/actions/products";
import { cn } from "@/lib/utils";
import { useGlobalStore } from "@/store/globalStore";
import { zodResolver } from "@hookform/resolvers/zod";
import { Banknote, Trash2, XIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import CustomForm from "../global/CustomForm";
import InputWithLabel from "../global/InputWithLabel";
import { Button } from "../ui/button";
import { Card, CardAction, CardContent, CardFooter } from "../ui/card";
import { Form, FormField } from "../ui/form";

const EditProductFrom = ({
 type = "default",
}: {
 type?: "sheet" | "default";
}) => {
 const router = useRouter();
 const editProductId = useGlobalStore((state) => state.editProductId);
 const setIsEditProductSheetOpen = useGlobalStore(
  (state) => state.setIsEditProductSheetOpen
 );

 const form = useForm<z.infer<typeof NewProductSchema>>({
  resolver: zodResolver(NewProductSchema),
  defaultValues: {
   name: "",
   buyingPrice: "",
   sellingPrice: "",
   packagingCost: "",
   extraCost: "",
   variants: [],
  },
 });

 const {
  fields: variantFields,
  append: appendVariant,
  remove: removeVariant,
  update: updateVariant,
 } = useFieldArray({
  control: form.control,
  name: "variants",
 });

 useEffect(() => {
  const fetchProduct = setTimeout(() => {
   if (!editProductId) return;
   (async () => {
    try {
     const product = await getProductById(editProductId);
     form.setValue("name", product.name);
     form.setValue("buyingPrice", product.buying_price.toString());
     form.setValue("sellingPrice", product.selling_price.toString());
     form.setValue("packagingCost", product.packaging_cost.toString());
     form.setValue("extraCost", product.extra_cost.toString());
     form.setValue("variants", product.variants || []);
    } catch (error) {
     toast.error(error instanceof Error && error.message);
     setIsEditProductSheetOpen(false);
     return;
    }
   })();
  }, 500);
  return () => clearTimeout(fetchProduct);
  // eslint-disable-next-line react-hooks/exhaustive-deps
 }, [editProductId]);

 const handleUpdateProduct = async (
  product: z.infer<typeof NewProductSchema>
 ) => {
  if (!editProductId) return;
  try {
   toast.loading("Updating Product", { id: "update-product" });
   await updateProduct(editProductId, product);
   toast.success("Product updated successfully", { id: "update-product" });
   setIsEditProductSheetOpen(false);
   router.refresh();
  } catch (error) {
   toast.error(error instanceof Error && error.message, {
    id: "update-product",
   });
  }
 };
 return (
  <Form {...form}>
   <CustomForm
    onSubmit={form.handleSubmit(handleUpdateProduct)}
    className="flex flex-col gap-5 w-full h-full"
    closeBtnAction={() => form.reset()}
    loading={form.formState.isSubmitting}
    type={type}>
    <div className="flex flex-col gap-5">
     <div className="grid grid-cols-2 @md:grid-cols-3 gap-5 w-full">
      <FormField
       control={form.control}
       name="name"
       render={({ field }) => (
        <InputWithLabel
         id="productName"
         label="Product name"
         placeholder="What is your product name?"
         field={field}
         mainClass="col-span-2"
         required
        />
       )}
      />
      <FormField
       control={form.control}
       name="buyingPrice"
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
       name="sellingPrice"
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
       name="packagingCost"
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
       name="extraCost"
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
     </div>
     <div className="grid grid-col-1 @md:grid-cols-2 @3xl:grid-cols-3 gap-5">
      {variantFields.map((variant, variantIndex) => (
       <Card key={variant.id}>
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
         {variant.options.map((option, optionIndex) => (
          <div key={option} className="flex gap-2">
           <FormField
            control={form.control}
            name={`variants.${variantIndex}.options.${optionIndex}`}
            render={({ field }) => (
             <InputWithLabel
              id={`variantOption-${variantIndex}-${optionIndex}`}
              label={optionIndex === 0 ? "Options" : ""}
              placeholder={`Option ${optionIndex + 1}`}
              field={field}
              onBlur={() => form.trigger("variants")}
             />
            )}
           />
           <Button
            size="icon"
            variant="secondary"
            type="button"
            className={cn(optionIndex === 0 && "mt-6")}
            onClick={() => {
             const variantName =
              form.getValues()?.variants?.[variantIndex].name;
             const variantOptions =
              form.getValues()?.variants?.[variantIndex].options;
             updateVariant(variantIndex, {
              name: variantName || "",
              options: ((variantOptions?.length ?? 0) > 1
               ? variantOptions?.filter((_, idx) => idx !== optionIndex)
               : variantOptions) || [""],
             });
            }}>
            <XIcon />
           </Button>
          </div>
         ))}
         <Button
          variant="outline"
          type="button"
          onClick={() => {
           const variantName = form.getValues()?.variants?.[variantIndex].name;
           const variantOptions =
            form.getValues()?.variants?.[variantIndex].options;
           updateVariant(variantIndex, {
            name: variantName || "",
            options: [...(variantOptions || ""), ""],
           });
          }}>
          Add option
         </Button>
        </CardContent>
        <CardFooter className="mt-auto">
         <CardAction>
          <Button
           variant="destructiveOutline"
           type="button"
           onClick={() => removeVariant(variantIndex)}>
           <Trash2 />
           Delete variant
          </Button>
         </CardAction>
        </CardFooter>
       </Card>
      ))}
      <Button
       className="mr-auto mt-auto"
       type="button"
       onClick={() => appendVariant({ name: "", options: [""] })}>
       {(form.getValues()?.variants?.length ?? 0) > 0
        ? "Add another variant"
        : "Add a variant"}
      </Button>
     </div>
    </div>
   </CustomForm>
  </Form>
 );
};

export default EditProductFrom;
