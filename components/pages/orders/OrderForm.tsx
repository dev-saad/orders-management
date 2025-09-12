import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { Status } from "@/lib/enums/orderEnums";
import { OrderSchema } from "@/lib/schemas/orderSchemas";
import { upsertCustomer } from "@/lib/supabase/actions/server/customers";
import { upsertOrder } from "@/lib/supabase/actions/server/orders";

import { CustomerRow, CustomersType } from "@/lib/types/customerTypes";
import { OrderFormInput, OrderRow } from "@/lib/types/orderTypes";
import {
 ProductOptionType,
 ProductRow,
 ProductsType,
} from "@/lib/types/productTypes";

import { useRemoveParam } from "@/hooks/useRemoveParam";
import { cn, discountPercent } from "@/lib/utils";

import { City } from "@/app/api/cities/route";
import CityAreaFields from "@/components/global/CityAreaFields";
import NumberFlowPrice from "@/components/global/NumberFlowPrice";
import {
 Table,
 TableBody,
 TableCell,
 TableFooter,
 TableRow,
} from "@/components/ui/table";
import { statusOptions } from "@/lib/options";
import NumberFlow from "@number-flow/react";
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

 // Select/combobox lists
 const [customerList, setCustomerList] = useState<
  (CustomerRow & { label: string; value: string })[]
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
    variants: (item.variants as ProductRow["variants"]) || [],
   })) || [{ productId: "", quantity: 1 }],
   orderStatus: order?.status ?? Status.Processing,
   customerId: order?.customer.id ?? "",
   customerName: order?.customer.name ?? "",
   customerPhone: order?.customer.phone ?? "",
   customerAlternativePhone: order?.customer.alternative_phone ?? "",
   note: order?.note ?? "",
   customerAddress: order?.delivery_address ?? "",
   customerCity: order?.delivery_city ?? "",
   customerCityId: order?.delivery_city_id ?? undefined,
   customerArea: order?.delivery_area ?? undefined,
   customerAreaId: order?.delivery_area_id ?? undefined,
   deliveryCharge: order?.delivery_charge ?? 130,
   discount: order?.discount ?? 0,
   paid: order?.paid ?? 0,
  },
  mode: "onChange",
 });

 const { maxDiscount, maxPaid } = useOrderCaps(form);

 const { fields, append, remove } = useFieldArray({
  control: form.control,
  name: "products",
 });
 const subtotal = useWatch({ control: form.control, name: "subtotal" });

 useEffect(() => {
  if (subtotal >= 3000) {
   setDeliveryEditable(false);
   form.setValue("deliveryCharge", 0);
  } else {
   form.setValue("deliveryCharge", 130);
  }
  // eslint-disable-next-line react-hooks/exhaustive-deps
 }, [subtotal]);

 // Build pickers
 useEffect(() => {
  setProductList(
   products.map((p) => {
    const { disabled, disabledText } = productDisabledInfo(p);
    return {
     value: String(p.id),
     label: `${p.name}${
      !!p.alternative_name ? " / " + p.alternative_name : ""
     }`,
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
  if (!id || order?.status === "CANCELED" || order?.status === "RETURNED")
   return;

  setRestoreLines(
   // @ts-expect-error data is going perfectly
   order?.order_items.map((item) => ({
    id: item.id,
    productId: item.product.id,
    quantity: item.quantity,
    variants: item.variants,
    stocks: item.product.in_stock,
    totalAmount: item.total,
   }))
  );
  // eslint-disable-next-line react-hooks/exhaustive-deps
 }, [id]);

 //  const resetAreaData = () => {
 //   form.setValue("customerArea", "");
 //   form.setValue("customerAreaId", undefined);
 //  };

 const handleOrderSubmit = async (data: z.infer<typeof OrderSchema>) => {
  try {
   toast.loading(id ? "Updating order..." : "Placing order...", {
    id: "order",
   });

   const customer = await upsertCustomer({
    address: data.customerAddress,
    name: data.customerName,
    phone: data.customerPhone,
    alternative_phone: data.customerAlternativePhone ?? undefined,
    city: data.customerCity,
    city_id: Number(data.customerCityId),
    area: data.customerArea ?? "",
    area_id: data.customerAreaId ?? undefined,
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
    deliveryCityId: data.customerCityId,
    deliveryArea: data.customerArea ?? "",
    deliveryAreaId: data.customerAreaId ?? null,
    deliveryCharge: data.deliveryCharge ?? 0,
    discount: data.discount ?? 0,
    paid: data.paid,
    note: data.note,
    // totalAmount: form.getValues("totalAmount"), // include if your API accepts it
   });

   toast.success(
    id ? "Order updated successfully" : "Order placed successfully",
    { id: "order" }
   );
   if (id) {
    removeParam(["orderSheet", "id", "edit"]);
   }
   if (!id) {
    form.reset();
    form.setValue("customerName", "");
    form.setValue("customerAddress", "");
   }
   router.refresh();
  } catch (error) {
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
         onSelect={async ({ value }) => {
          const selectedCustomer = customerList.find((c) => c.value === value);
          if (selectedCustomer) {
           form.setValue("customerId", value);
           form.setValue("customerName", selectedCustomer.name);
           form.setValue("customerPhone", selectedCustomer.phone);
           form.setValue("customerAddress", selectedCustomer.address);
           form.setValue("customerCity", selectedCustomer.city);
           form.setValue("customerCityId", selectedCustomer.city_id);
           form.setValue("customerArea", selectedCustomer.area ?? "");
           form.setValue(
            "customerAreaId",
            selectedCustomer.area_id ?? undefined
           );
          }
         }}
         aria-invalid={!!form.formState.errors.customerName?.message}
         required
         modal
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
        required
       />
      )}
     />
     <FormField
      control={form.control}
      name="customerAlternativePhone"
      render={({ field }) => (
       <InputWithLabel
        label="Alternative phone"
        id="alternative-phone"
        placeholder="Customer Alternative phone number"
        field={field}
        type="tel"
        formType="form"
       />
      )}
     />
     <CityAreaFields
      form={form}
      cities={cities}
      cityName="customerCity"
      cityId="customerCityId"
      areaName="customerArea"
      areaId="customerAreaId"
      required={{ area: false }}
     />
     <div className="hidden @md:block"></div>
     <FormField
      control={form.control}
      name="customerAddress"
      render={({ field }) => (
       <InputWithLabel
        mainClass=""
        label="Address"
        id="address"
        type="textarea"
        field={field}
        formType="form"
        placeholder="Customer delivery address"
        required
       />
      )}
     />
     <FormField
      control={form.control}
      name="note"
      render={({ field }) => (
       <InputWithLabel
        mainClass=""
        label="Note"
        id="note"
        type="textarea"
        field={field}
        formType="form"
        placeholder="Customer note"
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
     <Table className="@md:col-span-2">
      <TableBody>
       <TableRow>
        <TableCell className="text-muted-foreground">Subtotal</TableCell>
        <TableCell className="text-base text-right">
         <NumberFlowPrice value={form.getValues("subtotal")} trailingZero />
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
            />
           )}
          />
         ) : (
          <span
           onDoubleClick={() =>
            !(subtotal >= 3000) && setDeliveryEditable(true)
           }>
           <NumberFlowPrice
            value={form.getValues("deliveryCharge")}
            trailingZero
           />
          </span>
         )}
        </TableCell>
       </TableRow>
       <TableRow className="border-b-primary border-dashed">
        <TableCell className="text-muted-foreground">
         Discount (
         <NumberFlow
          value={Number(
           discountPercent(
            form.watch("subtotal") ?? 0,
            form.watch("discount") ?? 0
           )
          )}
          suffix="%"
          format={{
           style: "decimal",
           minimumFractionDigits: 2,
           maximumFractionDigits: 2,
           roundingMode: "trunc",
           trailingZeroDisplay: "auto",
          }}
         />
         )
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
            />
           )}
          />
         ) : (
          <span onDoubleClick={() => setDiscountEditable(true)}>
           <NumberFlowPrice value={form.getValues("discount")} trailingZero />
          </span>
         )}
        </TableCell>
       </TableRow>
       <TableRow>
        <TableCell className="text-muted-foreground">Total</TableCell>
        <TableCell className="text-base text-right font-bold">
         <NumberFlowPrice value={total} trailingZero />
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
             id="set_paid"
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
            />
           )}
          />
         ) : (
          <span onDoubleClick={() => setPaidEditable(true)}>
           <NumberFlowPrice value={form.getValues("paid")} trailingZero />
          </span>
         )}
        </TableCell>
       </TableRow>
      </TableBody>
      <TableFooter className="border-dashed border-primary">
       <TableRow>
        <TableCell className="text-muted-foreground">Due</TableCell>
        <TableCell className="font-bold text-lg text-right">
         <NumberFlowPrice value={total - form.watch("paid")} trailingZero />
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
