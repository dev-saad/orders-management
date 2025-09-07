"use server";

import { CustomerFormType, CustomerRow } from "@/lib/types/customerTypes";
import { createClient } from "../../server";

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
