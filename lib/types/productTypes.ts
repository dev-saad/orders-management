export type ProductType = {
 id: string;
 name: string;
 buyingPrice: string;
 sellingPrice: string;
 packagingCost: string;
 profit: string;
 extraCost?: string | undefined;
 variants?: { name: string; options: string[] }[];
};
