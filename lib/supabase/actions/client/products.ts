// lib/api/products.ts
import { apiGet } from "@/lib/api/base";
import {
 CategoryType,
 ProductRow,
 ProductsApiStructured,
 ProductsType,
} from "@/lib/types/productTypes";
import { DateRange } from "react-day-picker";

export async function fetchProducts(opts: {
 page?: number;
 pageSize?: number;
 searchTerm?: string;
 dateRange?: DateRange;
 category?: string; // slug or uuid
}) {
 return apiGet<ProductsApiStructured>("/api/products", {
  params: {
   ...opts,
   dateFrom: opts.dateRange?.from,
   dateTo: opts.dateRange?.to,
  },
 });
}

export async function fetchAllProducts(opts?: {
 dateRange?: DateRange;
 data?: string;
}) {
 return apiGet<ProductsType>("/api/products/all", {
  params: {
   ...opts,
   dateFrom: opts?.dateRange?.from,
   dateTo: opts?.dateRange?.to,
  },
 });
}

export async function fetchProductById(id: string) {
 return apiGet<ProductRow>(`/api/products/${id}`);
}

export async function fetchCategories() {
 return apiGet<CategoryType[]>("/api/categories");
}
