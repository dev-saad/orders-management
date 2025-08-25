"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { Status } from "@/lib/enums/orderEnums";
import { OrderSchema } from "@/lib/schemas/orderSchemas";
import { upsertCustomer } from "@/lib/supabase/actions/server/customers";
import { upsertOrder } from "@/lib/supabase/actions/server/orders";

import { CustomersType, CustomerType } from "@/lib/types/customerTypes";
import { OrderFormInput, OrderRow } from "@/lib/types/orderTypes";
import {
 ProductOptionType,
 ProductsType,
 ProductType,
} from "@/lib/types/productTypes";

import { useRemoveParam } from "@/hooks/useRemoveParam";
import { cn, discountPercent, formatPrice } from "@/lib/utils";

import {
 Table,
 TableBody,
 TableCell,
 TableFooter,
 TableRow,
} from "@/components/ui/table";
import { useBuildHref } from "@/hooks/useBuildHref";
import { statusOptions } from "@/lib/options";
import { City } from "@/lib/pathao";
import { SquarePlusIcon } from "lucide-react";
import CustomCombobox from "../../global/CustomCombobox";
import CustomForm from "../../global/CustomForm";
import InputWithLabel from "../../global/InputWithLabel";
import { Button } from "../../ui/button";
import { Form, FormField } from "../../ui/form";
import { Separator } from "../../ui/separator";
import { productDisabledInfo, useOrderCaps } from "./hooks";
import OrderItem from "./OrderItem";

type Props = {
 customers: CustomersType;
 products: ProductsType;
 type?: "sheet" | "default";
 className?: string;
 id?: string;
 order?: OrderRow | undefined;
 cities: City[];
};

const OrderForm = ({
 customers,
 products,
 type = "default",
 className,
 id,
 order,
 cities,
}: Props) => {
 const router = useRouter();
 const removeParam = useRemoveParam();
 const buildHref = useBuildHref();

 // Select/combobox lists
 const [customerList, setCustomerList] = useState<
  (CustomerType & { label: string; value: string })[]
 >([]);
 const [productList, setProductList] = useState<
  ProductsType & ProductOptionType[]
 >([]);
 const [discountEditable, setDiscountEditable] = useState(false);
 const [deliveryEditable, setDeliveryEditable] = useState(false);
 const [paidEditable, setPaidEditable] = useState(false);

 // Snapshot of original lines for edit stock refunds
 const [restoreLines, setRestoreLines] = useState<OrderFormInput["products"]>(
  []
 );

 // One schema already describes both; keep the same defaults as 'new'
 const form = useForm<z.infer<typeof OrderSchema>>({
  resolver: zodResolver(OrderSchema),
  defaultValues: {
   id: order?.id ?? "",
   products: order?.order_items.map((item) => ({
    id: item.id,
    productId: item.product.id,
    quantity: item.quantity,
    variants: (item.variants as ProductType["variants"]) || [],
   })) || [{ productId: "", quantity: 1 }],
   orderStatus: order?.status ?? Status.Processing,
   customerId: order?.customer.id,
   customerName: order?.customer.name,
   customerPhone: order?.customer.phone,
   customerAddress: order?.customer.address,
   customerCity: order?.customer.city,
   deliveryCharge: order?.delivery_charge ?? 130,
   discount: order?.discount ?? 0,
   paid: order?.paid ?? 0,
   // totalAmount is optional; will be set by your useOrderLine effect
  },
  mode: "onChange",
 });
 const { maxDiscount, maxPaid } = useOrderCaps(form);

 const { fields, append, remove } = useFieldArray({
  control: form.control,
  name: "products",
 });

 // Build pickers
 useEffect(() => {
  setProductList(
   products.map((p) => {
    const { disabled, disabledText } = productDisabledInfo(p);
    return {
     value: String(p.id),
     label: p.name,
     disabled,
     disabledText,
     ...p,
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

 // Load order when editing
 useEffect(() => {
  if (!id) return;
  setRestoreLines(form.getValues("products"));
  // eslint-disable-next-line react-hooks/exhaustive-deps
 }, [id]);

 const handleOrderSubmit = async (data: z.infer<typeof OrderSchema>) => {
  try {
   toast.loading(id ? "Updating order..." : "Placing order...", {
    id: "order",
   });

   const customer = await upsertCustomer({
    name: data.customerName,
    phone: data.customerPhone,
    address: data.customerAddress,
    city: data.customerCity,
   });

   if ((id && !data.id) || !customer?.id) {
    toast.error(
     "There seems to be some problem while creating your order. Please contact the developer."
    );
    return;
   }

   await upsertOrder({
    id: data.id,
    status: data.orderStatus,
    products: data.products,
    customerId: customer.id,
    deliveryAddress: data.customerAddress,
    deliveryCity: data.customerCity,
    deliveryCharge: data.deliveryCharge ?? 0,
    discount: data.discount ?? 0,
    paid: data.paid,
    // totalAmount: form.getValues("totalAmount"), // include if your API accepts it
   });

   toast.success(
    id ? "Order updated successfully" : "Order placed successfully",
    { id: "order" }
   );
   if (id) {
    removeParam(["orderSheet", "id", "edit"]);
   }
   router.refresh();
  } catch (error) {
   toast.dismiss("order");
   toast.error(error instanceof Error && error.message, { id: "order" });
  }
 };

 // const onSubmit = id ? handleUpdate : handleCreate;

 const total =
  form.watch("subtotal") -
  form.watch("discount") +
  form.watch("deliveryCharge");

 return (
  <div className={cn("flex flex-col items-center", className)}>
   <Form {...form}>
    <CustomForm
     type={type}
     submitBtnName={id ? "Update order" : "Place order"}
     onSubmit={form.handleSubmit(handleOrderSubmit)}
     autoComplete="off"
     loading={form.formState.isSubmitting}
     className="flex-1"
     // closeBtnAction={() =>
     //  id ? removeParam(["order", "id"]) : form.reset()
     // }
     footerClass="flex-row items-center">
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
        items={cities.map((city) => ({
         label: city.city_name,
         value: city.city_name.trimEnd(),
        }))}
        placeholder="Select customer city"
        searchPlaceholder="Search city"
        label="City"
        formType="form"
        onSelect={(value) => router.push(buildHref("cityId", value))}
        field={field}
        required
        modal
       />
      )}
     />

     <Separator className="@md:col-span-2" />

     {/* Status (always visible; keep consistent) */}
     {id && (
      <FormField
       control={form.control}
       name="orderStatus"
       render={({ field }) => (
        <InputWithLabel
         id="orderStatus"
         label="Status"
         type="select"
         field={field}
         placeholder={id ? "Order status" : "Select a status for your order"}
         mainClass="@md:col-span-2"
         optionStyle="badge"
         options={statusOptions}
         required
        />
       )}
      />
     )}

     {/* Lines */}
     {fields.map((f, i) => (
      <OrderItem
       key={f.id}
       fieldId={f.id}
       index={i}
       form={form}
       productList={productList}
       products={products}
       setProductList={setProductList}
       restoreLines={id ? restoreLines : undefined}
       onRemove={() => {
        if (fields.length <= 1) {
         toast.error("You must have at least one product.");
         return;
        }
        remove(i);
        form.trigger("products"); // ensure recompute after reindex
       }}
       disableRemove={fields.length <= 1}
      />
     ))}

     <Button
      type="button"
      onClick={() => append({ productId: "", quantity: 1 })}>
      Add item
      <SquarePlusIcon />
     </Button>
     <Table className="ml-auto bottom-20 bg-white col-span-2">
      <TableBody>
       <TableRow>
        <TableCell className="text-muted-foreground">Subtotal</TableCell>
        <TableCell className="text-base text-right">
         {formatPrice(form.getValues("subtotal"))}
        </TableCell>
       </TableRow>
       <TableRow>
        <TableCell className="text-muted-foreground">Delivery charge</TableCell>
        <TableCell className="text-base text-right">
         {deliveryEditable ? (
          <FormField
           control={form.control}
           name="deliveryCharge"
           render={({ field }) => (
            <InputWithLabel
             type="number"
             id="set_delivery_charge"
             mainClass="w-30 ml-auto"
             className="text-right"
             field={field}
             autoFocus={deliveryEditable}
             onBlur={() => setDeliveryEditable(false)}
             onSubmit={() => setDeliveryEditable(false)}
            />
           )}
          />
         ) : (
          <span onDoubleClick={() => setDeliveryEditable(true)}>
           {formatPrice(form.getValues("deliveryCharge"))}
          </span>
         )}
        </TableCell>
       </TableRow>
       <TableRow className="border-b-primary border-dashed">
        <TableCell className="text-muted-foreground">
         Discount (
         {discountPercent(
          form.watch("subtotal") ?? 0,
          form.watch("discount") ?? 0
         )}
         % )
        </TableCell>
        <TableCell className="text-base text-right">
         {discountEditable ? (
          <FormField
           control={form.control}
           name="discount"
           render={({ field }) => (
            <InputWithLabel
             type="number"
             id="set_discount_price"
             mainClass="w-30 ml-auto"
             className="text-right"
             step="1"
             // if your InputWithLabel forwards these, they help the spinner keys
             min={0}
             max={maxDiscount}
             field={{
              ...field,
              onChange: (value) => {
               const raw = value;
               // allow clearing (empty string) if you want a clearable field:
               if (raw === "") return field.onChange("");
               const val = Math.max(0, Math.min(Number(raw) || 0, maxDiscount));
               field.onChange(val);
              },
             }}
             autoFocus={discountEditable}
             onBlur={() => setDiscountEditable(false)}
             onSubmit={() => setDiscountEditable(false)}
            />
           )}
          />
         ) : (
          <span onDoubleClick={() => setDiscountEditable(true)}>
           {formatPrice(form.getValues("discount"))}
          </span>
         )}
        </TableCell>
       </TableRow>
       <TableRow>
        <TableCell className="text-muted-foreground">Total</TableCell>
        <TableCell className="text-base text-right font-bold">
         {formatPrice(total)}
        </TableCell>
       </TableRow>
       <TableRow>
        <TableCell className="text-muted-foreground">Paid</TableCell>
        <TableCell className="text-base text-right">
         {paidEditable ? (
          <FormField
           control={form.control}
           name="paid"
           render={({ field }) => (
            <InputWithLabel
             type="number"
             id="set_delivery_charge"
             mainClass="w-30 ml-auto"
             className="text-right"
             step="1"
             min={0}
             max={maxPaid}
             field={{
              ...field,
              onChange: (value) => {
               const raw = value;
               if (raw === "") return field.onChange("");
               const val = Math.max(0, Math.min(Number(raw) || 0, maxPaid));
               field.onChange(val);
              },
             }}
             autoFocus={paidEditable}
             onBlur={() => setPaidEditable(false)}
             onSubmit={() => setPaidEditable(false)}
            />
           )}
          />
         ) : (
          <span onDoubleClick={() => setPaidEditable(true)}>
           {formatPrice(form.getValues("paid"))}
          </span>
         )}
        </TableCell>
       </TableRow>
      </TableBody>
      <TableFooter className="border-dashed border-primary">
       <TableRow>
        <TableCell className="text-muted-foreground">Due</TableCell>
        <TableCell className="font-bold text-lg text-right">
         {formatPrice(total - form.watch("paid"))}
        </TableCell>
       </TableRow>
      </TableFooter>
      {/* <div className="flex flex-col">
        <span className="font-bold">
         {formatPrice(form.getValues("totalAmount"))}
        </span>
        <span className="font-bold">{formatPrice(160)}</span>
       </div> */}
     </Table>
    </CustomForm>
   </Form>
  </div>
 );
};

export default OrderForm;
