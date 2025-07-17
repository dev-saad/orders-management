"use server";

import { CustomerType } from "@/lib/types/customerTypes";
import { createClient } from "../server";

export async function getCustomers() {
 const supabase = await createClient();
 const { data, error } = await supabase
  .from("customers")
  .select("*")
  .order("name", { ascending: true });

 if (error) throw error;
 return data;
}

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

export async function addCustomer(customer: Omit<CustomerType, "created_at">) {
 const supabase = await createClient();

 const { data, error } = await supabase
  .from("customers")
  .insert([customer])
  .select()
  .single();

 if (error) throw new Error(error.message || "There seems to be problem");
 return data;
}

export async function verifyAddCustomer(
 customer: Omit<CustomerType, "created_at">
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

// export async function upsertCustomer(customer: CustomerType) {
//  const supabase = await createClient();

//  const { data, error } = await supabase
//   .from("customers")
//   .upsert({ ...customer }, { onConflict: "name", ignoreDuplicates: true })
//   .select();

//  if (error) throw error;
//  return data;
// }

export const getCustomerByPhone = async (phone: string) => {
 const supabase = await createClient();

 const { data, error } = await supabase
  .from("customers")
  .select("*")
  .eq("phone", phone)
  .single(); // returns single object instead of array

 if (error) throw error;
 return data;
};
