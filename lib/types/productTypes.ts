import { z } from "zod";
import { ProductSchema } from "../schemas/productSchemas";
import {
 getCategories,
 getProducts,
} from "../supabase/actions/server/products";

export type ProductType = {
 id: string;
 name: string;
 buying_price?: string;
 selling_price?: string;
 packaging_cost: string;
 in_stock?: string;
 extra_cost?: string | undefined;
 profit: string;
 variants?: ProductVariantGroup[];
};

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

export type ProductsType = Awaited<ReturnType<typeof getProducts>>["rows"];
export type ProductsApiStructured = Awaited<ReturnType<typeof getProducts>>;
export type ProductRow = ProductsType[number];
export type ProductFormInput = z.infer<typeof ProductSchema>;

export type CategoriesType = Awaited<ReturnType<typeof getCategories>>;
