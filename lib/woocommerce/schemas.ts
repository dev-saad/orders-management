// lib/woocommerce/schemas.ts
import { z } from "zod";

export const WooImage = z.object({
 id: z.number(),
 src: z.string().url(),
 name: z.string().nullable(),
 alt: z.string().nullable(),
});
export type WooImage = z.infer<typeof WooImage>;

export const WooVariation = z.object({
 id: z.number(),
 sku: z.string().nullable(),
 price: z.string(), // Woo uses string numbers
 regular_price: z.string().nullable(),
 sale_price: z.string().nullable(),
 stock_quantity: z.number().nullable(),
 manage_stock: z.boolean().optional(),
 attributes: z
  .array(
   z.object({
    id: z.number(),
    name: z.string(),
    option: z.string(),
   })
  )
  .optional(),
});
export type WooVariation = z.infer<typeof WooVariation>;

export const WooProduct = z.object({
 id: z.number(),
 name: z.string(),
 type: z.enum(["simple", "variable", "grouped", "external"]),
 sku: z.string().nullable(),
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
 variations: z.array(z.number()).optional(), // only IDs here; we fetch details
 date_modified_gmt: z.string(),
});
export type WooProduct = z.infer<typeof WooProduct>;

export const WooWebhookEnvelope = z.object({
 // Woo sends JSON body; we don’t rely on headers except for signature
 id: z.number().optional(),
 action: z.string().optional(), // e.g., "product.created"
});
export type WooWebhookEnvelope = z.infer<typeof WooWebhookEnvelope>;
