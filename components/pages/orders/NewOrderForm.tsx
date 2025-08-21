"use client";

import { cities } from "@/lib/config";
import { Status } from "@/lib/enums/orderEnums";
import { statusOptions } from "@/lib/options";
import { NewOrderSchema } from "@/lib/schemas/orderSchemas";
import {
 getCustomerIdByPhoneName,
 verifyAddCustomer,
} from "@/lib/supabase/actions/server/customers";
import { createOrder } from "@/lib/supabase/actions/server/orders";
import { CustomersType, CustomerType } from "@/lib/types/customerTypes";
import { ProductsType } from "@/lib/types/productTypes";
import { cn } from "@/lib/utils";
import { zodResolver } from "@hookform/resolvers/zod";
import { randomUUID } from "crypto";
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
import { Form, FormField } from "../../ui/form";
import { Separator } from "../../ui/separator";
import { productDisabledInfo } from "./hooks";
import OrderItem from "./OrderItem";

/* ------------------------------------------
   Parent form
-------------------------------------------*/
const NewOrderForm = ({
 customers,
 products,
 type = "default",
 className,
}: {
 customers: CustomersType;
 products: ProductsType;
 type?: "sheet" | "default";
 className?: string;
}) => {
 const router = useRouter();
 const [openCustomerDialog, setOpenCustomerDialog] = useState(false);
 const [customerList, setCustomerList] = useState<
  (CustomerType & { label: string; value: string })[]
 >([]);
 const [productList, setProductList] = useState<
  { label: string; value: string; disabled?: boolean; disabledText?: string }[]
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

 useEffect(() => {
  setProductList(
   products.map((p) => {
    const { disabled, disabledText } = productDisabledInfo(p);
    return {
     value: String(p.id),
     label: p.name,
     disabled,
     disabledText,
    };
   })
  );

  setCustomerList(
   customers.map((c) => ({
    ...c,
    label: `${c.name} | (${c.phone})`,
    value: String(c.id),
   }))
  );
 }, [customers, products]);

 async function addNewOrder(data: z.infer<typeof NewOrderSchema>) {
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

  // Build payload WITHOUT totalAmount per line (you said you don't need it here).
  // DB triggers already compute totals/profit.
  const order = {
   customerId: data.customerId || (customer ? customer.id : randomUUID()),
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
   toast.error(error instanceof Error && error.message, { id: "add-order" });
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
     {/* Customer */}
     <FormField
      control={form.control}
      name="customerName"
      render={({ field }) => (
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
       </div>
      )}
     />
     <FormField
      control={form.control}
      name="customerPhone"
      render={({ field }) => (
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
      )}
     />
     <FormField
      control={form.control}
      name="customerAddress"
      render={({ field }) => (
       <InputWithLabel
        label="Address"
        id="address"
        field={field}
        formType="form"
        placeholder="Customer delivery address"
        required
       />
      )}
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

     {/* Lines */}
     {fields.map((f, i) => (
      <OrderItem
       key={f.id}
       fieldId={f.id}
       index={i}
       form={form}
       products={products}
       productList={productList}
       onRemove={() => {
        if (fields.length <= 1) {
         toast.error("You must have at least one product.");
         return;
        }
        remove(i);
       }}
       disableRemove={fields.length <= 1}
      />
     ))}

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
