// lib/woocommerce/schemas.ts
import { z } from "zod";

export const WooImage = z.object({
 id: z.number(),
 src: z.string().url(),
 name: z.string().nullable(),
 alt: z.string().nullable(),
});
export type WooImage = z.infer<typeof WooImage>;

export const WooCategory = z.object({
 id: z.number(),
 name: z.string(),
 slug: z.string(),
 parent: z.number(),
});
export type WooCategory = z.infer<typeof WooCategory>;

export const WooVariation = z.object({
 id: z.number(),
 sku: z.string().nullable().optional(),
 price: z.string().optional(), // Woo uses string numbers
 regular_price: z.string().default("0").optional(),
 sale_price: z.string().default("0").optional(),
 stock_quantity: z.number().nullable().optional(),
 manage_stock: z.boolean().optional(),
 attributes: z
  .array(
   z.object({
    id: z.number().optional(),
    name: z.string(),
    option: z.string().optional(),
   })
  )
  .optional(),
});
export type WooVariation = z.infer<typeof WooVariation>;

export const WooProduct = z.object({
 id: z.number(),
 name: z.string(),
 type: z.enum(["simple", "variable", "grouped", "external"]),
 sku: z.string().nullable().optional(),
 price: z.string().optional(),
 regular_price: z.string().optional(),
 sale_price: z.string().optional(),
 stock_quantity: z.number().nullable().optional(),
 manage_stock: z.boolean().optional(),
 images: z.array(WooImage).optional(),
 attributes: z
  .array(
   z.object({ id: z.number(), name: z.string(), options: z.array(z.string()) })
  )
  .optional(),
 variations: z.array(z.number()).optional(), // id list for variable products
 /** 🔥 Woo sends categories on the product payload */
 categories: z
  .array(z.object({ id: z.number(), name: z.string(), slug: z.string() }))
  .optional(),
 date_modified_gmt: z.string().optional(),
});
export type WooProduct = z.infer<typeof WooProduct>;

export const WooWebhookEnvelope = z.object({
 id: z.number().optional(),
 action: z.string().optional(), // e.g., "product.created"
});
export type WooWebhookEnvelope = z.infer<typeof WooWebhookEnvelope>;
