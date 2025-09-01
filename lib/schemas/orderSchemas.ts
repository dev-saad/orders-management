import { isValidPhoneNumber } from "react-phone-number-input";
import { z } from "zod";
import { OrderRow } from "../types/orderTypes";

export const ProductsSchema = z
 .array(
  z.object({
   id: z.string().optional(), // For edit order, this will be the order item ID
   productId: z
    .string({ message: "A product must be selected" })
    .min(1, { message: "A product must be selected" }),
   quantity: z.coerce
    .number()
    .int()
    .min(1, { message: "Quantity must be at least 1" }),
   stocks: z.coerce.number().optional(),
   totalAmount: z.coerce.number().optional(),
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

/**
 * A unified schema describing both new and existing orders.
 * It contains all the fields necessary to create a new order
 * as well as update an existing one.
 *
 * - `id` is optional because a new order won't have an ID until persisted.
 * - `customerId` is optional for the same reason.
 * - Customer details (name, phone, address, city) are always required to
 *   ensure the order remains well defined regardless of whether it's new or existing.
 * - `orderStatus` uses the type of OrderRow["status"] to remain type safe.
 */
export const OrderSchema = z
 .object({
  id: z.string().optional(),
  products: ProductsSchema,
  customerId: z.string().optional(),
  customerName: z
   .string({ message: "Customer name is required" })
   .min(1, "Customer name is required"),
  customerPhone: z
   .string({ message: "Phone number is required" })
   .trim()
   .refine(isValidPhoneNumber, "Invalid phone number"),
  customerAlternativePhone: z
   .string()
   .trim()
   .optional()
   .refine((v) => !v || isValidPhoneNumber(v), "Invalid phone number"),
  customerAddress: z
   .string({ message: "Customer Address is required" })
   .min(1, "Customer Address is required"),
  note: z.string().optional(),
  customerCity: z
   .string({ message: "Customer City is required" })
   .min(1, "Customer City is required"),
  customerCityId: z.coerce
   .number({ message: "Customer City is required" })
   .min(1, "Customer City is required"),
  customerArea: z.string().optional(),
  customerAreaId: z.coerce.number().optional(),
  orderStatus: z.string() as z.ZodType<OrderRow["status"]>,
  subtotal: z.coerce.number().min(0),
  deliveryCharge: z.coerce.number().min(0),
  discount: z.coerce.number().min(0),
  paid: z.coerce.number().min(0),
 })
 .superRefine((data, ctx) => {
  const subtotal = Number(data.subtotal ?? 0);
  const delivery = Number(data.deliveryCharge ?? 0);
  const discount = Number(data.discount ?? 0);
  const paid = Number(data.paid ?? 0);

  // 1) Discount cannot exceed subtotal
  if (discount > subtotal) {
   ctx.addIssue({
    code: z.ZodIssueCode.custom,
    message: `Max (${subtotal}).`,
    path: ["discount"],
   });
  }

  // 2) Paid cannot exceed total after discount
  const maxPayable = Math.max(0, subtotal - discount + delivery);
  if (paid > maxPayable) {
   ctx.addIssue({
    code: z.ZodIssueCode.custom,
    message: `Max (${maxPayable}).`,
    path: ["paid"],
   });
  }
 });

// Re-export aliases for backwards compatibility. Both the new order
// form and the edit order form rely on these names. Assigning them to
// the unified `OrderSchema` means both forms validate against the same
// structure while keeping existing imports intact.
