"use server";

import { createClient } from "../server";

export type CustomerType = {
 id?: string;
 name: string;
 phone: string;
 address: string;
 city: string;
};

export async function getCustomers() {
 const supabase = await createClient();
 const { data, error } = await supabase
  .from("customers")
  .select("*")
  .order("name", { ascending: true });
 if (error) throw error;
 return data;
}

export async function addCustomer(customer: CustomerType) {
 const supabase = await createClient();

 const { data, error } = await supabase
  .from("customers")
  .insert([customer])
  .select()
  .single();

 if (error) throw error;
 return data;
}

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
