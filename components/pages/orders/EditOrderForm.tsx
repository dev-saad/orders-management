import { useRemoveParam } from "@/hooks/useRemoveParam";
import { Status } from "@/lib/enums/orderEnums";
import { statusOptions } from "@/lib/options";
import { EditOrderSchema } from "@/lib/schemas/orderSchemas";
import {
 getOrderById,
 updateOrder,
} from "@/lib/supabase/actions/server/orders";
import { ProductType } from "@/lib/types/productTypes";
import { cn } from "@/lib/utils";
import { zodResolver } from "@hookform/resolvers/zod";
import { randomUUID } from "crypto";
import { Trash2 } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import CustomCombobox from "../../global/CustomCombobox";
import CustomForm from "../../global/CustomForm";
import InputWithLabel from "../../global/InputWithLabel";
import { Button } from "../../ui/button";
import { Card, CardAction, CardContent, CardFooter } from "../../ui/card";
import { Form, FormField } from "../../ui/form";
import { Separator } from "../../ui/separator";

type EditOrderFormValues = z.infer<typeof EditOrderSchema> & {
 customerName: string;
 customerPhone: string;
 customerAddress: string;
 customerCity: string;
};

const EditOrderForm = ({ products }: { products: ProductType[] }) => {
 const searchParams = useSearchParams();
 const [defaultOrderValues, setDefaultOrderValues] =
  useState<EditOrderFormValues | null>(null);
 const OrderId = searchParams.has("editOrderSheet") && searchParams.get("id");
 const router = useRouter();
 const removeParam = useRemoveParam();

 const form = useForm<z.infer<typeof EditOrderSchema>>({
  resolver: zodResolver(EditOrderSchema),
  defaultValues: {
   id: OrderId || "",
   products: [{ id: undefined, productId: "", quantity: 1, variants: [] }],
   orderStatus: Status.Processing,
  },
  mode: "onChange",
 });
 const {
  fields: productFields,
  append: appendProduct,
  remove: removeProduct,
 } = useFieldArray({
  control: form.control,
  name: "products",
 });
 const [productList, setProductList] = useState<
  { label: string; value: string }[]
 >([]);

 useEffect(() => {
  if (!OrderId) {
   removeParam(["editOrderSheet", "id"]);
   return;
  }

  try {
   (async () => {
    await getOrderById(OrderId).then((response) => {
     const values = {
      id: OrderId || "",
      customerName: response.customer.name,
      customerPhone: String(response.customer.phone),
      customerAddress: response.delivery_address,
      customerCity: response.delivery_city,
      products: response.order_items.map((item) => ({
       id: item.id,
       productId: String(item.product?.id),
       quantity: item.quantity,
       variants: item.variants ?? [],
      })),
      orderStatus: response.status,
     };
     form.setValue("products", values.products);
     form.setValue("orderStatus", values.orderStatus);
     setDefaultOrderValues(values);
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
 }, [products]);

 const handleUpdateOrder = async (data: z.infer<typeof EditOrderSchema>) => {
  try {
   toast.loading("Updating order...", { id: "update-order" });
   await updateOrder(data.id, {
    status: data.orderStatus,
    products: data.products,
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
    <InputWithLabel
     id="customer-name"
     label="Customer name"
     defaultValue={defaultOrderValues?.customerName}
     disabled
     required
    />
    <InputWithLabel
     id="customer-phone"
     label="Customer phone"
     defaultValue={defaultOrderValues?.customerPhone}
     disabled
     required
    />
    <InputWithLabel
     id="customer-address"
     label="Customer address"
     defaultValue={defaultOrderValues?.customerAddress}
     disabled
     required
    />
    <InputWithLabel
     id="customer-city"
     label="Customer city"
     defaultValue={defaultOrderValues?.customerCity}
     disabled
     required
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
    {productFields.map((field, index) => {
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
           if (productFields.length <= 1) {
            toast.error("You must have at least one product.");
            return;
           }
           removeProduct(index);
          }}
          disabled={productFields.length <= 1}>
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
     onClick={() => appendProduct({ productId: "", quantity: 1 })}>
     Add another product
     <span className="ml-2">+</span>
    </Button>
   </CustomForm>
  </Form>
 );
};

export default EditOrderForm;
