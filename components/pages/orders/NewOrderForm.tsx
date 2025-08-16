"use client";

import { cities } from "@/lib/config";
import { Status } from "@/lib/enums/orderEnums";
import { statusOptions } from "@/lib/options";
import { NewOrderSchema } from "@/lib/schemas/orderSchemas";
import { createOrder } from "@/lib/supabase/actions/client/orders";
import {
 getCustomerIdByPhoneName,
 verifyAddCustomer,
} from "@/lib/supabase/actions/server/customers";
import { CustomerType } from "@/lib/types/customerTypes";
import { ProductType } from "@/lib/types/productTypes";
import { cn } from "@/lib/utils";
import { zodResolver } from "@hookform/resolvers/zod";
import { randomUUID } from "crypto";
import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import CustomerDialog from "../../CustomerDialog";
import CustomCombobox from "../../global/CustomCombobox";
import CustomForm from "../../global/CustomForm";
import InputWithLabel from "../../global/InputWithLabel";
import { Button } from "../../ui/button";
import { Card, CardAction, CardContent, CardFooter } from "../../ui/card";
import { Form, FormField } from "../../ui/form";
import { Separator } from "../../ui/separator";

const NewOrderForm = ({
 customers,
 products,
 type = "default",
 className,
}: {
 customers: CustomerType[];
 products: ProductType[];
 type?: "sheet" | "default";
 className?: string;
}) => {
 const router = useRouter();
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

 const form = useForm<z.infer<typeof NewOrderSchema>>({
  resolver: zodResolver(NewOrderSchema),
  defaultValues: {
   products: [{ productId: "", quantity: 1 }],
   customerId: "",
   customerName: "",
   customerPhone: "",
   customerAddress: "",
   customerCity: "",
   orderStatus: Status.Processing,
  },
 });

 const { fields, append, remove } = useFieldArray({
  control: form.control,
  name: "products",
 });

 const productDisabledInfo = (p: ProductType) => {
  // No variants → rely on product level stock
  if (!p.variants?.length) {
   const stock = Number(p.in_stock ?? 0);
   return {
    disabled: stock <= 0,
    disabledText: stock <= 0 ? "(Out of stock)" : undefined,
   };
  }

  // One variant group used for ordering → disable if all options are out of stock
  const group = p.variants[0];
  const anyInStock = group.options.some((opt) => Number(opt.in_stock ?? 0) > 0);
  return {
   disabled: !anyInStock,
   disabledText: !anyInStock ? "(All opt out of stock)" : undefined,
  };
 };

 useEffect(() => {
  setProductList(
   products.map((product) => {
    const { disabled, disabledText } = productDisabledInfo(product);
    return {
     id: String(product.id),
     value: String(product.id),
     label: product.name,
     disabled,
     disabledText, // CustomCombobox / Select can show this beside the label
    };
   })
  );

  setCustomerList(
   customers.map((customer) => ({
    ...customer,
    label: `${customer.name} | (${customer.phone})`,
    value: String(customer.id),
   }))
  );
 }, [customers, products]);

 async function addNewOrder(data: z.infer<typeof NewOrderSchema>) {
  // return console.log(data);
  toast.loading("Checking if the customer already exist in the customer list", {
   id: "customer-exist",
  });
  const customer = await verifyAddCustomer({
   name: data.customerName,
   phone: data.customerPhone,
   address: data.customerAddress,
   city: data.customerCity,
  });
  if (!customer) {
   toast.info("Customer already exist. Processing with the order listing", {
    id: "customer-exist",
   });
   const customerId = await getCustomerIdByPhoneName(
    data.customerName,
    data.customerPhone
   );
   form.setValue("customerId", customerId?.id);
  } else {
   toast.success("New customer added in the customer list", {
    id: "customer-exist",
   });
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
   toast.success("Order added to the order book successfully", {
    id: "add-order",
   });
   router.refresh();
   form.reset();
  } catch (error) {
   toast.error(error instanceof Error && error.message, {
    id: "add-order",
   });
  }
 }

 return (
  <div className={cn("flex flex-col items-center", className)}>
   <CustomerDialog
    open={openCustomerDialog}
    setOpen={setOpenCustomerDialog}
    customers={customers}
   />
   <Form {...form}>
    <CustomForm
     onSubmit={form.handleSubmit(addNewOrder)}
     autoComplete="off"
     loading={form.formState.isSubmitting}
     closeBtnAction={() => form.reset()}
     type={type}>
     <FormField
      control={form.control}
      name="customerName"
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
          triggerType="input"
          onSelect={(value) => {
           const selectedCustomer = customerList.find((c) => c.value === value);
           if (selectedCustomer) {
            form.setValue("customerId", value);
            form.setValue("customerName", selectedCustomer.name);
            form.setValue("customerPhone", selectedCustomer.phone);
            form.setValue("customerAddress", selectedCustomer.address);
            form.setValue("customerCity", selectedCustomer.city);
           }
          }}
          aria-invalid={!!form.formState.errors.customerName?.message}
          required
         />
         {/* {form.formState.errors.customerName?.message && (
          <div className="text-red-500 text-sm mt-2">
           {form.formState.errors.customerName?.message}
          </div>
         )} */}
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
        modal
       />
      )}
     />
     <Separator className="@md:col-span-2" />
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
        mainClass="@md:col-span-2"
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
      const selectedOptionId =
       form.watch(`products.${index}.variants.0.option_value`) ?? "";

      // compute the max stock for this line
      const maxQty = !productVariants?.length
       ? Number(selectedProduct?.in_stock ?? 0) // no variants
       : Number(
          productVariants[0]?.options.find((o) => o.id === selectedOptionId)
           ?.in_stock ?? 0
         );
      return (
       <Card key={field.id} className="@md:col-span-2">
        <CardContent
         className={cn(
          `grid grid-cols-1 @md:grid-cols-2 @lg:grid-cols-${2 + gridCols} gap-5`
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
             onSelect={(value) => {
              form.trigger("products");
              const selectedProduct = products.find((p) => p.id === value);

              if (!selectedProduct?.variants?.length) {
               // Clear variants for this product if the new product has no variants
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
         <div className="relative">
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
             // ← apply the dynamic max
             max={maxQty}
             formType="form"
             field={{
              ...field,
              onChange: (e) => {
               const raw = e.target.value;
               if (raw === "") {
                field.onChange(""); // allow clearing
                return;
               }
               const n = Number(raw);
               // clamp 1..maxQty
               const clamped = !Number.isFinite(n)
                ? 1
                : Math.max(1, Math.min(n, maxQty));
               field.onChange(clamped);
              },
             }}
             required
            />
           )}
          />
          <span className="text-xs text-primary/60 absolute right-0 top-0">
           in Stock: {maxQty}
          </span>
         </div>

         {productVariants?.map((variant, variantIndex) => {
          // Set the variant name in the form state
          form.setValue(
           `products.${index}.variants.${variantIndex}.name`,
           variant.name
          );
          return (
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
               label: opt.option_name, // <-- use option_name for label
               value: opt.id ?? randomUUID(), // <-- use option_name for value
               disabled: (Number(opt.in_stock) ?? 0) <= 0,
               disabledText: "(Out of stock)",
              }))}
              onSelectChange={(e) => {
               form.setValue(
                `products.${index}.variants.${variantIndex}.option_name`,
                variant.options.find((opt) => opt.id === e)?.option_name || ""
               );
               form.setValue(
                `products.${index}.variants.${variantIndex}.option_stock`,
                Number(variant.options.find((opt) => opt.id === e)?.in_stock) ??
                 0
               );
              }}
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
     <Button
      type="button"
      onClick={() => append({ productId: "", quantity: 1 })}>
      Add another product
      <span className="ml-2">+</span>
     </Button>
    </CustomForm>
   </Form>
  </div>
 );
};

export default NewOrderForm;
