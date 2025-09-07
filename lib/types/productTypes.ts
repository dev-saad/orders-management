import { z } from "zod";
import { ProductSchema } from "../schemas/productSchemas";
import { Database } from "./database";

export type VariantOption = {
 name: string;
 option_name: string;
 option_value: string;
 // buying_price_delta?: string;
 // selling_price_delta?: string;
};

export type ProductVariantGroup = {
 name: string;
 options: VariantOption[];
};

export type ProductOptionType = {
 label: string;
 value: string;
 disabled?: boolean;
 disabledText?: string;
};

export type ProductsType = (Database["public"]["Tables"]["products"]["Row"] & {
 variants: ({ name: string } & {
  options: Database["public"]["Tables"]["product_variants"]["Row"][];
 })[];
})[];
export type ProductRow = ProductsType[number];

// export type ProductsType = Awaited<ReturnType<typeof getProducts>>["rows"];
export type ProductsApiStructured = {
 rows: ProductsType;
 total: number;
 totalPages: number;
};
export type ProductFormInput = z.infer<typeof ProductSchema>;

export type CategoryType = Database["public"]["Tables"]["categories"]["Row"];
