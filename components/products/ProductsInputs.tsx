"use client";

import { addProduct } from "@/lib/supabase/actions/products";
import { zodResolver } from "@hookform/resolvers/zod";
import { Banknote, Loader2Icon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import InputWithLabel from "../global/InputWithLabel";
import H4 from "../typography/H4";
import { Button } from "../ui/button";
import { Form, FormField } from "../ui/form";

const ProductsInputs = () => {
 const router = useRouter();
 const [loading, setLoading] = useState(false);
 const FormSchema = z.object({
  productName: z.string().min(1, "Your product name is required"),
  buyingPrice: z.string().min(1, "Buying price is required"),
  sellingPrice: z.string().min(1, "Selling price is required"),
  packagingCost: z.string().min(1, "Packaging cost is required"),
  extraCost: z.string().optional(),
 });

 const form = useForm<z.infer<typeof FormSchema>>({
  resolver: zodResolver(FormSchema),
  defaultValues: {
   productName: "",
   buyingPrice: "",
   sellingPrice: "",
   packagingCost: "",
   extraCost: "",
  },
 });

 const onSubmit = async (product: z.infer<typeof FormSchema>) => {
  toast.loading(`Adding product "${product.productName}"`, {
   id: "adding-product",
  });
  setLoading(true);
  try {
   await addProduct({ id: "", ...product });
   router.refresh();
   toast.success(`Product "${product.productName}" added successfully`);
  } catch (error) {
   toast.error(error instanceof Error && error.message);
  } finally {
   toast.dismiss("adding-product");
   setLoading(false);
  }
 };
 return (
  <div className="flex flex-col items-center">
   <H4>Add new product</H4>
   <Form {...form}>
    <form
     onSubmit={form.handleSubmit(onSubmit)}
     className="flex flex-col gap-5 w-full">
     <div className="grid grid-cols-2 sm:grid-cols-3 gap-5 w-full">
      <FormField
       control={form.control}
       name="productName"
       render={({ field }) => (
        <InputWithLabel
         id="productName"
         label="Product name"
         placeholder="What is your product name?"
         field={field}
         mainClass="col-span-2"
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
     <Button type="submit" disabled={loading}>
      {loading && <Loader2Icon className="animate-spin" />}
      Add product
     </Button>
    </form>
   </Form>
  </div>
 );
};

export default ProductsInputs;
