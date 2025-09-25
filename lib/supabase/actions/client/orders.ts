import { ordersData } from "@/lib/config";
import { OrderRow } from "@/lib/types/orderTypes";
import { supabase } from "../../client";

export const getOrderById = async (id: string) => {
 const { data, error } = await supabase
  .from("orders")
  .select(ordersData)
  .eq("id", id)
  .single();

 if (error) throw error;
 return data as unknown as OrderRow;
};
