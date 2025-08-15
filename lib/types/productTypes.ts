export type ProductType = {
 id: string;
 name: string;
 buying_price?: string;
 selling_price?: string;
 packaging_cost: string;
 in_stock?: string;
 profit: string;
 extra_cost?: string | undefined;
 variants?: ProductVariantGroup[];
};

export type VariantOption = {
 id?: string;
 option_name: string;
 buying_price: string;
 selling_price: string;
 // buying_price_delta?: string;
 // selling_price_delta?: string;
 in_stock?: string;
};

export type ProductVariantGroup = {
 name: string;
 options: VariantOption[];
};
