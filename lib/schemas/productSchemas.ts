import { z } from "zod";
import { capitalize } from "../utils";

const VariantSchema = z.object({
 name: z
  .string()
  .min(1, "Variant name is required")
  .transform((name) => capitalize(name)),
 options: z.array(
  z
   .string()
   .min(1, "Variant option is required")
   .transform((option) => capitalize(option))
 ),
});

export const NewProductSchema = z.object({
 name: z.string().min(1, "Your product name is required"),
 buyingPrice: z.string().min(1, "Buying price is required"),
 sellingPrice: z.string().min(1, "Selling price is required"),
 packagingCost: z.string().min(1, "Packaging cost is required"),
 extraCost: z.string().optional(),
 variants: z
  .array(VariantSchema)
  .optional()
  .refine((variants) => {
   if (!variants) return true;
   const names = variants.map((v) => v.name.toLowerCase().trim());
   return new Set(names).size === names.length;
  }, "Variant names must be unique."),
});
