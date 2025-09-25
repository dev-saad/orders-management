// lib/supabase/actions/client/customers.ts
import { CustomerRow } from "@/lib/types/customerTypes";
import { supabase } from "../../client";

export async function getCustomerById(id: string) {
 const { data, error } = await supabase
  .from("customers")
  .select("*")
  .eq("id", id)
  .single();

 if (error) throw error;
 return data as unknown as CustomerRow;
}
