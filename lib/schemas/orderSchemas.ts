import { isValidPhoneNumber } from "react-phone-number-input";
import { z } from "zod";
import { Status } from "../enums/orderEnums";

const ProductsSchema = z
 .array(
  z.object({
   id: z.string().optional(), // For edit order, this will be the order item ID
   productId: z
    .string({ message: "A product must be selected" })
    .min(1, { message: "A product must be selected" }),
   quantity: z.number().min(1, { message: "Quantity must be at least 1" }),
   variants: z
    .array(
     z.object({
      name: z.string().optional(),
      option_name: z.string().optional(),
      option_value: z.string().optional(),
     })
    )
    .optional(), // { [variantName]: selectedOption }
  }),
  { message: "At least one product must be selected" }
 )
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
     product.variants.some((v) => !v.option_value)
    ) {
     product.variants?.some(
      (v, vIndex) =>
       !v.option_value &&
       ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Please select a ${v.name?.toLowerCase() || "option"}.`,
        path: [idx, `variants[${vIndex}].value`],
       })
     );
    }
   }
  });
 });

export const NewOrderSchema = z.object({
 products: ProductsSchema,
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

export const EditOrderSchema = z.object({
 id: z.string().min(1, "Order ID is required"),
 orderStatus: z.nativeEnum(Status),
 products: ProductsSchema,
});
