"use server";

import { CustomerType } from "@/lib/types/customerTypes";
import { supabase } from "../../client";
import { createClient } from "../../server";

export const getCustomers = async ({
 dateRange = { from: "", to: "" },
 searchTerm = "",
 page = 1,
 pageSize = 40,
} = {}) => {
 const supabase = await createClient();

 const noPaging = page <= 0 || pageSize <= 0; // 👈 special case: fetch all
 const fromItem = (page - 1) * pageSize;
 const toItem = fromItem + pageSize - 1;

 let query = supabase
  .from("customers")
  .select("id, name, phone, address, city, created_at");

 if (searchTerm) {
  query = query.or(
   `name.ilike.%${searchTerm}%,city.ilike.%${searchTerm}%,address.ilike.%${searchTerm}%,phone.ilike.%${searchTerm}%`
  );
 }

 if (dateRange.from && dateRange.to) {
  query = query
   .gte("created_at", new Date(dateRange.from).toISOString())
   .lte("created_at", new Date(dateRange.to).toISOString());
 }

 // only apply range when paging
 if (!noPaging) {
  query = query.range(fromItem, toItem);
 }

 const { data, count, error } = await query;
 if (error) throw error;

 const total = count ?? data?.length ?? 0;
 const totalPages = noPaging ? 1 : Math.max(1, Math.ceil(total / pageSize));

 return { rows: data ?? [], total, totalPages };
};

export async function getCustomerIdByPhoneName(name: string, phone: string) {
 const supabase = await createClient();
 const { data, error } = await supabase
  .from("customers")
  .select("id")
  .eq("phone", phone)
  .eq("name", name)
  .single();

 if (error) throw error;
 return data;
}

export async function addCustomer(
 customer: Omit<CustomerType, "created_at" | "id">
) {
 const supabase = await createClient();

 const { data, error } = await supabase
  .from("customers")
  .insert([customer])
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
 customer: Omit<CustomerType, "created_at" | "id">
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

export async function verifyAddCustomer(
 customer: Omit<CustomerType, "created_at" | "id">
) {
 const supabase = await createClient();

 const { data, error } = await supabase
  .from("customers")
  .insert({ ...customer })
  .select()
  .single();

 if (error) {
  if (error.code === "P0001") {
   // Customer already exist
   return false; //exist;
  } else {
   throw new Error(error.message || "There seems to be problem");
  }
 }

 return data;
}

export const getCustomerByPhone = async (phone: string) => {
 const supabase = await createClient();

 const { data, error } = await supabase
  .from("customers")
  .select("id, name, phone, address, city, created_at")
  .eq("phone", phone)
  .single(); // returns single object instead of array

 if (error) throw error;
 return data;
};
export const getCustomerById = async (id: string) => {
 const { data, error } = await supabase
  .from("customers")
  .select("id, name, phone, address, city, created_at")
  .eq("id", id)
  .single(); // returns single object instead of array

 if (error) throw new Error();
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
