"use server";

import {
 CustomerFormType,
 CustomerRow,
 CustomersType,
} from "@/lib/types/customerTypes";
import { DateRange } from "react-day-picker";
import { createClient } from "../../server";

export async function getCustomers(args: {
 page?: number;
 pageSize?: number;
 searchTerm?: string;
 dateRange?: DateRange;
 noPaging: true;
 toBeFetchData?: string;
 user?: string;
}): Promise<CustomersType>;

export async function getCustomers(args: {
 page?: number;
 pageSize?: number;
 searchTerm?: string;
 dateRange?: DateRange;
 noPaging?: false | undefined;
 toBeFetchData?: string;
 user?: string;
}): Promise<{ rows: CustomersType; total: number; totalPages: number }>;

export async function getCustomers({
 searchTerm = "",
 dateRange = { from: undefined, to: undefined },
 page = 1,
 pageSize = 12,
 toBeFetchData,
 user,
 noPaging,
}: {
 searchTerm?: string;
 dateRange?: DateRange;
 page?: number;
 pageSize?: number;
 toBeFetchData?: string;
 user?: string;
 noPaging?: boolean;
}) {
 const supabase = await createClient();

 // Decide noPaging from raw values
 const rawPage = Number(page);
 const rawPageSize = Number(pageSize);

 // Clamp only when paging
 const pageN = noPaging ? 1 : Math.max(1, rawPage || 1);
 const pageSizeN = noPaging
  ? 12
  : Math.max(1, Math.min(1000, rawPageSize || 12));

 const fromItem = (pageN - 1) * pageSizeN;
 const toItem = fromItem + pageSizeN - 1;

 let query = supabase
  .from("customers")
  .select(toBeFetchData || "*")
  .order("created_at", { ascending: false });

 const term = (searchTerm ?? "").trim();
 if (term.length > 0) {
  query = query.or(
   `name.ilike.%${term}%,city.ilike.%${term}%,address.ilike.%${term}%,phone.ilike.%${term}%`
  );
 }

 if (dateRange?.from) {
  query = query.gte("created_at", new Date(dateRange.from).toISOString());
 }
 if (dateRange?.to) {
  query = query.lte("created_at", new Date(dateRange.to).toISOString());
 }

 if (!noPaging) {
  query = query.range(fromItem, toItem); // inclusive
 }

 if (!!user) {
  query = query.eq("user_id", user);
 }

 const { data, count, error } = await query;
 if (error) {
  new Error(error.message);
  return {
   rows: [],
   total: 0,
   totalPages: 1,
  };
 }

 const total = typeof count === "number" ? count : data?.length ?? 0;
 const totalPages = noPaging ? 1 : Math.max(1, Math.ceil(total / pageSizeN));

 if (noPaging) {
  return (data ?? []) as unknown as CustomersType;
 } else {
  return { rows: (data ?? []) as unknown as CustomersType, total, totalPages };
 }
}

export async function getCustomerById(id: string) {
 const supabase = await createClient();

 const { data, error } = await supabase
  .from("customers")
  .select("*")
  .eq("id", id)
  .single();

 if (error) throw error;
 return data as unknown as CustomerRow;
}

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
 customer: Omit<CustomerRow, "created_at" | "id">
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
 customer: Omit<CustomerFormType, "id">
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

export const deleteCustomers = async (ids: string[]) => {
 const supabase = await createClient();
 const { data, error } = await supabase
  .from("customers")
  .delete()
  .in("id", ids);

 if (error) throw error;
 return data;
};
