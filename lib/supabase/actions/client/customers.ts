// import { IdType } from "@/lib/types";
// import { CustomerType } from "@/lib/types/customerTypes";
// import { supabase } from "../../client";

// export const getCustomerById = async (id: string) => {
//  const { data, error } = await supabase
//   .from("customers")
//   .select("id, name, phone, address, city, created_at")
//   .eq("id", id)
//   .single(); // returns single object instead of array

//  if (error) throw new Error();
//  return data;
// };

// export async function updateCustomer(
//  id: string,
//  customer: Omit<CustomerType, "created_at" | "id">
// ) {
//  const { data, error } = await supabase
//   .from("customers")
//   .update(customer)
//   .eq("id", id)
//   .select();

//  if (error) throw new Error(error.message || "There seems to be problem");
//  return data;
// }

// export const deleteCustomers = async (ids: IdType[]) => {
//  const { data, error } = await supabase
//   .from("customers")
//   .delete()
//   .in("id", ids);

//  if (error) throw error;
//  return data;
// };

// export async function addCustomer(
//  customer: Omit<CustomerType, "created_at" | "id">
// ) {
//  const { data, error } = await supabase
//   .from("customers")
//   .insert([customer])
//   .select()
//   .single();

//  if (error) throw new Error(error.message || "There seems to be problem");
//  return data;
// }
