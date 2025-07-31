"use server";

import { IdType } from "@/lib/types";
import { CustomerType } from "@/lib/types/customerTypes";
import { supabase } from "../../client";
import { createClient } from "../../server";

export const getCustomers = async ({
 dateRange = { from: "", to: "" },
 searchTerm = "",
} = {}) => {
 const supabase = await createClient();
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
   .gte("created_at", dateRange.from)
   .lte("created_at", dateRange.to);
 }

 const { data, error } = await query.order("created_at", { ascending: true });
 if (error) throw error;
 return data;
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
 console.log("getCustomerById called with:", id);

 const { data, error } = await supabase
  .from("customers")
  .select("id, name, phone, address, city, created_at")
  .eq("id", id)
  .single(); // returns single object instead of array

 if (error) throw new Error();
 return data;
};

export const deleteCustomers = async (ids: IdType[]) => {
 const supabase = await createClient();
 const { data, error } = await supabase
  .from("customers")
  .delete()
  .in("id", ids);

 if (error) throw error;
 return data;
};
