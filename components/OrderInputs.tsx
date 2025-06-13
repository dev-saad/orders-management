"use client";

import { getCustomers } from "@/lib/supabase/actions/customers";
import { createOrder } from "@/lib/supabase/actions/orders";
import { getProducts } from "@/lib/supabase/actions/products";
import { zodResolver } from "@hookform/resolvers/zod";
import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import CustomCombobox from "./CustomCombobox";
import CustomerDialog from "./CustomerDialog";
import InputWithLabel from "./InputWithLabel";
import { Button } from "./ui/button";
import { Form, FormField } from "./ui/form";

const ProductSchema = z.object({
 productId: z.string().min(1, { message: "A product must be selected" }),
 quantity: z.number().min(1, { message: "Quantity must be at least 1" }),
});

const FormSchema = z.object({
 products: z
  .array(ProductSchema)
  .min(1, { message: "At least one product is required" })
  .refine(
   (products) => {
    const ids = products.map((p) => p.productId);
    return new Set(ids).size === ids.length;
   },
   {
    message: "You cannot select the same product more than once.",
   }
  ),
 customerId: z.string().min(1, {
  message: "Customer must be selected",
 }),
});

const OrderInputs = () => {
 const [openCustomerDialog, setOpenCustomerDialog] = useState(false);
 const router = useRouter();
 const form = useForm<z.infer<typeof FormSchema>>({
  resolver: zodResolver(FormSchema),
  defaultValues: {
   products: [{ productId: "", quantity: 1 }],
  },
 });

 const { fields, append, remove } = useFieldArray({
  control: form.control,
  name: "products",
 });
 const [customerList, setCustomerList] = useState<
  { label: string; value: string }[]
 >([]);
 const [productList, setProductList] = useState<
  { label: string; value: string }[]
 >([]);

 async function fetchCustomers() {
  const customers = await getCustomers();
  setCustomerList(
   customers.map((customer) => ({
    label: `${customer.name} | (${customer.phone})`, // Show both in dropdown
    value: String(customer.id || customer.phone),
   }))
  );
 }

 async function fetchProducts() {
  const products = await getProducts();
  setProductList(
   products.map((product) => ({
    label: `${product.name}`, // Show both in dropdown
    value: String(product.id),
   }))
  );
 }

 useEffect(() => {
  fetchCustomers();
  fetchProducts();
 }, []);

 function onSubmit(data: z.infer<typeof FormSchema>) {
  createOrder(data);
  router.refresh();
  toast.success("Order listed successful");
 }

 return (
  <div>
   <CustomerDialog
    onCustomerAdded={fetchCustomers}
    open={openCustomerDialog}
    setOpen={setOpenCustomerDialog}
   />
   <Form {...form}>
    <form
     onSubmit={form.handleSubmit(onSubmit)}
     className="flex flex-col gap-5">
     <div>
      <h2 className="text-lg font-semibold mb-5">Order Details</h2>
      <div>
       <FormField
        control={form.control}
        name="customerId"
        render={({ field }) => (
         <CustomCombobox
          items={customerList}
          value={field.value}
          setValue={field.onChange}
          placeholder="Select a customer"
          searchPlaceholder="Search customers"
          label="Customer"
          formType="form"
          field={field}
          button="Add new customer"
          buttonAction={() => {
           setOpenCustomerDialog(true);
          }}
         />
        )}
       />
      </div>
     </div>
     {(form.formState.errors.products?.root?.message ||
      form.formState.errors.products?.message) && (
      <div className="text-red-500 text-sm mb-2">
       {form.formState.errors.products?.root?.message ||
        form.formState.errors.products?.message}
      </div>
     )}
     <div className="flex flex-col items-end gap-5 col-span-3">
      <div className="w-full flex flex-col gap-5">
       {fields.map((field, index) => (
        <div
         key={field.id}
         className="flex items-start gap-5 col-span-2 [&>div]:flex-1">
         <FormField
          control={form.control}
          name={`products.${index}.productId`}
          render={({ field }) => (
           <CustomCombobox
            items={productList}
            value={field.value}
            setValue={(val) => {
             field.onChange(val);
             form.trigger("products"); // <-- trigger validation for products array
            }}
            placeholder="Select a product"
            searchPlaceholder="Search products"
            label="Product"
            formType="form"
            field={field}
           />
          )}
         />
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
            formType="form"
            field={{
             ...field,
             onChange: (e) =>
              field.onChange(e.target.value === "" ? "" : +e.target.value),
            }}
           />
          )}
         />
         <Button
          className="mt-6 text-destructive hover:bg-destructive/10 hover:text-destructive border-destructive/10"
          variant="outline"
          type="button"
          onClick={() => {
           if (fields.length <= 1) {
            toast.error("You must have at least one product.");
            return;
           }
           remove(index);
          }}
          disabled={fields.length <= 1}>
          <Trash2 />
         </Button>
        </div>
       ))}
      </div>
      <Button
       type="button"
       onClick={() => append({ productId: "", quantity: 1 })}>
       Add Another Product
       <span className="ml-2">+</span>
      </Button>
     </div>
     <Button type="submit">Submit</Button>
    </form>
   </Form>
  </div>
 );
};

export default OrderInputs;
