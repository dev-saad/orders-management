import { supabase } from "../client";

export type CustomerType = {
 name: string;
 phone: string;
 address?: string;
};

export async function getCustomers() {
 const { data, error } = await supabase.from("customers").select("*");
 if (error) throw error;
 return data;
}

export async function addCustomer(customer: CustomerType) {
 const { data, error } = await supabase
  .from("customers")
  .insert([customer])
  .select()
  .single();
 if (error) {
  throw error;
 }
 return data;
}
