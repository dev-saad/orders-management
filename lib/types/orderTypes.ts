import { z } from "zod";
import { OrderSchema } from "../schemas/orderSchemas";
import { Database } from "./database";

// Data table product column
export type OrderItem = {
 name: string;
 quantity: number;
 price: number;
 variants: { name: string; option_name: string; option_value: string }[];
};

// Data table

export type OrdersType = (Database["public"]["Tables"]["orders"]["Row"] & {
 customer: Database["public"]["Tables"]["customers"]["Row"];
 order_items: (Database["public"]["Tables"]["order_items"]["Row"] & {
  product: Database["public"]["Tables"]["products"]["Row"];
 })[];
 user: Database["public"]["Tables"]["profiles"]["Row"];
})[];
export type OrderRow = OrdersType[number];
export type OrdersApiStructured = {
 rows: OrdersType;
 total: number;
 totalPages: number;
};

export type OrderFormInput = z.infer<typeof OrderSchema>;
export type OrderFormEdit = z.infer<typeof OrderSchema>;
