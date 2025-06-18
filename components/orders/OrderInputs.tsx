"use client";

import { cities } from "@/lib/data";
import { Status } from "@/lib/enums/orderEnums";
import { statusOptions } from "@/lib/options";
import {
 addCustomer,
 CustomerType,
 getCustomers,
} from "@/lib/supabase/actions/customers";
import { createOrder } from "@/lib/supabase/actions/orders";
import { getProducts } from "@/lib/supabase/actions/products";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2Icon, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { isValidPhoneNumber } from "react-phone-number-input";
import { toast } from "sonner";
import { z } from "zod";
import CustomerDialog from "../CustomerDialog";
import CustomCombobox from "../global/CustomCombobox";
import InputWithLabel from "../global/InputWithLabel";
import H4 from "../typography/H4";
import { Button } from "../ui/button";
import { Card, CardContent } from "../ui/card";
import { Form, FormField } from "../ui/form";
import { Separator } from "../ui/separator";

const ProductSchema = z.object({
 productId: z.string().min(1, { message: "A product must be selected" }),
 quantity: z.number().min(1, { message: "Quantity must be at least 1" }),
});

const OrderInputs = () => {
 const router = useRouter();
 const [loading, setLoading] = useState(false);
 const [openCustomerDialog, setOpenCustomerDialog] = useState(false);
 const [customerList, setCustomerList] = useState<
  (CustomerType & {
   label: string;
   value: string;
  })[]
 >([]);
 const [productList, setProductList] = useState<
  { label: string; value: string }[]
 >([]);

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
   .string()
   .refine((value) => isValidPhoneNumber(value), "Invalid phone number"),
  customerAddress: z.string({ message: "Customer Address is required" }),
  customerCity: z.string({ message: "Customer City is required" }),
  orderStatus: z.enum([
   Status.Processing,
   Status.Delivered,
   Status.Canceled,
   Status.Returned,
  ]),
 });

 const form = useForm<z.infer<typeof FormSchema>>({
  resolver: zodResolver(FormSchema),
  defaultValues: {
   products: [{ productId: undefined, quantity: 1 }],
   customerId: undefined,
   customerName: undefined,
   customerPhone: "",
   customerAddress: undefined,
   customerCity: undefined,
   orderStatus: Status.Processing,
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
    value: String(customer.id),
    name: customer.name,
    phone: customer.phone,
    address: customer.address,
    city: customer.city,
   }))
  );
 }

 async function fetchProducts() {
  const products = await getProducts({ searchTerm: "" });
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
  setLoading(true);
  const validate = customerList.find(
   (customer) => customer.phone.toString() === data.customerPhone
  );
  const order = {
   customerId: data.customerId as string,
   products: data.products,
   status: data.orderStatus,
  };
  if (validate && data.customerId) {
   if (validate.name === data.customerName) {
    try {
     toast.loading("Adding order to the orders list", { id: "adding-order" });
     await createOrder(order);
     toast.dismiss("adding-order");
     router.refresh();
     toast.success("Order listed successful");
    } catch {
     toast.dismiss("adding-order");
     toast.error("Something is wrong");
    }
   } else {
    toast.error(
     "Customer with same phone number already exist. Either choose customer from existing customer list or change the phone number"
    );
   }
  } else {
   try {
    toast.loading("Adding a new customer to the customers list", {
     id: "new-customer",
    });
    const newlyAddedCustomer = await addCustomer({
     name: data.customerName,
     phone: data.customerPhone,
     address: data.customerAddress,
     city: data.customerCity,
    });
    toast.dismiss("new-customer");
    toast.success("A new customer created");
    await fetchCustomers();
    toast.loading("Adding order to the orders list", { id: "adding-order" });
    form.setValue("customerId", newlyAddedCustomer.id);
    await createOrder(order);
    router.refresh();
    toast.dismiss("adding-order");
    toast.success("Order listed successful");
   } catch {
    toast.dismiss("new-customer");
    toast.dismiss("adding-order");
    toast.error("There seriously something wrong here. Pray to god");
   }
  }
  setLoading(false);
 }

 return (
  <div className="flex flex-col items-center">
   <CustomerDialog
    onCustomerAdded={fetchCustomers}
    open={openCustomerDialog}
    setOpen={setOpenCustomerDialog}
   />
   <H4>Order details</H4>
   <Form {...form}>
    <form
     onSubmit={form.handleSubmit(onSubmit)}
     className="flex flex-col gap-5 w-full"
     autoComplete="off">
     <div className="grid grid-cols-1 md:grid-cols-2 gap-5 w-full">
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
            form.setValue("customerPhone", selectedCustomer?.phone.toString());
            form.setValue("customerAddress", selectedCustomer?.address);
            form.setValue("customerCity", selectedCustomer?.city);
           }
          }}
          required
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
          type="tel"
          formType="form"
          className="appearance-none"
          required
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
          required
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
         required
        />
       )}
      />
     </div>
     <Separator />
     {(form.formState.errors.products?.root?.message ||
      form.formState.errors.products?.message) && (
      <div className="text-red-500 text-sm mb-2">
       {form.formState.errors.products?.root?.message ||
        form.formState.errors.products?.message}
      </div>
     )}
     <div className="flex flex-col items-end gap-5 col-span-3">
      <div className="w-full flex flex-col gap-5">
       <FormField
        control={form.control}
        name="orderStatus"
        render={({ field }) => (
         <InputWithLabel
          id="orderStatus"
          label="Status"
          type="select"
          field={field}
          placeholder="Select a status for your order"
          mainClass="w-[200px]"
          optionStyle="badge"
          options={statusOptions}
          required
         />
        )}
       />
       {fields.map((field, index) => (
        <Card key={field.id} className="">
         <CardContent className="grid grid-cols-4 md:flex items-start flex-wrap gap-5 col-span-2 [&>div]:flex-1">
          {" "}
          <FormField
           control={form.control}
           name={`products.${index}.productId`}
           render={({ field }) => (
            <div className="col-span-4">
             <CustomCombobox
              items={productList}
              placeholder="Select a product"
              searchPlaceholder="Search products"
              label="Product"
              formType="form"
              field={field}
              onChange={() => form.trigger("products")}
              required
             />
            </div>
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
             mainClass="col-span-3"
             field={{
              ...field,
              onChange: (e) =>
               field.onChange(e.target.value === "" ? "" : +e.target.value),
             }}
             required
            />
           )}
          />
          <Button
           className="mt-6 text-destructive hover:bg-destructive/10 hover:text-destructive border-destructive/10"
           variant="destructiveOutline"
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
         </CardContent>
        </Card>
       ))}
      </div>
      <Button
       type="button"
       onClick={() => append({ productId: "", quantity: 1 })}>
       Add Another Product
       <span className="ml-2">+</span>
      </Button>
     </div>
     <Button type="submit" disabled={loading}>
      {loading && <Loader2Icon className="animate-spin" />}
      Create
     </Button>
    </form>
   </Form>
  </div>
 );
};

export default OrderInputs;
