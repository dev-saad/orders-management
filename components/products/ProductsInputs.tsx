"use client";

import { addProduct } from "@/lib/supabase/actions/products";
import { capitalize, cn } from "@/lib/utils";
import { zodResolver } from "@hookform/resolvers/zod";
import { Banknote, Trash2, XIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import CustomForm from "../global/CustomForm";
import InputWithLabel from "../global/InputWithLabel";
import { Button } from "../ui/button";
import { Card, CardAction, CardContent, CardFooter } from "../ui/card";
import { Form, FormField } from "../ui/form";

const ProductsInputs = ({
 type = "default",
 className,
}: {
 type?: "sheet" | "default";
 className?: string;
}) => {
 const router = useRouter();
 const [loading, setLoading] = useState(false);

 const VariantSchema = z.object({
  name: z
   .string()
   .min(1, "Variant name is required")
   .transform((name) => capitalize(name)),
  options: z.array(
   z
    .string()
    .min(1, "Variant option is required")
    .transform((option) => capitalize(option))
  ),
 });

 const FormSchema = z.object({
  name: z.string().min(1, "Your product name is required"),
  buyingPrice: z.string().min(1, "Buying price is required"),
  sellingPrice: z.string().min(1, "Selling price is required"),
  packagingCost: z.string().min(1, "Packaging cost is required"),
  extraCost: z.string().optional(),
  variants: z
   .array(VariantSchema)
   .optional()
   .refine((variants) => {
    if (!variants) return true;
    const names = variants.map((v) => v.name.toLowerCase().trim());
    return new Set(names).size === names.length;
   }, "Variant names must be unique."),
 });

 const form = useForm<z.infer<typeof FormSchema>>({
  resolver: zodResolver(FormSchema),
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
 const addNewProduct = async (product: z.infer<typeof FormSchema>) => {
  if (loading) return;
  toast.loading(`Adding product "${product.name}"`, {
   id: "adding-product",
  });
  setLoading(true);
  try {
   await addProduct({ id: "", ...product });
   router.refresh();
   toast.success(`Product "${product.name}" added successfully`);
  } catch (error) {
   toast.error(error instanceof Error && error.message);
  } finally {
   toast.dismiss("adding-product");
   setLoading(false);
  }
 };
 return (
  <div className={cn("flex flex-col items-center @container", className)}>
   <Form {...form}>
    <CustomForm
     onSubmit={form.handleSubmit(addNewProduct)}
     className="flex flex-col gap-5 w-full h-full"
     closeBtnAction={() => form.reset()}
     loading={loading}
     type={type}>
     <div className="flex flex-col gap-5 sheet-body">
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
  </div>
 );
};

export default ProductsInputs;
