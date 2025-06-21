"use client";

import { cities } from "@/lib/data";
import { Status } from "@/lib/enums/orderEnums";
import { statusOptions } from "@/lib/options";
import {
 getCustomerIdByPhoneName,
 verifyAddCustomer,
} from "@/lib/supabase/actions/customers";
import { createOrder } from "@/lib/supabase/actions/orders";
import { CustomerType } from "@/lib/types/customerTypes";
import { ProductType } from "@/lib/types/productTypes";
import { cn } from "@/lib/utils";
import { zodResolver } from "@hookform/resolvers/zod";
import { Trash2 } from "lucide-react";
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
import { Card, CardAction, CardContent, CardFooter } from "../ui/card";
import { Form, FormField } from "../ui/form";
import { Separator } from "../ui/separator";

const ProductSchema = z.object({
 productId: z
  .string({ message: "A product must be selected" })
  .min(1, { message: "A product must be selected" }),
 productName: z.string(),
 quantity: z.number().min(1, { message: "Quantity must be at least 1" }),
 variants: z
  .array(
   z.object({
    name: z.string().optional(),
    value: z.string().optional(),
   })
  )
  .optional(), // { [variantName]: selectedOption }
});

const OrderInputs = ({
 customers,
 products,
}: {
 customers: CustomerType[];
 products: ProductType[];
}) => {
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
    { message: "You cannot select the same product more than once." }
   )
   .superRefine((products, ctx) => {
    products.forEach((product, idx) => {
     const selectedProduct = products.find(
      (p) => p.productId === product.productId
     );
     if (selectedProduct?.variants?.length) {
      if (
       !product.variants ||
       product.variants.length !== selectedProduct.variants.length ||
       product.variants.some((v) => !v.value)
      ) {
       product.variants?.some(
        (v, vIndex) =>
         !v.value &&
         ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Please select a ${v.name?.toLowerCase() || "option"}.`,
          path: [idx, `variants[${vIndex}].value`],
         })
       );
      }
     }
    });
   }),
  customerId: z.string().optional(),
  customerName: z
   .string({ message: "Customer name is required" })
   .min(1, "Customer name is required"),
  customerPhone: z
   .string({ message: "Phone number is required" })
   .refine((value) => isValidPhoneNumber(value), "Invalid phone number"),
  customerAddress: z
   .string({ message: "Customer Address is required" })
   .min(1, "Customer Address is required"),
  customerCity: z
   .string({ message: "Customer City is required" })
   .min(1, "Customer City is required"),
  orderStatus: z.nativeEnum(Status),
 });

 const form = useForm<z.infer<typeof FormSchema>>({
  resolver: zodResolver(FormSchema),
  defaultValues: {
   products: [{ productId: "", productName: "", quantity: 1 }],
   customerId: "",
   customerName: "",
   customerPhone: "",
   customerAddress: "",
   customerCity: "",
   orderStatus: Status.Processing,
  },
 });

 console.log(form.getValues().products);

 const { fields, append, remove } = useFieldArray({
  control: form.control,
  name: "products",
 });

 useEffect(() => {
  setProductList(
   products.map((product) => ({
    label: `${product.name}`, // Show both in dropdown
    value: String(product.id),
   }))
  );
  setCustomerList(
   customers.map((customer) => ({
    ...customer,
    label: `${customer.name} | (${customer.phone})`, // Show both in dropdown
    value: String(customer.id),
   }))
  );
 }, [customers, products]);

 async function addNewOrder(data: z.infer<typeof FormSchema>) {
  if (loading) return;
  setLoading(true);
  toast.loading("Checking if the customer already exist in the customer list", {
   id: "customer-exist",
  });
  const customer = await verifyAddCustomer({
   name: data.customerName,
   phone: data.customerPhone,
   address: data.customerAddress,
   city: data.customerCity,
  });
  toast.dismiss("customer-exist");
  if (!customer) {
   toast.info("Customer already exist. Processing with the order listing");
   const customerId = await getCustomerIdByPhoneName(
    data.customerName,
    data.customerPhone
   );
   form.setValue("customerId", customerId?.id);
  } else {
   toast.success("New customer added in the customer list");
   form.setValue("customerId", customer.id);
  }
  const order = {
   customerId: data.customerId || customer.id,
   products: data.products,
   status: data.orderStatus,
   deliveryAddress: data.customerAddress,
   deliveryCity: data.customerCity,
  };
  try {
   toast.loading("Adding order in the order book", { id: "add-order" });
   await createOrder(order);
   toast.success("Order added to the order book successfully");
   router.refresh();
   form.reset();
  } catch (error) {
   toast.error(error instanceof Error && error.message);
  } finally {
   toast.dismiss("add-order");
  }
  setLoading(false);
 }

 return (
  <div className="flex flex-col items-center">
   <CustomerDialog
    open={openCustomerDialog}
    setOpen={setOpenCustomerDialog}
    customers={customers}
   />
   <H4>Order details</H4>
   <Form {...form}>
    <form
     onSubmit={form.handleSubmit(addNewOrder)}
     className="flex flex-col gap-5 w-full"
     autoComplete="off">
     <div className="grid grid-cols-1 md:grid-cols-2 gap-5 w-full">
      <FormField
       control={form.control}
       name="customerId"
       render={({ field }) => {
        return (
         <div>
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
           triggerType="input"
           onSelect={(value) => {
            const selectedCustomer = customerList.find(
             (c) => c.value === value
            );
            // setSearch(form.getValues().customerName);
            if (selectedCustomer) {
             form.setValue("customerName", selectedCustomer?.name);
             form.setValue("customerPhone", selectedCustomer?.phone.toString());
             form.setValue("customerAddress", selectedCustomer?.address);
             form.setValue("customerCity", selectedCustomer?.city);
            }
           }}
           value={form.watch("customerName")}
           onChange={(e, setSearch) => {
            form.setValue("customerName", e.target.value);
            setSearch(form.watch("customerName"));
            form.trigger("customerName");
           }}
           aria-invalid={!!form.formState.errors.customerName?.message}
           required
          />
          {form.formState.errors.customerName?.message && (
           <div className="text-red-500 text-sm mt-2">
            {form.formState.errors.customerName?.message}
           </div>
          )}
         </div>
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
          placeholder="Customer phone number"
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
          placeholder="Customer delivery address"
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
       {fields.map((field, index) => {
        const selectedProduct = products.find(
         (p) => p.id === form.watch(`products.${index}.productId`)
        );
        const productVariants = selectedProduct?.variants;
        const gridCols = Math.min(productVariants?.length || 0, 2);
        return (
         <Card key={field.id} className="">
          <CardContent
           className={cn(
            `grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-${2 + gridCols} gap-5`
           )}>
           <FormField
            control={form.control}
            name={`products.${index}.productId`}
            render={({ field }) => (
             <div className="">
              <CustomCombobox
               items={productList}
               placeholder="Select a product"
               searchPlaceholder="Search products"
               label="Product"
               formType="form"
               field={field}
               onSelect={(value, label) => {
                form.trigger("products");
                form.setValue(`products.${index}.productName`, label);
                const selectedProduct = products.find((p) => p.id === value);

                if (!selectedProduct?.variants?.length) {
                 // Clear variants for this product if the new product has no variants
                 form.setValue(`products.${index}.variants`, undefined);
                }
               }}
               required
              />
              {form.formState.errors.products?.message && (
               <div className="text-red-500 text-sm mt-2">
                {form.formState.errors.products.message}
               </div>
              )}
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
              mainClass=""
              field={{
               ...field,
               onChange: (e) =>
                field.onChange(e.target.value === "" ? "" : +e.target.value),
              }}
              required
             />
            )}
           />
           {productVariants?.map((variant, variantIndex) => {
            form.setValue(
             `products.${index}.variants.${variantIndex}.name`,
             variant.name
            );
            return (
             <FormField
              key={variant.name}
              control={form.control}
              name={`products.${index}.variants.${variantIndex}.value`}
              render={({ field: variantField }) => (
               <InputWithLabel
                id={`variant${variant.name}`}
                label={variant.name}
                type="select"
                field={variantField}
                options={variant.options.map((opt) => ({
                 label: opt,
                 value: opt,
                }))}
                required
               />
              )}
             />
            );
           })}
          </CardContent>
          <CardFooter>
           <CardAction>
            <Button
             className="text-destructive hover:bg-destructive/10 hover:text-destructive border-destructive/10"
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
             Remove product
            </Button>
           </CardAction>
          </CardFooter>
         </Card>
        );
       })}
      </div>
      <Button
       type="button"
       onClick={() => append({ productId: "", productName: "", quantity: 1 })}>
       Add another product
       <span className="ml-2">+</span>
      </Button>
     </div>
     <Button type="submit" loading={loading}>
      Create
     </Button>
    </form>
   </Form>
  </div>
 );
};

export default OrderInputs;
