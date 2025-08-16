"use client";

import { Separator } from "@/components/ui/separator";
import { useRemoveParam } from "@/hooks/useRemoveParam";
import { NewProductSchema } from "@/lib/schemas/productSchemas";
import {
 getProductById,
 updateProduct,
} from "@/lib/supabase/actions/client/products";
import { ProductVariantGroup, VariantOption } from "@/lib/types/productTypes";
import { cn } from "@/lib/utils";
import { zodResolver } from "@hookform/resolvers/zod";
import { Banknote, Boxes, Trash2, XIcon } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import CustomForm from "../../global/CustomForm";
import InputWithLabel from "../../global/InputWithLabel";
import { Button } from "../../ui/button";
import {
 Card,
 CardAction,
 CardContent,
 CardFooter,
 CardHeader,
 CardTitle,
} from "../../ui/card";
import { Form, FormField } from "../../ui/form";

const EditProductForm = ({
 type = "default",
}: {
 type?: "sheet" | "default";
}) => {
 const router = useRouter();
 const searchParams = useSearchParams();
 const productId =
  searchParams.has("editProductSheet") && searchParams.get("id");
 const removeParam = useRemoveParam();

 const form = useForm<z.infer<typeof NewProductSchema>>({
  resolver: zodResolver(NewProductSchema),
  defaultValues: {
   name: "",
   buying_price: "",
   selling_price: "",
   packaging_cost: "",
   extra_cost: "",
   variants: [],
  },
 });

 const prevBuyingPrice = useRef(form.getValues().buying_price);
 const prevSellingPrice = useRef(form.getValues().selling_price);

 useEffect(() => {
  const productBuyingPrice = form.getValues().buying_price;
  const productSellingPrice = form.getValues().selling_price;
  const variants = form.getValues().variants ?? [];

  variants.forEach((variant, variantIndex) => {
   const updatedOptions = variant.options.map((option) => ({
    ...option,
    buying_price:
     option.buying_price === "" ||
     String(option.buying_price) === String(prevBuyingPrice.current)
      ? productBuyingPrice
      : option.buying_price,
    selling_price:
     option.selling_price === "" ||
     String(option.selling_price) === String(prevSellingPrice.current)
      ? productSellingPrice
      : option.selling_price,
   }));
   form.setValue(`variants.${variantIndex}.options`, updatedOptions);
  });

  prevBuyingPrice.current = productBuyingPrice;
  prevSellingPrice.current = productSellingPrice;
  // eslint-disable-next-line react-hooks/exhaustive-deps
 }, [form.watch("buying_price"), form.watch("selling_price")]);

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
  if (!productId) return;

  (async () => {
   try {
    console.log("data", await getProductById(productId));
    await getProductById(productId).then((product) => {
     form.setValue("name", product.name);
     form.setValue("buying_price", product.buying_price.toString());
     form.setValue("selling_price", product.selling_price.toString());
     form.setValue("packaging_cost", product.packaging_cost.toString());
     form.setValue("extra_cost", product.extra_cost.toString());
     form.setValue("in_stock", product.in_stock.toString());
     form.setValue(
      "variants",
      product.variants.map((variant: ProductVariantGroup) => ({
       name: variant.name,
       options: variant.options.map((option: VariantOption) => ({
        id: option.id,
        option_name: option.option_name,
        buying_price: option.buying_price.toString(),
        selling_price: option.selling_price.toString(),
        in_stock: option.in_stock?.toString(),
       })),
      }))
     );
    });
   } catch (error) {
    toast.error(
     (error instanceof Error && error.message) || "Failed to fetch customer"
    );
    removeParam(["editProductSheet", "id"]);
   }
  })();
  // eslint-disable-next-line react-hooks/exhaustive-deps
 }, []);

 const handleUpdateProduct = async (
  product: z.infer<typeof NewProductSchema>
 ) => {
  if (!productId) return;
  try {
   toast.loading("Updating Product", { id: "update-product" });
   await updateProduct(productId, {
    ...product,
    in_stock: !(variantFields.length > 0) ? product.in_stock : "0",
   });
   toast.success("Product updated successfully", { id: "update-product" });
   removeParam(["editProductSheet", "id"]);
  } catch (error) {
   toast.error(error instanceof Error && error.message, {
    id: "update-product",
   });
  } finally {
   router.refresh();
  }
 };
 return (
  <Form {...form}>
   <CustomForm
    submitBtnName="Update product"
    onSubmit={form.handleSubmit(handleUpdateProduct)}
    closeBtnAction={() => form.reset()}
    loading={form.formState.isSubmitting}
    type={type}>
    <FormField
     control={form.control}
     name="name"
     render={({ field }) => (
      <InputWithLabel
       id="productName"
       label="Product name"
       placeholder="What is your product name?"
       field={field}
       mainClass="@md:col-span-2"
       required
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
    {!(variantFields.length > 0) && (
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
       {variant.options.map((option, optionIndex) => (
        <>
         <div
          key={`${variantIndex}-${optionIndex}`}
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
          <Button
           size="icon"
           variant="secondary"
           type="button"
           className={cn(variant.options.length - 1 <= 0 && "hidden")}
           onClick={() => {
            const variantName = form.getValues()?.variants?.[variantIndex].name;
            const variantOptions =
             form.getValues()?.variants?.[variantIndex].options;
            updateVariant(variantIndex, {
             name: variantName || "",
             options: ((variantOptions?.length ?? 0) > 1
              ? variantOptions?.filter((_, idx) => idx !== optionIndex)
              : variantOptions) || [
              {
               option_name: "",
               buying_price: "",
               selling_price: "",
               in_stock: "",
              },
             ],
            });
           }}>
           <XIcon />
          </Button>
         </div>
         <Separator />
        </>
       ))}
       <Button
        variant="shine"
        type="button"
        onClick={() => {
         const productBuyingPrice = form.getValues().buying_price || "";
         const productSellingPrice = form.getValues().selling_price || "";
         const variantName = form.getValues()?.variants?.[variantIndex].name;
         const variantOptions =
          form.getValues()?.variants?.[variantIndex].options;
         updateVariant(variantIndex, {
          name: variantName || "",
          options: [
           ...(variantOptions || []),
           {
            option_name: "",
            buying_price: productBuyingPrice,
            selling_price: productSellingPrice,
            in_stock: "",
           },
          ],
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
    {variantFields.length <= 0 && (
     <Button
      className="mr-auto mt-auto"
      type="button"
      onClick={() => {
       const productBuyingPrice = form.getValues().buying_price || "";
       const productSellingPrice = form.getValues().selling_price || "";
       appendVariant({
        name: "",
        options: [
         {
          option_name: "",
          buying_price: productBuyingPrice,
          selling_price: productSellingPrice,
          in_stock: "",
         },
        ],
       });
      }}>
      {(form.getValues()?.variants?.length ?? 0) > 0
       ? "Add another variant"
       : "Add a variant"}
     </Button>
    )}
   </CustomForm>
  </Form>
 );
};

export default EditProductForm;
