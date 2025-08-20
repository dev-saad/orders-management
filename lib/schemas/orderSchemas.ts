import { isValidPhoneNumber } from "react-phone-number-input";
import { z } from "zod";
import { Status } from "../enums/orderEnums";
import { OrderRow } from "../types/orderTypes";

export const ProductsSchema = z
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
    .optional(), // when product has no variant, this is undefined
  }),
  { message: "At least one product must be selected" }
 )
 .superRefine((products, ctx) => {
  // 1) Require variant selection when variants exist
  products.forEach((product, idx) => {
   if (product.variants?.length) {
    product.variants.forEach((v, vIndex) => {
     if (!v.option_value) {
      ctx.addIssue({
       code: z.ZodIssueCode.custom,
       message: `Please select a ${v.name?.toLowerCase() || "option"}.`,
       path: [idx, "variants", vIndex, "option_value"],
      });
     }
    });
   }
  });

  // 2) Duplicate rule
  const seenNoVariant = new Map<string, number>(); // productId -> first idx
  const seenWithVariant = new Map<string, Set<string>>(); // productId -> set of option_value UUIDs

  products.forEach((product, idx) => {
   const hasVariants = !!product.variants?.length;

   if (!hasVariants) {
    // No variants: disallow duplicate productId
    const pid = product.productId;
    if (seenNoVariant.has(pid)) {
     ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "This product is already added.",
      path: [idx, "productId"],
     });
    } else {
     seenNoVariant.set(pid, idx);
    }
    return;
   }

   // With variants (single group for ordering):
   // use the first variant's option_value (UUID) as the uniqueness key
   const firstOption = product.variants && product?.variants[0]?.option_value;
   if (!firstOption) {
    // selection error is handled above; skip duplicate check here
    return;
   }

   const pid = product.productId;
   let set = seenWithVariant.get(pid);
   if (!set) {
    set = new Set<string>();
    seenWithVariant.set(pid, set);
   }

   if (set.has(firstOption)) {
    ctx.addIssue({
     code: z.ZodIssueCode.custom,
     message: "This variant option is already added for this product.",
     path: [idx, "variants", 0, "option_value"],
    });
   } else {
    set.add(firstOption);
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
 orderStatus: z.string() as z.ZodType<OrderRow["status"]>,
 products: ProductsSchema,
});
