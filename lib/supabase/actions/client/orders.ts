import { supabase } from "../../client";

export const getOrderById = async (id: string) => {
 const { data, error } = await supabase
  .from("orders")
  .select(
   `
   id,
   invoice,
   delivery_address,
   delivery_city,
   status,
   total,
   profit,
   created_at,
   customer:customers!inner (id, name, phone, address, city),
   order_items (
     id,
     quantity,
     product:product_id (id, product_code, name, selling_price, buying_price, packaging_cost, extra_cost),
     variants,
     selling_price,
     total,
     profit
   )
     `
  )
  .eq("id", id)
  .single();

 if (error) throw error;
 return data;
};
