import { z } from "zod";
import { capitalize } from "../utils";

const VariantSchema = z.object({
 id: z.string().optional(),
 name: z
  .string()
  .min(1, "Variant name is required")
  .transform((name) => capitalize(name)),
 options: z.array(
  z.object({
   id: z.string().uuid().optional(),
   option_name: z
    .string()
    .min(1, "Variant option is required")
    .transform((option) => capitalize(option)),
   buying_price: z.coerce.number().min(0, "required"),
   selling_price: z.coerce.number().min(1, "required"),
   in_stock: z.coerce.number().optional(),
  })
 ),
});

export const NewProductSchema = z.object({
 name: z.string().min(1, "Your product name is required"),
 buying_price: z.coerce.number().min(1, "Buying price is required"),
 selling_price: z.coerce.number().min(1, "Selling price is required"),
 packaging_cost: z.coerce.number().min(1, "Packaging cost is required"),
 extra_cost: z.coerce.number().optional(),
 in_stock: z.coerce.number().optional(),
 variants: z
  .array(VariantSchema)
  .optional()
  .refine((variants) => {
   if (!variants) return true;
   const names = variants.map((v) => v.name.toLowerCase().trim());
   return new Set(names).size === names.length;
  }, "Variant names must be unique."),
});

export const ProductSchema = z.object({
 id: z.string().optional(),
 name: z.string().min(0, "Your product name is required"),
 buying_price: z.coerce.number().min(0, "Buying price is required"),
 selling_price: z.coerce.number().min(1, "Selling price is required"),
 packaging_cost: z.coerce.number().min(0, "Packaging cost is required"),
 extra_cost: z.coerce.number().optional(),
 in_stock: z.coerce.number().optional(),
 variants: z
  .array(VariantSchema)
  .optional()
  .refine((variants) => {
   if (!variants) return true;
   const names = variants.map((v) => v.name.toLowerCase().trim());
   return new Set(names).size === names.length;
  }, "Variant names must be unique."),
});
