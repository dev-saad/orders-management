import { useRemoveParam } from "@/hooks/useRemoveParam";
import { Status } from "@/lib/enums/orderEnums";
import { statusOptions } from "@/lib/options";
import { EditOrderSchema } from "@/lib/schemas/orderSchemas";
// Bring in the list of supported cities and the combobox component so we can
// allow editing of customer details in the edit order form. Reusing the
// same inputs/components as the new order form helps maintain a consistent
// user experience.
import { cities } from "@/lib/config";
import {
 getOrderById,
 updateOrder,
} from "@/lib/supabase/actions/server/orders";
import CustomCombobox from "../../global/CustomCombobox";
// OrderFormEdit is no longer used since we synchronise directly with the
// unified order schema. Removed unused type.
import { CustomersType, CustomerType } from "@/lib/types/customerTypes";
import { ProductsType, ProductType } from "@/lib/types/productTypes";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import CustomForm from "../../global/CustomForm";
import InputWithLabel from "../../global/InputWithLabel";
import { Button } from "../../ui/button";
import { Form, FormField } from "../../ui/form";
import { Separator } from "../../ui/separator";
import OrderItem from "./OrderItem";
import { productDisabledInfo } from "./hooks";

// The edit form directly relies on the unified order schema now, so we
// no longer need to extend it with additional fields. All customer
// properties are already present on the schema.
// Note: We intentionally avoid defining a separate EditOrderFormValues
// type here because z.infer<typeof EditOrderSchema> already reflects the
// full shape of the order form.

const EditOrderForm = ({
 products,
 customers,
}: {
 products: ProductsType;
 customers: CustomersType;
}) => {
 const searchParams = useSearchParams();
 // We no longer store default values outside of react-hook-form. Once the
 // order is fetched we synchronise its fields directly into the form
 // state via setValue, so there is no need for a separate piece of state.
 const OrderId = searchParams.has("editOrderSheet") && searchParams.get("id");
 const router = useRouter();
 const removeParam = useRemoveParam();
 const [customerList, setCustomerList] = useState<
  (CustomerType & { label: string; value: string })[]
 >([]);

 const form = useForm<z.infer<typeof EditOrderSchema>>({
  resolver: zodResolver(EditOrderSchema),
  defaultValues: {
   id: OrderId || "",
   products: [
    { id: undefined, productId: "", quantity: 1, variants: undefined },
   ],
   orderStatus: Status.Processing,
   // initialise all customer-related fields to an empty string so they are
   // controlled inputs. These will be populated when the order data is
   // fetched from the server.
   customerName: "",
   customerPhone: "",
   customerAddress: "",
   customerCity: "",
   customerId: "",
  },
  mode: "onChange",
 });
 const { fields, append, remove } = useFieldArray({
  control: form.control,
  name: "products",
 });
 const [productList, setProductList] = useState<
  {
   label: string;
   value: string;
   disabled?: boolean;
   disabledText?: string;
  }[]
 >([]);

 useEffect(() => {
  if (!OrderId) {
   removeParam(["editOrderSheet", "id"]);
   return;
  }

  try {
   (async () => {
    await getOrderById(OrderId).then((response) => {
     form.setValue("id", response.id);
     form.setValue("customerId", response.customer.id);
     form.setValue("customerName", response.customer.name);
     form.setValue("customerPhone", response.customer.phone);
     form.setValue("customerAddress", response.customer.address);
     form.setValue("customerCity", response.customer.city);
     form.setValue(
      "products",
      response.order_items.map((item) => ({
       id: item.id,
       productId: item.product?.id,
       quantity: item.quantity,
       variants: item.variants as ProductType["variants"],
      }))
     );
     form.setValue("orderStatus", response.status);
    });
   })();
  } catch (error) {
   removeParam(["editOrderSheet", "id"]);
   toast.error(
    error instanceof Error ? error.message : "Failed to fetch order data"
   );
  }
  // eslint-disable-next-line react-hooks/exhaustive-deps
 }, [OrderId]);

 useEffect(() => {
  setProductList(
   products.map((product) => {
    const { disabled, disabledText } = productDisabledInfo(product);
    return {
     value: String(product.id),
     label: product.name,
     disabled,
     disabledText, // CustomCombobox / Select can show this beside the label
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
 }, [products, customers]);

 const handleUpdateOrder = async (data: z.infer<typeof EditOrderSchema>) => {
  try {
   toast.loading("Updating order...", { id: "update-order" });
   if (!data.id || !data.customerId) return;
   await updateOrder(data.id, {
    status: data.orderStatus,
    products: data.products,
    customerId: data.customerId,
    deliveryAddress: data.customerAddress,
    deliveryCity: data.customerCity,
   });
   toast.success("Order updated successfully", { id: "update-order" });
   removeParam(["editOrderSheet", "id"]);
   router.refresh();
  } catch (error) {
   toast.error(error instanceof Error && error.message, { id: "update-order" });
  }
 };
 return (
  <Form {...form}>
   <CustomForm
    type="sheet"
    submitBtnName="Update order"
    loading={form.formState.isSubmitting}
    onSubmit={form.handleSubmit(handleUpdateOrder)}>
    {/* Editable customer information. Each field is registered with the form
        via FormField to ensure react-hook-form tracks its value and validation.
        We reuse the same InputWithLabel and CustomCombobox components as the
        new order form to keep the UI consistent. */}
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
       placeholder="Order status"
       mainClass="@md:col-span-2"
       optionStyle="badge"
       options={statusOptions}
       required
      />
     )}
    />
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
 );
};

export default EditOrderForm;
