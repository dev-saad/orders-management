"use server";

import { createClient } from "../server";
import { getUser } from "./user";

export type CustomerType = {
 name: string;
 phone: string;
 address: string;
 city: string;
};

export async function getCustomers() {
 const user = await getUser();
 if (!user) throw new Error("User not authenticated");
 const supabase = await createClient();
 const { data, error } = await supabase
  .from("customers")
  .select("*")
  .eq("user_id", user.id)
  .order("name", { ascending: true });
 if (error) throw error;
 return data;
}

export async function addCustomer(customer: CustomerType) {
 const user = await getUser();
 if (!user) throw new Error("User not authenticated");

 const supabase = await createClient();

 const { data, error } = await supabase
  .from("customers")
  .insert([{ ...customer, user_id: user.id }])
  .select()
  .single();

 if (error) throw error;
 return data;
}

export const getCustomerByPhone = async (phone: string) => {
 const user = await getUser();
 if (!user) throw new Error("User not authenticated");

 const supabase = await createClient();

 const { data, error } = await supabase
  .from("customers")
  .select("*")
  .eq("user_id", user.id)
  .eq("phone", Number(phone))
  .single(); // returns single object instead of array

 if (error) throw error;
 return data;
};
