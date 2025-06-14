"use client";

import { cities } from "@/lib/data";
import { getCustomers } from "@/lib/supabase/actions/customers";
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
  .array(ProductSchema, { message: "At least one product must be selected" })
  .refine(
   (products) => {
    const ids = products.map((p) => p.productId);
    return new Set(ids).size === ids.length;
   },
   {
    message: "You cannot select the same product more than once.",
   }
  ),
 customerId: z.string().optional(),
 customerName: z.string({ message: "Customer name is required" }),
 customerPhone: z
  .number({ message: "Customer phone number is required" })
  .refine(
   (value) => /^88\d{11}$/.test(value.toString()),
   "Invalid Bangladeshi phone number"
  ),
 customerAddress: z.string({ message: "Customer Address is required" }),
 customerCity: z.string({ message: "Customer City is required" }),
});

const OrderInputs = () => {
 const router = useRouter();
 const [openCustomerDialog, setOpenCustomerDialog] = useState(false);
 const [customerList, setCustomerList] = useState<
  {
   label: string;
   value: string;
   id: string;
   phone: number;
   address: string;
   city: string;
  }[]
 >([]);
 const [productList, setProductList] = useState<
  { label: string; value: string }[]
 >([]);

 const form = useForm<z.infer<typeof FormSchema>>({
  resolver: zodResolver(FormSchema),
  defaultValues: {
   products: [{ productId: "", quantity: 1 }],
   customerId: "",
   customerName: "",
   customerPhone: undefined,
   customerAddress: "",
   customerCity: "",
  },
 });

 const { fields, append, remove } = useFieldArray({
  control: form.control,
  name: "products",
 });

 async function fetchCustomers() {
  const customers = await getCustomers();
  setCustomerList(
   customers.map((customer) => ({
    id: customer.id,
    label: `${customer.name} | (${customer.phone})`, // Show both in dropdown
    value: String(customer.id || customer.phone),
    phone: customer.phone,
    address: customer.address,
    city: customer.city,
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

 async function onSubmit(data: z.infer<typeof FormSchema>) {
  console.log(data);
  // const customerId = form.watch("customerId");
  // const selectedCustomer = customerList.find(
  //  (c) => c.value === customerId
  // );
  // try{
  //   const { data, error } = await supabase
  // .from('customers')
  // .upsert({ id: form.getValues().customerId, name:form.getValues(). }, { onConflict: 'handle' })
  // .select()
  // }catch(error){
  //   console.log(error)
  // }
  // createOrder({
  //  customerId: data.customerId,
  //  products: data.products,
  // });
  // router.refresh();
  // toast.success("Order listed successful");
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
      <div className="grid grid-cols-2 gap-5">
       <FormField
        control={form.control}
        name="customerId"
        render={({ field }) => {
         return (
          <CustomCombobox
           items={customerList}
           placeholder="Customer name"
           searchPlaceholder="Search existing customer"
           label="Customer name"
           formType="form"
           field={field}
           button="Add new customer"
           buttonAction={() => {
            setOpenCustomerDialog(true);
           }}
           form={form}
           triggerType="input"
           onChange={() => {
            const customerId = form.watch("customerId");
            const selectedCustomer = customerList.find(
             (c) => c.value === customerId
            );
            if (selectedCustomer) {
             form.setValue("customerPhone", selectedCustomer?.phone);
             form.setValue("customerAddress", selectedCustomer?.address);
             form.setValue("customerCity", selectedCustomer?.city);
            }
           }}
          />
         );
        }}
       />
       <FormField
        control={form.control}
        name="customerPhone"
        render={({ field }) => {
         return (
          <InputWithLabel
           label="Phone"
           id="phone"
           field={field}
           type="number"
           formType="form"
           className="appearance-none"
          />
         );
        }}
       />
       <FormField
        control={form.control}
        name="customerAddress"
        render={({ field }) => {
         return (
          <InputWithLabel
           label="Address"
           id="address"
           field={field}
           formType="form"
           className="appearance-none"
          />
         );
        }}
       />
       <FormField
        control={form.control}
        name="customerCity"
        render={({ field }) => (
         <CustomCombobox
          items={cities}
          placeholder="Select customer city"
          searchPlaceholder="Search city"
          label="City"
          formType="form"
          field={field}
          modal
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
            placeholder="Select a product"
            searchPlaceholder="Search products"
            label="Product"
            formType="form"
            field={field}
            onChange={() => form.trigger("products")}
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
