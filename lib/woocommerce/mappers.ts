// lib/woocommerce/mappers.ts
import { WooProduct, WooVariation } from "./schemas";

export type LocalProduct = {
 id?: string;
 name: string;
 buying_price: number; // you may default/compute
 selling_price: number;
 packaging_cost: number;
 extra_cost: number;
 in_stock: number;
 wp_product_id?: number | null;
 // add fields if you have more (sku, images, etc.)
};

export type LocalVariant = {
 id?: string;
 product_id?: string;
 name: string; // attribute name, e.g. "Size"
 option_name: string; // attribute option, e.g. "L"
 buying_price: number; // default to product price if not known
 selling_price: number;
 in_stock: number;
 wp_variant_id?: number | null;
};

const toNumber = (s?: string | null) => (s ? Number(s) : 0);

export function wooToLocalProduct(p: WooProduct): LocalProduct {
 const sp = toNumber(p.price ?? p.regular_price ?? p.sale_price);
 const stock = p.manage_stock ? p.stock_quantity ?? 0 : 0;
 return {
  name: p.name,
  buying_price: 0, // You decide your COGS separately
  selling_price: sp,
  packaging_cost: 0,
  extra_cost: 0,
  in_stock: stock,
  wp_product_id: p.id,
 };
}

export function wooVarToLocalVariants(
 p: WooProduct,
 vars: WooVariation[]
): LocalVariant[] {
 if (!vars?.length) return [];
 return vars.map((v) => {
  const price = toNumber(v.price ?? v.regular_price ?? v.sale_price);
  const firstAttr = v.attributes?.[0];
  return {
   name: firstAttr?.name ?? "Variant",
   option_name: firstAttr?.option ?? String(v.id),
   buying_price: 0,
   selling_price: price,
   in_stock: v.manage_stock ? v.stock_quantity ?? 0 : 0,
   wp_variant_id: v.id,
  };
 });
}

/** Local → Woo (create/update). Keep it simple for now. */
export function localToWooProduct(input: LocalProduct) {
 return {
  name: input.name,
  type: "simple",
  regular_price: String(input.selling_price),
  manage_stock: true,
  stock_quantity: input.in_stock,
 };
}
