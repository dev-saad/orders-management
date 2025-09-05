"use server";

import { CustomerRow, CustomerType } from "@/lib/types/customerTypes";
import { createClient } from "../../server";

const customerData =
 "id, name, phone, alternative_phone, address, city, city_id, area, area_id, created_at";

export const getCustomers = async ({
 dateRange = { from: "", to: "" },
 searchTerm = "",
 page = 1,
 pageSize = 40,
}: {
 dateRange?: { from?: string; to?: string };
 searchTerm?: string;
 page?: number;
 pageSize?: number;
} = {}) => {
 const supabase = await createClient();

 // Decide noPaging from raw values first
 const rawPage = Number(page);
 const rawPageSize = Number(pageSize);
 const noPaging = rawPage <= 0 || rawPageSize <= 0;

 // Clamp only when paging is on
 const pageN = noPaging ? 1 : Math.max(1, rawPage || 1);
 const pageSizeN = noPaging
  ? 40
  : Math.max(1, Math.min(1000, rawPageSize || 40));

 const fromItem = (pageN - 1) * pageSizeN;
 const toItem = fromItem + pageSizeN - 1;

 // Base select + fast planner count + stable ordering
 let query = supabase
  .from("customers")
  .select(customerData, { count: "planned" })
  .order("created_at", { ascending: false, nullsFirst: false })
  .order("id", { ascending: false });

 // Search only when there is a non-empty term
 const term = (searchTerm ?? "").trim();
 if (term.length > 0) {
  query = query.or(
   `name.ilike.%${term}%,city.ilike.%${term}%,address.ilike.%${term}%,phone.ilike.%${term}%`
  );
 }

 // Date bounds independently
 if (dateRange?.from) {
  query = query.gte("created_at", new Date(dateRange.from).toISOString());
 }
 if (dateRange?.to) {
  query = query.lte("created_at", new Date(dateRange.to).toISOString());
 }

 // Apply range only when paging
 if (!noPaging) {
  query = query.range(fromItem, toItem); // inclusive
 }

 const { data, count, error } = await query;
 if (error) throw error;

 const total = typeof count === "number" ? count : data?.length ?? 0;
 const totalPages = noPaging ? 1 : Math.max(1, Math.ceil(total / pageSizeN));

 return { rows: data ?? [], total, totalPages };
};

export async function addCustomer(customer: CustomerRow) {
 const supabase = await createClient();

 const { data, error } = await supabase
  .from("customers")
  .insert(customer)
  .select()
  .single();

 if (error) throw new Error(error.message || "There seems to be problem");
 return data;
}

export async function updateCustomer(
 id: string,
 customer: Omit<CustomerType, "created_at" | "id">
) {
 const supabase = await createClient();

 const { data, error } = await supabase
  .from("customers")
  .update(customer)
  .eq("id", id)
  .select();

 if (error) throw new Error(error.message || "There seems to be problem");
 return data;
}

export const upsertCustomer = async (
 customer: Omit<CustomerRow, "created_at" | "id">
) => {
 const supabase = await createClient();

 const { data, error } = await supabase
  .from("customers")
  .upsert(customer, { onConflict: "phone" })
  .select()
  .single();

 if (error) throw new Error(error.message || "There seems to a bug 🪲");
 return data;
};

export const getCustomerById = async (id: string) => {
 const supabase = await createClient();

 const { data, error } = await supabase
  .from("customers")
  .select(customerData)
  .eq("id", id)
  .single(); // returns single object instead of array

 if (error) throw new Error(error.message || "There is something wrong");
 return data;
};

export const deleteCustomers = async (ids: string[]) => {
 const supabase = await createClient();
 const { data, error } = await supabase
  .from("customers")
  .delete()
  .in("id", ids);

 if (error) throw error;
 return data;
};
